"use client"

import { useHomeInventory } from "@/components/virtual-try-on/home-inventory"
import Image from "next/image"
import Link from "next/link"
import { publicPath, visibleProducts } from "@/lib/assortment"
import { formatCurrency } from "@/components/virtual-try-on/types"

export function PhotoRack() {
  const { products } = useHomeInventory()
  const garments = visibleProducts.filter(product => product.rack).flatMap(product => {
    if (!products) return [product]
    const current = products.find(row => row.id === product.id)
    return current ? [{ ...product, name: current.nombre, price: current.valor_unitario ?? product.price }] : []
  })
  return <section id="perchero" className="photo-rack" aria-labelledby="rack-title">
    <header><h2 id="rack-title">El perchero.</h2><Link className="rack-link" href="/productos?perchero=1">Explorar la sala ↗</Link></header>
    <div className="season-rail">
      {garments.map(product => <Link key={product.id} href={publicPath(product.id)} className="rack-garment">
        <div className="swing">
          <svg className="wood-hanger" aria-hidden="true" viewBox="0 0 120 44">
            <path d="M55 8c0-8 12-8 12-1 0 5-7 6-7 10v4" fill="none" stroke="currentColor" strokeWidth="2"/>
            <path d="M60 19 106 36q5 4-1 5l-45-9-45 9q-6-1-1-5Z" fill="var(--copper)" stroke="currentColor"/>
          </svg>
          <div className="hanging-photo"><Image src={product.rackImage ?? product.images[0]} alt={product.name} fill sizes="(max-width:700px) 42vw,22vw"/></div>
        </div>
        <span className="rack-caption">{product.name}<small>{formatCurrency(product.price)}</small></span>
      </Link>)}
    </div>
  </section>
}
