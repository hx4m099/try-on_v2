import { byKey } from "./assortment"
import media from "./product-media.json"

const productPhotos: Record<string, string[]> = media.products

// Studio renders from the original import are not product photography.
const archivedPreviews = new Set(["polo-estudio", "vestido-vino", "vestido-jade", "capa-corta", "falda-plisada", "look-metro", "look-lima"].map(name => "/prendas/" + name + ".webp"))

export function catalogPhotos(key?: string | null, metadata?: Record<string, unknown> | null, card = false) {
  const entry = byKey(key)
  if (entry?.sku.startsWith("TRY-") && (!metadata?.image_url || metadata.image_url===entry.images[0])) return card ? entry.thumbnails ?? entry.images : entry.images
  const configured = productPhotos[key?.replace(/^STUDIO-/, "") ?? ""] ?? []
  const gallery = Array.isArray(metadata?.gallery) ? metadata.gallery : []
  const supplied = [metadata?.image_url, ...gallery].filter(
    (url): url is string => typeof url === "string" && !archivedPreviews.has(url) && /^(https:\/\/|\/[^/])/.test(url),
  )
  return [...new Set([...supplied, ...configured])]
}
