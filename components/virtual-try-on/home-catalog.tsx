"use client"

import { catalogFits } from "@/lib/studio-collection"
import { catalogImage } from "@/lib/catalog-image"
import Link from "next/link"
import { useEffect, useState } from "react"
import { ArrowUpRight } from "lucide-react"
import { apiFetch } from "@/lib/api-client"
import { formatCurrency } from "./types"

type Product = { id:string; sku?:string; nombre:string; destacado?:boolean; valor_unitario:number|null; categorias?:{id:string;nombre:string}; metadata?:{material?:string;image_url?:string} }

export function HomeCatalog(){
  const [products,setProducts]=useState<Product[]|null>(null)
  const [failed,setFailed]=useState(false)
  useEffect(()=>{
    const controller=new AbortController()
    apiFetch<{data:Product[]}>("/api/products",{signal:controller.signal})
      .then(result=>setProducts(result.data))
      .catch(()=>{if(!controller.signal.aborted)setFailed(true)})
    return ()=>controller.abort()
  },[])
  const categories=new Map(products?.flatMap(p=>p.categorias?[[p.categorias.id,p.categorias.nombre] as const]:[]))
  const featured=products?.filter(p=>p.destacado)
  const selection=featured?.length?featured:products
  return <section className="home-selection" aria-labelledby="selection-title">
    <div className="home-section-head"><h2 id="selection-title">{featured?.length?"Prendas destacadas":"Del catálogo"}</h2><Link href="/productos">Ver todo ↗</Link></div>
    {failed?<p role="status">No pudimos cargar las prendas.</p>:!products?<p role="status">Cargando catálogo…</p>:!products.length?<p>Todavía no hay prendas publicadas.</p>:<div className="home-products">{selection?.slice(0,4).map(p=><Link key={p.id} href={`/productos/${p.id}`}>
      <img alt={p.metadata?.image_url || catalogFits.has(p.sku ?? "") ? "" : "Ilustración de categoría"} src={catalogImage(p.nombre,p.metadata?.image_url || catalogFits.get(p.sku ?? "")?.preview)} loading="lazy" />
      <small>{p.categorias?.nombre}</small><h3>{p.nombre}</h3>
      {typeof p.metadata?.material==="string" && <p>{p.metadata.material}</p>}
      <span>{formatCurrency(p.valor_unitario)} <ArrowUpRight aria-hidden size={18}/></span>
    </Link>)}</div>}
    {categories.size>0 && <nav aria-label="Categorías de prendas" className="home-categories"><strong>Categorías</strong>{Array.from(categories,([id,name])=><Link href={`/categorias/${id}`} key={id}>{name}</Link>)}</nav>}
  </section>
}
