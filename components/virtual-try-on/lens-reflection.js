import { CanvasTexture, MathUtils, SRGBColorSpace, Vector2 } from "three"

// Keep only the two background strips. The extra margin covers ears and
// the back of the head when the far cheek disappears in profile.
export function backgroundStrips(points, width, height) {
  if (!width || !height || !points?.[168]) return null
  let left = 1,
    right = 0,
    top = 1,
    bottom = 0
  for (const p of points) {
    if (!p) continue
    left = Math.min(left, p.x)
    right = Math.max(right, p.x)
    top = Math.min(top, p.y)
    bottom = Math.max(bottom, p.y)
  }
  const span = Math.max(right - left, ((bottom - top) * 0.78 * height) / width)
  if (!(span > 0.025) || !(bottom > top)) return null
  const margin = span * 0.21
  const mid = (left + right) * 0.5
  const center = MathUtils.lerp(mid, points[168].x, -0.6)
  const l = Math.floor(Math.min(left - margin, center - span * 0.7) * width)
  const r = Math.ceil(Math.max(right + margin, center + span * 0.7) * width)
  const limit = Math.floor(Math.min(0.85, bottom) * height)
  if (limit < 16) return null
  return [Math.max(0, l), Math.max(0, width - r)].map((size, index) => ({
    x: index ? width - size : 0,
    width: size,
    height: limit,
    weight: MathUtils.smoothstep(
      size,
      Math.max(10, width * 0.05),
      Math.max(24, width * 0.17),
    ),
  }))
}

// The GLBs have curved lens normals. Trace the orthographic viewing ray
// in view space, so the environment stays still while the mesh rotates.
// A single camera can't see behind itself. Blend the visible side views
// across the centre and fade back to the studio at grazing angles.
const reflection = /* glsl */ `
  if (lensCoverage.x + lensCoverage.y > 0.0) {
    vec3 ray = reflect(vec3(0., 0., -1.), normal);
    float yaw = atan(ray.x, ray.z);
    float u = 0.5 + 0.56 * yaw / (1.0 + 0.84 * abs(yaw));
    float v = 0.5 + 0.84 * ray.y;
    float edge = 1.0 - smoothstep(0.38, 0.52, abs(v - 0.5));
    edge *= 1.0 - smoothstep(2.0, 2.8, abs(yaw));
    float side = smoothstep(0.43, 0.57, u);
    vec2 weights = lensCoverage * vec2(1.0 - side, side);
    float coverage = weights.x + weights.y;
    float row = clamp(v, 0.01, 0.99);
    vec3 a = texture2D(lensView, vec2(clamp(u*.86, .01, .49), row)).rgb;
    vec3 b = texture2D(lensView, vec2(clamp(.14+u*.86, .51, .99), row)).rgb;
    vec3 live = a * weights.x + b * weights.y;
    float fresnel = 0.17 + 0.26 * pow(1.0 - abs(normal.z), 3.0);
    outgoingLight += edge * (live * fresnel - reflectedLight.indirectSpecular * coverage * .85);
  }
`

export class LensReflection {
  map = { value: null }
  coverage = { value: new Vector2() }
  last = -Infinity

  attach(material) {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.lensView = this.map
      shader.uniforms.lensCoverage = this.coverage
      shader.fragmentShader =
        "uniform sampler2D lensView;\nuniform vec2 lensCoverage;\n" +
        shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          reflection + "\n#include <opaque_fragment>",
        )
    }
  }

  update(frame, points, now) {
    if (!frame) return this.clear()
    // Update the small texture at most 15 times/s. The reflection direction
    // still follows every rendered frame, including a manual photo capture.
    if (now - this.last < 1000 / 15) return
    this.last = now
    const strips = backgroundStrips(points, frame.width, frame.height)
    if (!strips?.some((strip) => strip.weight > 0)) {
      this.coverage.value.set(0, 0)
      return
    }
    if (!this.ctx) {
      const canvas = document.createElement("canvas")
      canvas.width = 192
      canvas.height = 96
      this.ctx = canvas.getContext("2d", { alpha: false })
      if (!this.ctx) return
      const texture = new CanvasTexture(canvas)
      texture.colorSpace = SRGBColorSpace
      this.map.value = texture
    }
    this.ctx.clearRect(0, 0, 192, 96)
    strips.forEach(({ x, width, height, weight }, i) => {
      if (weight)
        this.ctx.drawImage(frame, x, 0, width, height, i * 96, 0, 96, 96)
      this.coverage.value.setComponent(i, weight)
    })
    this.map.value.needsUpdate = true
  }

  clear() {
    this.coverage.value.set(0, 0)
    this.last = -Infinity
    if (!this.ctx) return
    this.map.value.dispose()
    this.map.value = null
    this.ctx.canvas.width = 0
    this.ctx = null
  }
}
