import { visibleProducts } from "./assortment"

// Independent of warehouse quantities. Each presentation starts with the same stock.
export const demoStock = 10
export const demoShipping = { standard: 12000, express: 22000 }
export const demoCatalog = visibleProducts.filter(p => !p.draft && p.variants?.length)
export const demoLines = new Map(demoCatalog.flatMap(product =>
  (product.variants ?? []).map(variant => [variant.sku, {
    sku: variant.sku, color: variant.color, size: variant.size,
    name: product.name, price: product.price, image: product.images[0],
  }] as const)
))
