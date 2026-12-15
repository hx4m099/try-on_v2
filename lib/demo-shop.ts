import { visibleProducts } from "./assortment"

// Independent of warehouse quantities. Each presentation starts with the same stock.
export const demoStock = 10
export const demoShipping = { standard: 12000, express: 22000 }
export const demoCatalog = visibleProducts.filter(
  (p) => !p.draft && p.variants?.length,
)
export const demoLines = new Map(
  demoCatalog.flatMap((product) =>
    (product.variants ?? []).map(
      (variant) =>
        [
          variant.sku,
          {
            sku: variant.sku,
            color: variant.color,
            size: variant.size,
            name: product.name,
            price: product.price,
            image: product.images[0],
          },
        ] as const,
    ),
  ),
)

type DemoInput = {
  items: { sku: string; qty: number }[]
  code?: string
  fast?: boolean
}
export function demoQuote({ items, code = "", fast = false }: DemoInput) {
  const coupon = code.trim().toUpperCase()
  if (coupon && coupon !== "TRYON10")
    return { error: "Cupón inválido. Prueba TRYON10.", status: 400 } as const
  const counts = new Map<string, number>()
  for (const { sku, qty } of items) {
    if (!Number.isSafeInteger(qty) || qty < 1)
      return { error: "Revisa la cantidad.", status: 400 } as const
    counts.set(sku, (counts.get(sku) ?? 0) + qty)
  }
  const lines = []
  let subtotal = 0
  for (const [sku, qty] of counts) {
    const line = demoLines.get(sku)
    if (!line || qty > demoStock)
      return {
        error:
          "Revisa el producto y la cantidad. Máximo " +
          demoStock +
          " unidades de prueba por variante.",
        status: 409,
      } as const
    lines.push({ ...line, qty })
    subtotal += line.price * qty
  }
  const shipping = fast ? demoShipping.express : demoShipping.standard
  const discount = coupon ? Math.round(subtotal / 10) : 0
  return {
    quote: {
      items: lines,
      shipping,
      discount,
      total: subtotal + shipping - discount,
    },
  }
}

export function makeReceipt(
  quote: NonNullable<ReturnType<typeof demoQuote>["quote"]>,
) {
  return {
    ...quote,
    id: "DEMO-" + crypto.randomUUID().slice(0, 8).toUpperCase(),
    created: new Date().toISOString(),
  }
}
