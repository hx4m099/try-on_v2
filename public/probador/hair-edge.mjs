// Local linear matting along uncertain edges. Learn the direction of the
// contrast from nearby hair / background samples, including light hair.
export function refineHair(confidence, rgba, width, height) {
  const out = new Uint8ClampedArray(width * height)
  const light = new Uint8Array(out.length)
  for (let i = 0; i < out.length; i++) {
    out[i] = 255 * confidence[i]
    light[i] = (rgba[i * 4] + 2 * rgba[i * 4 + 1] + rgba[i * 4 + 2]) >> 2
  }
  const radius = 6
  for (let y = radius; y < height - radius; y++) {
    for (let x = radius; x < width - radius; x++) {
      const i = y * width + x
      const p = confidence[i]
      if (p < 0.045 || p > 0.955) continue
      let l = 0,
        m = 0,
        ll = 0,
        lm = 0
      for (let v = -radius; v <= radius; v += 3) {
        for (let u = -radius; u <= radius; u += 3) {
          const j = i + v * width + u
          const value = light[j]
          l += value
          m += confidence[j]
          ll += value * value
          lm += value * confidence[j]
        }
      }
      const slope = (lm - (l * m) / 25) / (ll - (l * l) / 25 + 25 * 100)
      const estimate = m / 25 + slope * (light[i] - l / 25)
      // Limit how far a strong unrelated edge (e.g. eyebrow) can move the mask.
      const change = Math.max(-0.32, Math.min(0.32, estimate - p))
      out[i] = 255 * (p + 0.78 * change)
    }
  }
  return out
}
