export const studioCollection = [
  { id: "vestido-vino", price: 219900, nombre: "Vestido midi granate", category: "Vestidos", model: "vino.gltf", image: "/prendas/vestido-vino.webp", color: "Granate" },
  { id: "vestido-jade", price: 179900, nombre: "Vestido corto jade", category: "Vestidos", model: "jade.gltf", image: "/prendas/vestido-jade.webp", color: "Jade" },
  { id: "polo-rayas", price: 89900, nombre: "Polo de rayas", category: "Polos", model: "polo.gltf", image: "/prendas/polo-estudio.webp", color: "Azul marino" },
  { id: "falda-plisada", price: 129900, nombre: "Falda plisada", category: "Faldas", model: "persona-falda.glb", image: "/prendas/falda-plisada.webp", color: "Burdeos" },
  { id: "capa-corta", price: 169900, nombre: "Capa corta", category: "Capas", model: "persona-capa.glb", image: "/prendas/capa-corta.webp", color: "Verde" },
]

export const catalogFits = new Map([
  ["RES-LIM-210", { file: "/estudio/lima.gltf", preview: "/prendas/look-lima.webp" }],
  ["HYB-MTR-350", { file: "/estudio/metro.gltf", preview: "/prendas/look-metro.webp" }],
])

export function studioHref(id: string) {
  return id === "polo-rayas" ? "/productos/polo-rayas" : `/productos/estudio/${id}`
}
