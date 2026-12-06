"use client"

import { useReducedMotion } from "@/components/storefront/use-reduced-motion"

import { useRef, useEffect, useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import Link from "next/link"
import { ArrowLeft, ArrowRight, Camera } from "lucide-react"
import { catalogPhotos } from "@/lib/catalog-image"
import { missingStudioProducts, studioCollection, studioHref } from "@/lib/studio-collection"
import { wearableUrl } from "@/lib/wearable"
import { useHomeInventory } from "./home-inventory"
import { formatCurrency } from "./types"
import { ProductPhoto } from "./product-photo"

const studio = studioCollection.map(item => ({
  id: item.id, name: item.nombre, href: studioHref(item.id), photos: catalogPhotos(item.id),
  price: item.price, category: item.category, camera: Boolean(item.wearableGlb),
}))
export function HomeCatalog() {
  const { products, failed, retry } = useHomeInventory()
  const track = useRef<HTMLUListElement>(null)
  const drag = useRef<{ x: number; scroll: number } | null>(null)
  const dragged = useRef(false)
  const [edge, setEdge] = useState({ start: true, end: false })
  const [category, setCategory] = useState("")
  const reduced = useReducedMotion()
  const inventory = (products ?? []).map(p => ({
    id: p.id, name: p.nombre, href: "/productos/" + p.id, photos: catalogPhotos(p.sku, p.metadata),
    price: p.valor_unitario, category: p.categorias?.nombre ?? "Sin categoría", camera: Boolean(wearableUrl(p.metadata)),
  }))
  const cards = [...inventory, ...missingStudioProducts(studio, products ?? [])].sort((a,b) => Number(Boolean(b.photos.length)) - Number(Boolean(a.photos.length)))
  const visible = cards.filter(item => !category || item.category === category)
  const categories = [...new Set(cards.map(item => item.category))]
  useEffect(() => {
    const node = track.current
    if (!node) return
    node.scrollLeft = 0
    const update = () => setEdge({ start: node.scrollLeft < 2, end: node.scrollLeft + node.clientWidth >= node.scrollWidth - 2 })
    update()
    node.addEventListener("scroll", update, { passive: true })
    const resize = new ResizeObserver(update)
    resize.observe(node)
    return () => { node.removeEventListener("scroll", update); resize.disconnect() }
  }, [category, visible.length])
  function move(direction: number) {
    const node = track.current
    if (!node || node.children.length < 2) return
    const step = node.children[1].getBoundingClientRect().left - node.children[0].getBoundingClientRect().left
    node.scrollBy({ left: direction * step, behavior: reduced ? "instant" : "smooth" })
  }
  function endDrag() {
    drag.current = null
    if (track.current) delete track.current.dataset.dragging
  }
  return <section id="coleccion" className="store-collection" aria-labelledby="collection-title">
    <header className="collection-heading"><h2 id="collection-title">La colección.</h2>
      <div className="collection-arrows" role="group" aria-label="Recorrer las prendas">
        <button disabled={edge.start} onClick={() => move(-1)} aria-label="Prenda anterior"><ArrowLeft size={18}/></button>
        <button disabled={edge.end} onClick={() => move(1)} aria-label="Prenda siguiente"><ArrowRight size={18}/></button>
      </div></header>
    <div className="store-categories" role="group" aria-label="Filtrar por categoría">
      {["", ...categories].map(value => <button key={value} onClick={() => setCategory(value)} aria-pressed={category === value}>{value || "Todas"}</button>)}
    </div>
    <ul ref={track} className="collection-track" aria-label="Prendas del catálogo"
      onPointerDown={e => {
        dragged.current = false
        if (e.pointerType === "mouse" && e.button === 0) drag.current = { x: e.clientX, scroll: e.currentTarget.scrollLeft }
      }}
      onPointerMove={e => {
        const start = drag.current
        if (!start || !e.buttons) return
        const delta = e.clientX - start.x
        if (!dragged.current && Math.abs(delta) < 5) return
        dragged.current = true
        e.currentTarget.dataset.dragging = "true"
        e.currentTarget.setPointerCapture(e.pointerId)
        e.currentTarget.scrollLeft = start.scroll - delta
      }} onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={endDrag}
      onClickCapture={e => { if (dragged.current && e.detail) { e.preventDefault(); dragged.current = false } }}>
      <AnimatePresence initial={false}>
        {visible.map(item => <motion.li key={item.id} layout={!reduced} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, width: 0 }} transition={{ duration: reduced ? 0 : 0.18 }}>
          <Link href={item.href} draggable={false} onDragStart={e => e.preventDefault()} className="collection-card">
            <div className="collection-image">
              <ProductPhoto photos={item.photos} name={item.name} sizes="(max-width: 680px) 72vw, 28vw" />
              {item.camera && <span><Camera aria-hidden size={14}/> Con cámara</span>}
            </div>
            <small>{item.category}</small><h3>{item.name}</h3><p>{formatCurrency(item.price)}</p>
          </Link>
        </motion.li>)}
      </AnimatePresence>
    </ul>
    {failed && <p role="status" className="inventory-status">No pudimos cargar el inventario. <button onClick={retry}>Reintentar</button></p>}
  </section>
}
