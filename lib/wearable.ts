import { byKey } from "./assortment"
// Camera fittings use the torso rig documented in README.md.
export const poloGlb = "/probador/ropa/polo.glb"

export function isWearableUrl(value: unknown): value is string {
  if (typeof value !== "string" || !value || value.includes("\\") || /\s/.test(value)) return false
  try {
    const url = new URL(value, "https://tryon.invalid")
    return (value.startsWith("https://") || /^\/[^/]/.test(value))
      && !url.username && !url.password && /\.glb$/i.test(url.pathname)
  } catch {
    return false
  }
}

export function wearableUrl(metadata?: Record<string, unknown> | null, sku?: string | null) {
  if (byKey(sku)?.faceModel) return byKey(sku)!.faceModel!
  const config = byKey(sku)?.tryon
  if (config === false) return isWearableUrl(metadata?.wearable_glb) ? metadata.wearable_glb : null
  if (config && typeof config === "object") return config.model
  if (!metadata) return null
  if ("wearable_glb" in metadata) return isWearableUrl(metadata.wearable_glb) ? metadata.wearable_glb : null
  return metadata.wearable_id === "polo" ? poloGlb : null
}
