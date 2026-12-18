import * as T from "three"

// Three periodic grids around the ribs and sleeves, in metres. The tracked rig
// supplies moving attachment points, not velocities (camera cadence varies).
const columns = 12
const rows = 14
const stride = columns * rows
const smooth = T.MathUtils.smoothstep
const clamp = T.MathUtils.clamp

const vec = () => new T.Vector3()

function panel(section, loose) {
  const side = section === 1 ? 1 : -1
  const prefix = side === 1 ? "L" : "R"
  const shoulder = loose ? 0.206 : 0.19
  const elbow = loose ? 0.245 : 0.224
  const cuff = loose ? 0.27 : 0.24
  const hem = section ? (loose ? -0.11 : -0.155) : loose ? -0.1 : -0.17
  const center = (y) => {
    if (!section) return vec()
    const t = clamp((0.48 - y) / 0.306, 0, 1)
    const u = clamp((0.174 - y) / (0.174 - hem), 0, 1)
    return new T.Vector3(
      side * (shoulder + (elbow - shoulder) * t + (cuff - elbow) * u),
      0,
      loose ? -0.035 * (t - u) : 0,
    )
  }
  return {
    hem,
    center,
    top: section ? prefix + "arm" : "chest",
    bottom: section ? prefix + "forearm" : "hip",
    blend: (y) =>
      section ? smooth(0.22 - y, 0, 0.095) : smooth(0.37 - y, 0, 0.32),
    rx: section ? 0.066 : 0.185,
    rz: section ? 0.066 : 0.122,
  }
}

// Each vertex samples the cage in its rest pose. Meshopt's quantization
// transform is folded into the inverse bind matrices of these two GLBs.
function bind(mesh, panels) {
  const { position, skinIndex, skinWeight } = mesh.geometry.attributes
  const coords = new T.BufferAttribute(new Float32Array(position.count * 4), 4)
  const rest = vec()
  for (let i = 0; i < position.count; i++) {
    rest
      .fromBufferAttribute(position, i)
      .applyMatrix4(mesh.skeleton.boneInverses[0])
    let arm = 0
    for (let k = 0; k < 4; k++) {
      if (skinIndex.getComponent(i, k) >= 2)
        arm += skinWeight.getComponent(i, k)
    }
    const section = arm > 0.5 ? (rest.x > 0 ? 1 : 2) : 0
    const { hem, center, rx, rz } = panels[section]
    const y = rest.y
    rest.sub(center(y))
    const angle = Math.atan2(rest.z / rz, rest.x / rx)
    const row = clamp((0.48 - y) / (0.48 - hem), 0, 0.99999) * (rows - 1)
    const free =
      smooth(0.48 - y, 0, 0.135) *
      (section ? 0.28 + 0.72 * smooth(y - hem, 0, 0.09) : 1)
    // Stagger compressed folds around the elbow instead of uniform rings.
    const phase = section
      ? y * 85 + 1.6 * Math.sin(angle) + 0.55 * Math.cos(angle * 3)
      : angle * 9 + y * 13 + 1.4 * Math.sin(angle * 2 + y * 6)
    coords.setXYZW(
      i,
      section * rows + row,
      ((angle / (2 * Math.PI) + 1) % 1) * columns,
      free,
      phase,
    )
  }
  mesh.geometry.setAttribute("drape", coords)
}

