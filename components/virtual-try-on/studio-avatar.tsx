"use client"

import { ArrowUpRight } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { useState } from "react"
import { useSearchParams } from "next/navigation"
import { availableCatalogFit, isSeedProduct, studioCollection, studioHref } from "@/lib/studio-collection"
import { useHomeInventory } from "./home-inventory"
import { AvatarStage, type Look } from "./avatar-stage"

const studioLooks: Look[] = studioCollection.map(item => ({
  id: item.id, nombre: item.nombre, category: item.category, file: "/estudio/" + item.model,
  preview: item.image, href: studioHref(item.id), collection: "Colección digital",
}))

export function StudioAvatar() {
  const inventory = useHomeInventory()
  const requested = useSearchParams().get("look")
  const [choice, setChoice] = useState<{ id: string; query: string | null } | null>(null)
  const inventoryLooks = (inventory.products ?? []).flatMap(item => {
    const asset = availableCatalogFit(item)
    if (!asset) return []
    return [{
      ...asset,
      id: item.id,
      nombre: item.nombre,
      category: item.categorias?.nombre ?? "Catálogo",
      href: "/productos/" + item.id,
      collection: isSeedProduct(item.sku) ? "Producto de demostración" : "Catálogo",
    }]
  })
  const looks = [...studioLooks, ...inventoryLooks]
  const selected = choice && choice.query === requested ? choice.id : requested
  const requestedLook = looks.find(item => item.id === selected)
  if (selected && !requestedLook && !inventory.products && !inventory.failed) {
    return <section aria-label="Probador con avatar 3D" className="look-panel">
      <div className="look-resolving" role="status">Buscando la prenda en el catálogo…</div>
      <Link className="block p-4 underline" href="/productos">Ver catálogo</Link>
    </section>
  }
  const look = requestedLook ?? looks[0]
  const choose = (id: string) => setChoice({ id, query: requested })
  return <section aria-label="Probador con avatar 3D" className="look-panel">
    <AvatarStage key={look.id} look={look} introduce={!choice}/>
    <div className="look-panel-controls">
      <div className="look-product">
        <label><small>{look.category} · {look.collection}</small>
          <select aria-label="Prenda del catálogo" value={look.id} onChange={event => choose(event.target.value)}>
            {looks.map(item => <option value={item.id} key={item.id}>{item.nombre}</option>)}
          </select>
        </label>
        <Link href={look.href} className="inline-flex items-center gap-1 whitespace-nowrap">Ver ficha <ArrowUpRight size={16} aria-hidden /></Link>
      </div>
      <div className="garment-swatches" role="group" aria-label="Cambiar de prenda">
        {looks.map(item => <button type="button" key={item.id} className="garment-swatch"
          aria-label={item.nombre} title={item.nombre} aria-pressed={item.id === look.id}
          onClick={() => choose(item.id)}>
          <Image src={item.preview} alt="" width={48} height={56}/>
        </button>)}
      </div>
      <p aria-live="polite">{selected && !requestedLook && inventory.products ? "La prenda solicitada no está disponible para el avatar. Puedes elegir otra." : inventory.failed ? "El inventario no respondió. Puedes explorar la colección digital." : "Ajuste visual sobre una modelo de referencia."}</p>
    </div>
  </section>
}
