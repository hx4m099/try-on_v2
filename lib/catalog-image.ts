import media from "./product-media.json"

const productPhotos: Record<string, string[]> = media.products

export function catalogPhotos(key?: string | null, metadata?: Record<string, unknown> | null) {
  const configured = productPhotos[key?.replace(/^STUDIO-/, "") ?? ""] ?? []
  const gallery = Array.isArray(metadata?.gallery) ? metadata.gallery : []
  return [...new Set([metadata?.image_url, ...gallery, ...configured].filter(
    (url): url is string => typeof url === "string" && /^(https:\/\/|\/[^/])/.test(url),
  ))]
}
