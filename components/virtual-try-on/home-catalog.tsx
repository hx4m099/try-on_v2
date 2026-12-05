"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { ArrowLeft, ArrowRight, Camera } from "lucide-react"

import { catalogImage } from "@/lib/catalog-image"
import { catalogPreviews, hasCameraFitting, isSeedProduct, studioCollection, studioHref } from "@/lib/studio-collection"
import { useHomeInventory } from "./home-inventory"
import { formatCurrency } from "./types"

const collection = studioCollection.map(item => ({
  id: item.id, name: item.nombre, href: studioHref(item.id), image: item.image, price: item.price,
  detail: item.category + " · Colección digital", camera: hasCameraFitting(item.wearableId), illustration: false,
}))
const polo = collection.find(item => item.camera)!
const studio = [polo, ...collection.filter(item => item.id !== polo.id)]

export function HomeCatalog() {
  const { products, failed, retry } = useHomeInventory()
  const track = useRef<HTMLUListElement>(null)
  const [edge, setEdge] = useState({ start: true, end: false })
  const inventory = (products ?? []).map(item => {
    const cover = item.metadata?.image_url || catalogPreviews.get(item.sku ?? "")
    return {
      id: item.id, name: item.nombre, href: "/productos/" + item.id, price: item.valor_unitario,
      image: catalogImage(item.nombre, cover), illustration: !cover,
      detail: [item.categorias?.nombre, isSeedProduct(item.sku) && "Demostración"].filter(Boolean).join(" · "),
      camera: hasCameraFitting(item.metadata?.wearable_id),
    }
  })
  const cards = [...studio, ...inventory]
  const categories = new Map(products?.flatMap(item => item.categorias ? [[item.categorias.id, item.categorias.nombre] as const] : []))

  useEffect(() => {
    const node = track.current
    if (!node) return
    const update = () => setEdge({ start: node.scrollLeft < 2, end: node.scrollLeft + node.clientWidth >= node.scrollWidth - 2 })
    update()
    node.addEventListener("scroll", update, { passive: true })
    const resize = new ResizeObserver(update)
    resize.observe(node)
    return () => { node.removeEventListener("scroll", update); resize.disconnect() }
  }, [cards.length])

  function move(direction: number) {
    const node = track.current
    if (!node || node.children.length < 2) return
    const step = node.children[1].getBoundingClientRect().left - node.children[0].getBoundingClientRect().left
    node.scrollBy({ left: direction * step, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" })
  }

  return (
    <section className="store-collection" aria-labelledby="collection-title">
      <header className="collection-heading">
        <h2 id="collection-title">La colección.</h2>
        <div className="collection-arrows" role="group" aria-label="Recorrer las prendas">
          <button disabled={edge.start} onClick={() => move(-1)} aria-label="Prenda anterior"><ArrowLeft size={18} /></button>
          <button disabled={edge.end} onClick={() => move(1)} aria-label="Prenda siguiente"><ArrowRight size={18} /></button>
        </div>
      </header>
      <ul ref={track} className="collection-track" aria-label="Prendas del catálogo">
        {cards.map(item => (
          <li key={item.id}>
            <Link href={item.href} className="collection-card">
              <div className="collection-image">
                <Image src={item.image} alt={item.illustration ? "Ilustración de categoría" : ""} fill sizes="(max-width: 680px) 68vw, (max-width: 1000px) 34vw, 25vw" />
                {item.camera && <span><Camera aria-hidden size={14} /> Con cámara</span>}
              </div>
              <small>{item.detail}</small>
              <h3>{item.name}</h3>
              <p>{formatCurrency(item.price)}</p>
            </Link>
          </li>
        ))}
      </ul>
      {failed && <p role="status" className="inventory-status">No pudimos cargar el inventario. <button onClick={retry}>Reintentar</button></p>}
      {categories.size > 0 && <nav className="store-categories" aria-label="Categorías del inventario">{Array.from(categories, ([id, name]) => <Link key={id} href={`/categorias/${id}`}>{name}</Link>)}</nav>}
    </section>
  )
}
