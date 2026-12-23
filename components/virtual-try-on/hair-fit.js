import {
  Box3,
  DataTexture,
  LinearFilter,
  MathUtils,
  Matrix4,
  RedFormat,
  Vector3,
} from "three"

const { clamp, lerp } = MathUtils

// Map head-local metres to the camera frame at the instant of segmentation.
// Reusing this projection keeps the hair boundary attached during fast turns.
export function headProjection(pose) {
  const { width, height, scale, position, rotation } = pose
  return new Matrix4()
    .set(
      scale / width,
      0,
      0,
      0.5 + position.x / width,
      0,
      -scale / height,
      0,
      0.5 - position.y / height,
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      1,
    )
    .multiply(new Matrix4().makeRotationFromQuaternion(rotation))
}

// Estimate compressed volume, not the outline of every curl. Scan in the
// head's own axes and use the median so a stray lock cannot lift the hat.
export function hairVolume(mask, projection) {
  const { bytes, width, height } = mask
  const p = new Vector3()
  function hair(x, y) {
    p.set(x, y, -0.085).applyMatrix4(projection)
    if (p.x < 0 || p.x >= 1 || p.y < 0 || p.y >= 1) return false
    return (
      bytes[Math.floor(p.y * height) * width + Math.floor(p.x * width)] > 150
    )
  }
  const median = (values) =>
    values.sort((a, b) => a - b)[Math.floor(values.length / 2)]
  const tops = [],
    sides = []
  for (let i = -3; i <= 3; i++) {
    let high = 0
    for (let y = 0.055; y <= 0.19; y += 0.004) {
      if (hair(i * 0.012, y) && hair(i * 0.012, y - 0.005)) high = y
    }
    tops.push(high)
    for (const side of [-1, 1]) {
      let edge = 0
      for (let x = 0.058; x <= 0.125; x += 0.004) {
        if (
          hair(side * x, 0.044 + i * 0.007) &&
          hair(side * (x - 0.005), 0.044 + i * 0.007)
        )
          edge = x
      }
      sides.push(edge)
    }
  }
  return {
    height: clamp((median(tops) - 0.098) / 0.06, 0, 1),
    width: clamp((median(sides) - 0.074) / 0.038, 0, 1),
  }
}

// The beret and bucket hat have much shallower crowns than the caps.
// Give the skull room above the band without stretching the brim over the eyes.
// Catalogue GLBs share an origin at the band and use metres, Y up.
export function prepareCrown(hat) {
  const height = new Box3().setFromObject(hat).max.y
  if (!(height > 0 && height < 0.104)) return
  const gain = 0.112 / height
  const seen = new Set()
  hat.traverse((node) => {
    if (!node.isMesh || seen.has(node.geometry)) return
    const geometry = node.geometry
    seen.add(geometry)
    const { position, normal } = geometry.attributes
    const direction = new Vector3()
    for (let i = 0; i < position.count; i++) {
      if (position.getY(i) <= 0) continue
      position.setY(i, position.getY(i) * gain)
      if (normal) {
        direction.fromBufferAttribute(normal, i)
        direction.y /= gain
        direction.normalize()
        normal.setXYZ(i, direction.x, direction.y, direction.z)
      }
    }
    geometry.computeBoundingBox()
    geometry.computeBoundingSphere()
  })
}

export function seatHat(hat, anchor, width, height) {
  // Enlarge the crown around the band. Moving the origin back by the same
  // amount keeps its 98 mm front radius in contact with the forehead.
  const depth = 1 + width * 0.045
  hat.scale.set(0.91 + width * 0.16, 0.83 + height * 0.22, depth)
  hat.rotation.x = -0.055
  hat.position.copy(anchor)
  hat.position.y -= 0.01
  hat.position.z -= 0.005 + 0.098 * (depth - 1)
}

export class HairFit {
  mask = { value: null }
  projection = { value: new Matrix4() }
  active = { value: false }
  ready = false
  last = -Infinity
  width = 0
  height = 0
  target = { width: 0, height: 0 }