function patch(shader, texture, depth) {
  shader.uniforms.clothGrid = { value: texture }
  shader.vertexShader =
    `
    uniform highp sampler2D clothGrid;
    attribute vec4 drape;
    varying vec3 clothShift;
    vec4 clothSample(int x,int y) {
      return texelFetch(clothGrid,ivec2(x % ${columns},y),0);
    }
  ` +
    shader.vertexShader.replace(
      "#include <skinning_vertex>",
      `
    #include <skinning_vertex>
    int cx=int(drape.y), cy=int(drape.x);
    vec4 field=mix(
      mix(clothSample(cx,cy),clothSample(cx+1,cy),fract(drape.y)),
      mix(clothSample(cx,cy+1),clothSample(cx+1,cy+1),fract(drape.y)),
      fract(drape.x));
    float azimuth=drape.y*6.2831853/float(${columns});
    vec3 restRadial=vec3(cos(azimuth),0.,sin(azimuth));
    vec3 radial=normalize(mat3(skinWeight.x*boneMatX+skinWeight.y*boneMatY+skinWeight.z*boneMatZ+skinWeight.w*boneMatW)*restRadial);
    clothShift=(field.xyz+radial*field.w*(.32+.85*sin(drape.w)))*drape.z;
    transformed+=clothShift;
  `,
    )
  if (depth) return
  // Keep the scanned weave and smooth base normals. Add only the change
  // in surface slope introduced by the physical displacement.
  shader.fragmentShader =
    "varying vec3 clothShift;\n" +
    shader.fragmentShader.replace(
      "#include <normal_fragment_maps>",
      `
    #include <normal_fragment_maps>
    vec3 beforeCloth=vViewPosition+mat3(viewMatrix)*clothShift;
    vec3 baseSlope=cross(dFdx(beforeCloth),dFdy(beforeCloth));
    vec3 newSlope=cross(dFdx(vViewPosition),dFdy(vViewPosition));
    if(min(dot(baseSlope,baseSlope),dot(newSlope,newSlope))>1e-20){
      normal=normalize(normal+.8*(normalize(newSlope)-normalize(baseSlope)));
    }
  `,
    )
}

