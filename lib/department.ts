// Legacy inventory groups remain available to administrators. The shop groups the
// published garments by clothing type, including products imported before migration.
export function department(category?: string | null, sku?: string | null) {
  if (category === "Hybrid Tech") return "Chaquetas"
  if (category === "Resort") return "Camisas"
  if (category === "Athleisure") return sku === "ATH-ION-002" ? "Tops" : "Conjuntos"
  return category || "Sin categoría"
}
