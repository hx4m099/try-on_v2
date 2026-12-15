import data from "./products.json"

export const previewAccessories = process.env.NODE_ENV==="development" || process.env.NEXT_PUBLIC_ACCESSORY_PREVIEW==="1"
export const visibleCategories = data.categories.filter(category => category.visible && (previewAccessories || data.products.some(p=>p.visible && p.category===category.name)))
export const visibleProducts = data.products.filter(product => (product.visible || (previewAccessories && !!product.prototype)) && visibleCategories.some(c => c.name === product.category))
export const hiddenProductIds = new Set(data.products.filter(p => !visibleProducts.includes(p)).map(p => p.id))

export function byKey(key?: string | null) {
  return visibleProducts.find(p => p.slug === key || p.sku === key || p.id === key)
}
export const publicPath = (key: string) => "/productos/" + (byKey(key)?.slug ?? key)
export function productRow(product: typeof data.products[number]) {
  const category = data.categories.find(item => item.name === product.category)!
  return {
    id: product.id,
    nombre: product.name,
    sku: product.sku,
    categoria_id: category.id,
    categorias: { id: category.id, nombre: category.name },
    valor_unitario: product.price,
    metadata: { gallery: product.images, image_url: product.images[0] },
    descripcion: product.description ?? null,
    estado: "catalogo",
    destacado: false,
    tallas: product.variants?.map(v=>v.size) ?? [],
    colores: product.tone ? [product.tone+":"+product.swatch] : [],
    inventario_items: [],
    lens_assets: [],
  }
}

export const initialProducts = visibleProducts.map(productRow)

export function turntable(key: string) {
  const product = byKey(key)
  if (!product?.spin) return null
  const frames = Array.from({ length: 36 }, (_, i) => product.spin + "/" + String(i).padStart(2, "0") + ".webp")
  return { image: frames[0], alt: product.name, frames }
}
