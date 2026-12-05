"use client"

import Image from "next/image"
import { catalogFits, isSeedProduct } from "@/lib/studio-collection"
import { catalogImage } from "@/lib/catalog-image"
import Link from "next/link"
import { useHomeInventory } from "./home-inventory"
import { ArrowUpRight } from "lucide-react"
import { formatCurrency } from "./types"

export function HomeCatalog(){
  const { products, failed, retry } = useHomeInventory()
  const categories=new Map(products?.flatMap(p=>p.categorias?[[p.categorias.id,p.categorias.nombre] as const]:[]))
  const featured=products?.filter(p=>p.destacado)
  const selection=featured?.length?featured:products
  return <section className="home-selection" aria-labelledby="selection-title">
    <div className="home-section-head"><h2 id="selection-title">{featured?.length?"Prendas destacadas":"Del catálogo"}</h2><Link href="/productos">Ver todo ↗</Link></div>
    {failed?<p role="status">No pudimos cargar las prendas. <button className="underline" onClick={retry}>Reintentar</button></p>:!products?<p role="status">Cargando catálogo…</p>:!products.length?<p>Todavía no hay prendas publicadas.</p>:<div className="home-products">{selection?.slice(0,4).map(p=><Link key={p.id} href={`/productos/${p.id}`}>
      <Image width={480} height={560} alt={p.metadata?.image_url || catalogFits.has(p.sku ?? "") ? "" : "Ilustración de categoría"} src={catalogImage(p.nombre,p.metadata?.image_url || catalogFits.get(p.sku ?? "")?.preview)} loading="lazy" />
      <small>{p.categorias?.nombre}{isSeedProduct(p.sku) && " · Demostración"}</small><h3>{p.nombre}</h3>
      {typeof p.metadata?.material==="string" && <p>{p.metadata.material}</p>}
      <span>{formatCurrency(p.valor_unitario)} <ArrowUpRight aria-hidden size={18}/></span>
    </Link>)}</div>}
    {categories.size>0 && <nav aria-label="Categorías de prendas" className="home-categories"><strong>Categorías</strong>{Array.from(categories,([id,name])=><Link href={`/categorias/${id}`} key={id}>{name}</Link>)}</nav>}
  </section>
}
