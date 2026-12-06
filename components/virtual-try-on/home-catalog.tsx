"use client"

import { useReducedMotion } from "@/components/storefront/use-reduced-motion"

import { useEffect, useMemo, useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import useEmblaCarousel from "embla-carousel-react"
import { LiveFitting } from "./live-fitting"
import { TransitionLink as Link } from "@/components/storefront/transition-link"
import { ArrowLeft, ArrowRight, Camera } from "lucide-react"
import { department } from "@/lib/department"
import { catalogPhotos } from "@/lib/catalog-image"
import { missingStudioProducts, studioCollection, studioHref } from "@/lib/studio-collection"
import { wearableUrl } from "@/lib/wearable"
import { useHomeInventory } from "./home-inventory"
import { formatCurrency } from "./types"
import { ProductPhoto } from "./product-photo"


const studio = studioCollection.map(item => ({
  id: item.id, name: item.nombre, href: studioHref(item.id), photos: catalogPhotos(item.id),
  price: item.price, category: item.category, camera: item.wearableGlb,
}))
export function HomeCatalog() {
  const { products, failed, retry } = useHomeInventory()
  const [viewport, carousel] = useEmblaCarousel({ align: "start", containScroll: "trimSnaps", slidesToScroll: "auto" })
  const [edge, setEdge] = useState({ start: true, end: false })
  const [category, setCategory] = useState("")
  const reduced = useReducedMotion()
  const cards = useMemo(() => {
    const inventory = (products ?? []).map(p => ({
      id: p.id, name: p.nombre, href: "/productos/" + p.id, photos: catalogPhotos(p.sku, p.metadata),
      price: p.valor_unitario, category: department(p.categorias?.nombre, p.sku), camera: wearableUrl(p.metadata),
    }))
    return [...inventory, ...missingStudioProducts(studio, products ?? [])].sort((a,b) => Number(Boolean(b.photos.length)) - Number(Boolean(a.photos.length)))
  }, [products])
  const visible = useMemo(() => cards.filter(item => !category || item.category === category), [cards, category])
  const categories = [...new Set(cards.map(item => item.category))]
  useEffect(() => {
    if (!carousel) return
    const update = () => setEdge({ start: !carousel.canScrollPrev(), end: !carousel.canScrollNext() })
    carousel.scrollTo(0, true)
    update()
    carousel.on("select", update).on("reInit", update)
    return () => { carousel.off("select", update).off("reInit", update) }
  }, [carousel, category, visible.length])
  return <section id="coleccion" className="store-collection" aria-labelledby="collection-title">
    <header className="collection-heading"><h2 id="collection-title">La colección.</h2>
      <div className="collection-arrows" role="group" aria-label="Recorrer las prendas">
        <button disabled={edge.start} onClick={() => carousel?.scrollPrev(Boolean(reduced))} aria-label="Prenda anterior"><ArrowLeft size={18}/></button>
        <button disabled={edge.end} onClick={() => carousel?.scrollNext(Boolean(reduced))} aria-label="Prenda siguiente"><ArrowRight size={18}/></button>
      </div></header>
    <div className="store-categories" role="group" aria-label="Filtrar por categoría">
      {["", ...categories].map(value => <button key={value} onClick={() => setCategory(value)} aria-pressed={category === value}>{value || "Todas"}</button>)}
    </div>
    <div className="collection-editorial">
    <div ref={viewport} className="collection-window"><ul className="collection-track" aria-label="Prendas del catálogo">
      <AnimatePresence initial={false}>
        {visible.map(item => <motion.li key={item.id} layout={!reduced} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, width: 0 }} transition={{ duration: reduced ? 0 : 0.18 }}>
          <Link href={item.href} draggable={false} onDragStart={e => e.preventDefault()} className="collection-card">
            <div className="collection-image">
              <ProductPhoto photos={item.photos} name={item.name} sizes="(max-width: 680px) 72vw, 28vw" />
              {item.camera && <span><Camera aria-hidden size={14}/> Con cámara</span>}
            </div>
            <small>{item.category}</small><h3>{item.name}</h3><p>{formatCurrency(item.price)}</p>
          </Link>
          {item.camera && <LiveFitting src={item.camera} name={item.name} label="Probar con cámara"/>}
        </motion.li>)}
      </AnimatePresence>
    </ul></div></div>
    {failed && <p role="status" className="inventory-status">No pudimos cargar el inventario. <button onClick={retry}>Reintentar</button></p>}
  </section>
}
