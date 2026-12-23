import { MathUtils } from "three"

const { clamp, lerp } = MathUtils

// The camera probe is unmirrored, just like the WebGL canvas before CSS.
export function measureLight(rgba, bridge) {
  const cx = clamp(bridge?.x ?? 0.5, 0.2, 0.8)
  const cy = clamp(bridge?.y ?? 0.5, 0.2, 0.8)
  let total = 0,
    level = 0,
    left = 0,
    right = 0,
    top = 0,
    bottom = 0
  let leftWeight = 0,
    topWeight = 0,
    warmth = 0,
    neutral = 0
  for (let i = 0; i < 192; i++) {
    const dx = ((i % 16) + 0.5) / 16 - cx
    const dy = (Math.floor(i / 16) + 0.5) / 12 - cy
    const r = rgba[i * 4],
      g = rgba[i * 4 + 1],
      b = rgba[i * 4 + 2]
    const value = (0.213 * r + 0.715 * g + 0.072 * b) / 255
    const weight = 1 / (1 + 32 * (dx * dx + dy * dy))
    total += weight
    level += weight * value
    if (dx < 0) {
      left += weight * value
      leftWeight += weight
    } else right += weight * value
    if (dy < 0) {
      top += weight * value
      topWeight += weight
    } else bottom += weight * value
    // Ignore saturated backgrounds and dark pixels for white balance.
    if (value > 0.23 && Math.max(r, g, b) - Math.min(r, g, b) < 65) {
      warmth += (r - b) * value
      neutral += value
    }
  }
  const x = clamp((right / (total - leftWeight) - left / leftWeight) * 3, -1, 1)
  const y = clamp((top / topWeight - bottom / (total - topWeight)) * 3, -1, 1)
  return {
    x,
    y,
    exposure: clamp(level / total, 0.06, 0.95),
    tint: clamp(warmth / (neutral + 6) / 200, -0.19, 0.19),
    contrast: Math.min(1, Math.hypot(x, y)),
  }
}

export class HeadLight {
  sample(rgba, bridge) {
    this.target = measureLight(rgba, bridge)
    this.current ??= { ...this.target }
  }

  update(view, now) {
    const s = this.current
    if (!s) return
    const alpha = 1 - Math.exp(-Math.min(200, now - this.last) / 180)
    this.last = now
    for (const key in s) s[key] = lerp(s[key], this.target[key], alpha)
    const { x, y, exposure, tint, contrast } = s
    const { keyLight, fill, rim, scene, shadow } = view
    keyLight.color.setRGB(1 + tint, 1, 1 - tint)
    keyLight.intensity = (0.65 + 3.5 * exposure) * (0.86 + 0.48 * contrast)
    fill.intensity = (0.5 + 2.8 * exposure) * (1 - 0.25 * contrast)
    fill.color.setRGB(1 + tint * 0.5, 1, 1 - tint * 0.5)
    rim.intensity = 0.12 + exposure * 1.45
    rim.position.set(-x * 2, 1, -2)
    scene.environmentIntensity = 0.12 + 1.55 * exposure
    scene.environmentRotation.set(-y * 0.32, x * 0.85, 0)
    shadow.opacity = 0.105 + 0.13 * contrast + 0.06 * exposure
  }
  last = 0
}