  attachArm(material) {
    // Only the temples can be behind side hair. Leave the bridge,
    // reflective lenses and the hat in front of the scalp.
    material.onBeforeCompile = (shader) => {
      shader.uniforms.hairMask = this.mask
      shader.uniforms.hairMatrix = this.projection
      shader.uniforms.hasHairMask = this.active
      shader.vertexShader =
        "uniform mat4 hairMatrix; varying vec3 hairUV;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
        hairUV=vec3((hairMatrix*vec4(position,1.)).xy,position.z);`,
        )
      shader.fragmentShader =
        "uniform sampler2D hairMask; uniform bool hasHairMask; varying vec3 hairUV;\n" +
        shader.fragmentShader.replace(
          "#include <clipping_planes_fragment>",
          `#include <clipping_planes_fragment>
        if(hasHairMask && hairUV.z < -.032 && texture2D(hairMask,hairUV.xy).r > .6) discard;`,
        )
    }
  }

  start() {
    try {
      this.worker = new Worker("/probador/hair-worker.js")
      this.worker.onerror = () => this.dispose()
      this.worker.onmessage = ({ data }) => {
        if (data.failed) return this.dispose()
        this.ready = true
        if (data.ready || !this.pending) return
        const sample = this.pending
        this.pending = null
        this.accept(data, sample)
      }
    } catch {
      this.dispose()
    }
  }

  accept(data, sample) {
    const { bytes, width, height } = data
    const { projection, glasses, rotation } = sample
    if (
      Math.abs(projection.elements[10]) > 0.85 &&
      Math.abs(projection.elements[6]) < 0.4
    ) {
      this.target = hairVolume(data, projection)
    }
    const old = this.mask.value
    if (!old || old.image.width !== width || old.image.height !== height) {
      old?.dispose()
      const texture = new DataTexture(bytes, width, height, RedFormat)
      texture.minFilter = texture.magFilter = LinearFilter
      this.mask.value = texture
    } else old.image.data = bytes
    this.mask.value.needsUpdate = true
    this.projection.value
      .copy(projection)
      .multiply(new Matrix4().makeTranslation(glasses))
    this.orientation = rotation
    this.updated = performance.now()
  }

  update(frame, pose, now, blocked) {
    // Allow one slow render to consume a new sample, but never project
    // stale side hair across a large turn or a paused camera.
    const elapsed = Math.max(0, now - (this.previous ?? now))
    const maxAge = clamp(elapsed + 160, 650, 2000)
    this.active.value =
      !!this.orientation &&
      now - this.updated < maxAge &&
      this.orientation.angleTo(pose.rotation) < 0.48
    const blend = 1 - Math.exp(-Math.min(260, elapsed) / 240)
    this.previous = now
    this.width = lerp(this.width, this.target.width, blend)
    this.height = lerp(this.height, this.target.height, blend)
    if (!frame || this.disabled || blocked) return
    if (!this.worker) this.start()
    if (!this.ready || now - this.last < 160) return
    this.last = now
    this.ready = false
    this.pending = {
      projection: headProjection(pose),
      glasses: pose.glasses.clone(),
      rotation: pose.rotation.clone(),
    }
    const ratio = 256 / Math.max(frame.width, frame.height)
    try {
      this.canvas ??= new OffscreenCanvas(1, 1)
      const w = Math.round(frame.width * ratio),
        h = Math.round(frame.height * ratio)
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w
        this.canvas.height = h
      }
      this.canvas.getContext("2d").drawImage(frame, 0, 0, w, h)
      const bitmap = this.canvas.transferToImageBitmap()
      this.worker.postMessage(bitmap, [bitmap])
    } catch {
      this.dispose()
    }
  }

  reset() {
    this.pending = null
    this.active.value = false
    this.orientation = null
    this.updated = 0
    this.previous = undefined
    this.target = { width: 0, height: 0 }
    this.width = this.height = 0
  }

  dispose() {
    this.disabled = true
    this.worker?.terminate()
    this.worker = null
    this.canvas = null
    this.mask.value?.dispose()
    this.mask.value = null
    this.reset()
  }
}