export class Cloth {
  constructor(root, loose) {
    this.loose = loose
    this.nodes = []
    this.edges = []
    this.grid = new T.DataTexture(
      new Float32Array(3 * stride * 4),
      columns,
      3 * rows,
      T.RGBAFormat,
      T.FloatType,
    )
    this.grid.needsUpdate = true
    this.depth = new T.MeshDepthMaterial({
      depthPacking: T.RGBADepthPacking,
      side: T.DoubleSide,
    })
    this.depth.onBeforeCompile = (shader) => patch(shader, this.grid, true)
    const panels = [0, 1, 2].map((section) => panel(section, loose))
    panels.forEach(({ hem, center, top, bottom, blend, rx, rz }, section) => {
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < columns; c++) {
          const y = 0.48 + ((hem - 0.48) * r) / (rows - 1)
          const angle = (c * 2 * Math.PI) / columns
          const axis = center(y)
          axis.y = y
          const rest = axis
            .clone()
            .add(new T.Vector3(rx * Math.cos(angle), 0, rz * Math.sin(angle)))
          this.nodes.push({
            rest,
            axis,
            top,
            bottom,
            mix: blend(y),
            point: vec(),
            velocity: vec(),
            goal: vec(),
            previous: vec(),
            out: vec(),
            free: smooth(r, 0, 3) * (section && r === rows - 1 ? 0.18 : 1),
            fold: 0,
            compression: 0,
            section,
            crease: section
              ? 0.23 + 0.77 * (1 - smooth(Math.abs(y - 0.174), 0.04, 0.19))
              : 1,
          })
        }
    })
    for (let i = 0; i < this.nodes.length; i++) {
      const a = this.nodes[i]
      const add = (j, strength) => {
        const b = this.nodes[j]
        if (a.free + b.free)
          this.edges.push({ a, b, length: a.rest.distanceTo(b.rest), strength })
      }
      const next = i % columns === columns - 1 ? i - columns + 1 : i + 1
      add(next, 0.46)
      if (i % stride >= columns) {
        add(i - columns, 0.64)
        add(next - columns, 0.18)
      }
    }
    root.traverse((mesh) => {
      if (!mesh.isSkinnedMesh) return
      bind(mesh, panels)
      mesh.customDepthMaterial = this.depth
      const mat = mesh.material
      if (mat.userData.cloth) return
      mat.userData.cloth = true
      mat.userData.patchCloth = (shader) => patch(shader, this.grid, false)
      mat.onBeforeCompile = mat.userData.patchCloth
    })
  }

  reset() {
    this.last = null
  }

  update(bones, now, low = false, contacts) {
    const dt = this.last == null ? 0 : (now - this.last) / 1000
    this.last = now
    const tmp = vec(),
      delta = vec()
    const size = clamp(bones.chest.scale.x, 0.65, 1.55)
    let reset = dt <= 0 || dt > 0.24
    for (const bone of Object.values(bones)) bone.updateMatrix()
    for (const a of this.nodes) {
      const upper = bones[a.top].matrix,
        lower = bones[a.bottom].matrix
      a.previous.copy(a.goal)
      a.goal
        .copy(a.rest)
        .applyMatrix4(upper)
        .lerp(tmp.copy(a.rest).applyMatrix4(lower), a.mix)
      a.out
        .copy(a.axis)
        .applyMatrix4(upper)
        .lerp(tmp.copy(a.axis).applyMatrix4(lower), a.mix)
      a.out.subVectors(a.goal, a.out).normalize()
      if (a.previous.distanceToSquared(a.goal) > 0.25) reset = true
      a.compression = 0
    }
    const steps = reset ? 1 : clamp(Math.ceil(dt * 90), 1, low ? 3 : 6)
    const h = reset ? 1 / 90 : Math.min(dt / steps, 1 / 60)
    const drag = Math.exp(-h * (this.loose ? 10 : 14))
    const spring = this.loose ? 175 : 295
    const anchor = vec(),
      old = vec()
    for (let s = 1; s <= steps; s++) {
      for (const a of this.nodes) {
        if (reset) {
          a.point.copy(a.goal)
          a.velocity.set(0, 0, 0)
          a.fold = 0
        }
        anchor.lerpVectors(a.previous, a.goal, reset ? 1 : s / steps)
        old.copy(a.point)
        a.velocity
          .multiplyScalar(drag)
          .addScaledVector(delta.subVectors(anchor, a.point), spring * h)
        a.velocity.y -= 9.81 * h
        a.point.addScaledVector(a.velocity, h).lerp(anchor, 1 - a.free)
        a.velocity.copy(old)
      }
      // Position-based stretch and shear constraints. Compression drives
      // smaller creases than the coarse simulation grid can resolve.
      for (let pass = 0; pass < (low ? 1 : 3); pass++) {
        for (const { a, b, length, strength } of this.edges) {
          delta.subVectors(b.point, a.point)
          const dist = Math.max(1e-6, delta.length())
          const rest = length * size
          const correction =
            (((dist - rest) / dist) * strength) / (a.free + b.free)
          a.point.addScaledVector(delta, correction * a.free)
          b.point.addScaledVector(delta, -correction * b.free)
          if (!pass && s === steps) {
            const strain = clamp(1 - dist / rest, 0, 0.6)
            a.compression = Math.max(a.compression, strain)
            b.compression = Math.max(b.compression, strain)
          }
        }
        for (const a of this.nodes) {
          anchor.lerpVectors(a.previous, a.goal, reset ? 1 : s / steps)
          if (contacts && pass === (low ? 0 : 2)) contacts.project(a)
          delta.subVectors(a.point, anchor)
          // Keep cloth outside a skin envelope and limit loose hem travel.
          const penetration = delta.dot(a.out)
          if (penetration < -0.004)
            delta.addScaledVector(a.out, -0.004 - penetration)
          const limit =
            (a.section ? 0.021 : this.loose ? 0.049 : 0.034) * size * a.free
          a.point.copy(anchor).add(delta.clampLength(0, limit))
        }
      }
      for (const a of this.nodes)
        a.velocity
          .subVectors(a.point, a.velocity)
          .multiplyScalar(1 / h)
          .clampLength(0, 1.5)
    }
    const pixels = this.grid.image.data
    for (let i = 0; i < this.nodes.length; i++) {
      const a = this.nodes[i]
      const target =
        Math.max(0, a.compression - 0.025) *
        a.crease *
        (this.loose ? 0.018 : 0.011) *
        size
      a.fold += (target - a.fold) * (1 - Math.exp(-h * steps * 22))
      delta.subVectors(a.point, a.goal).toArray(pixels, i * 4)
      pixels[i * 4 + 3] = a.fold
    }
    this.grid.needsUpdate = true
  }
  dispose() {
    this.depth.dispose()
    this.grid.dispose()
  }
}
