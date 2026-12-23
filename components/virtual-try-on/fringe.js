import {
  BufferGeometry,
  Float32BufferAttribute,
  Matrix4,
  Mesh,
  ShaderMaterial,
  Vector3,
} from "three"

// Analyse a square enclosing the head, not the whole video. Preserve out-of-
// frame padding so cropping never shifts the mask at a screen edge.
export function hairCrop(pose, projection) {
  const center = new Vector3(0, 0.027, -0.08).applyMatrix4(projection)
  const size = Math.max(1, Math.ceil(pose.scale * 0.39))
  const x = Math.round(center.x * pose.width - size / 2)
  const y = Math.round(center.y * pose.height - size / 2)
  const crop = new Matrix4().makeScale(pose.width / size, pose.height / size, 1)
  crop.setPosition(-x / size, -y / size, 0)
  return { x, y, size, projection: crop.multiply(projection) }
}

// Depth-only surface just outside the glasses, curving around both temples.
// It stops at the band. The peak projects further forward and still covers
// the hair, while gaps in the fringe reveal the original reflected lenses.
export function createFringe(hair, multisample) {
  const side = [
    [0.087, -0.144],
    [0.086, -0.075],
    [0.081, -0.018],
    [0.075, 0.006],
    [0.064, 0.014],
    [0.036, 0.018],
  ]
  const arc = [...side.map(([x, z]) => [-x, z]), [0, 0.021], ...side.reverse()]
  const vertices = [],
    indices = []
  for (const [x, z] of arc) {
    const i = vertices.length / 3
    vertices.push(x, 0, z, x, 1, z)
    if (i > 0) indices.push(i - 2, i, i - 1, i - 1, i, i + 1)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3))
  geometry.setIndex(indices)
  const material = new ShaderMaterial({
    colorWrite: false,
    alphaToCoverage: multisample,
    uniforms: {
      hairMask: hair.mask,
      hairMatrix: hair.projection,
      band: { value: 0.04 },
    },
    vertexShader: `
      uniform mat4 hairMatrix;
      uniform float band;
      varying vec2 sampleUV;
      varying float heightFraction;
      void main(){
        vec3 p = position;
        heightFraction = p.y;
        p.y = mix(-.054, band, p.y);
        sampleUV = (hairMatrix * vec4(p, 1.)).xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: `
      uniform sampler2D hairMask;
      varying vec2 sampleUV;
      varying float heightFraction;
      void main(){
        if (any(lessThan(sampleUV,vec2(0.))) || any(greaterThan(sampleUV,vec2(1.)))) discard;
        float hair = texture2D(hairMask,sampleUV).r;
        float coverage = smoothstep(.26,.78,hair) * smoothstep(0.,.12,heightFraction)
                         * (1.-smoothstep(.94,1.,heightFraction));
        if(coverage < ${multisample ? ".01" : ".5"}) discard;
        gl_FragColor = vec4(0.,0.,0.,coverage);
      }`,
  })
  const mesh = new Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 1
  mesh.visible = false
  return mesh
}
