export function garmentModelUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return
  const url = value.trim()
  if (!/^(https:\/\/|\/(?!\/))/.test(url)) return
  try {
    if (new URL(url, "https://tryon.invalid").pathname.toLowerCase().endsWith(".glb")) return url
  } catch {
    return
  }
}
