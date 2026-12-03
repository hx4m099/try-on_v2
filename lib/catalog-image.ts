// Catalog photography takes precedence over the category illustration.
export function catalogImage(name: string, photo?: string) {
  if (photo) return photo
  const styles: [RegExp, string][] = [
    [/gafas/i, "gafas"], [/jogger/i, "jogger"], [/blazer|chaqueta/i, "chaqueta"],
  ]
  const style = styles.find(([pattern]) => pattern.test(name))?.[1] ?? "camisa"
  return `/catalogo/${style}.webp`
}
