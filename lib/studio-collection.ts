import { poloGlb } from "./wearable"

export const studioCollection = [
  { id: "vestido-vino", price: 219900, nombre: "Vestido midi granate", category: "Vestidos", image: "/prendas/vestido-vino.webp", color: "Granate" },
  { id: "vestido-jade", price: 179900, nombre: "Vestido corto jade", category: "Vestidos", image: "/prendas/vestido-jade.webp", color: "Jade" },
  { id: "polo-rayas", price: 89900, nombre: "Polo de rayas", category: "Polos", wearableGlb: poloGlb, image: "/prendas/polo-estudio.webp", color: "Azul marino" },
  { id: "falda-plisada", price: 129900, nombre: "Falda plisada", category: "Faldas", image: "/prendas/falda-plisada.webp", color: "Burdeos" },
  { id: "capa-corta", price: 169900, nombre: "Capa corta", category: "Capas", image: "/prendas/capa-corta.webp", color: "Verde" },
]

// These SKUs are published by DataBase/supabase/03_seed.sql.
const seedSkus = new Set(["SKU-AR-001", "ATH-NEB-001", "ATH-ION-002", "SAS-GRA-101", "RES-LIM-210", "HYB-MTR-350"])

export function isSeedProduct(sku?: string | null) {
  return Boolean(sku && seedSkus.has(sku))
}

export function studioHref(id: string) {
  return id === "polo-rayas" ? "/productos/polo-rayas" : `/productos/estudio/${id}`
}

export function missingStudioProducts<T extends { id: string }>(studio: T[], inventory: { sku?: string | null }[]) {
  const migrated = new Set(inventory.map(product => product.sku))
  return studio.filter(product => !migrated.has("STUDIO-" + product.id))
}
