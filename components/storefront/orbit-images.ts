// Share decoded frames between the entry sequence and the scroll canvas.
const cache = new Map<string, Promise<HTMLImageElement>>()
export function compactFrame(src:string) {
  return src.replace(/\/([^/]+)$/, "/compact/$1")
}
export function decodeFrame(src:string) {
  const cached = cache.get(src)
  if (cached) {
    cache.delete(src)
    cache.set(src,cached)
    return cached
  }
  const image = new Image()
  image.decoding = "async"
  image.src = src
  const entry = image.decode().then(()=>image).catch(error=>{
    cache.delete(src)
    throw error
  })
  cache.set(src,entry)
  if (cache.size > 22) cache.delete(cache.keys().next().value!)
  return entry
}
