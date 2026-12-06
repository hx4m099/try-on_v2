import type { InventoryProductMetadata } from "@/lib/services/inventory"
import type { InitialFormOptions, ProductFormState, StockFormState } from "./types"

export function getInitialProductForm(options: InitialFormOptions = {}): ProductFormState {
  return {
    id: null,
    nombre: "",
    sku: "",
    categoriaId: "",
    precio: "",
    descripcion: "",
    estado: "disponible",
    destacado: false,
    imageUrl: "",
    wearableGlb: "",
    stockInicial: "0",
    bodegaId: options.locationId ?? "",
    tallas: "",
    colores: "",
    inventory: [],
  }
}

export function getInitialStockForm(options: InitialFormOptions = {}): StockFormState {
  return {
    productId: "",
    itemId: null,
    bodegaId: options.locationId ?? "",
    cantidad: "0",
    cantidadMinima: "0",
    estado: "ok",
  }
}

export function buildProductMetadata(
  form: ProductFormState,
  existing: InventoryProductMetadata | null
): InventoryProductMetadata | null {
  const metadata: InventoryProductMetadata = { ...(existing ?? {}) }
  const imageUrl = form.imageUrl.trim()

  if (imageUrl) {
    metadata.image_url = imageUrl
  } else {
    delete metadata.image_url
  }

  delete metadata.wearable_id
  if (form.wearableGlb.trim()) metadata.wearable_glb = form.wearableGlb.trim()
  else delete metadata.wearable_glb

  // Remove legacy fields if they exist in metadata
  delete metadata.tallas
  delete metadata.colores

  return Object.keys(metadata).length > 0 ? metadata : null
}
