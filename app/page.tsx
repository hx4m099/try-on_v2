import Image from "next/image"
import Link from "next/link"
import { ArrowUpRight, Camera } from "lucide-react"

import { HomeCatalog } from "@/components/virtual-try-on/home-catalog"
import { HomeInventory } from "@/components/virtual-try-on/home-inventory"
import { studioCollection } from "@/lib/studio-collection"

export default function HomePage() {
  return (
    <main className="store-home">
      <section id="probador" className="fitting-hero" aria-labelledby="fitting-title">
        <div className="collection-composition" aria-hidden="true">
          {["vestido-vino", "capa-corta", "falda-plisada"].map(id => {
            const item = studioCollection.find(product => product.id === id)
            return item && <Image key={id} src={item.image} alt="" width={480} height={560} sizes="30vw" loading="eager" />
          })}
        </div>
        <div className="fitting-copy">
          <p className="fitting-label"><Camera size={16} aria-hidden /> Probador virtual</p>
          <h1 id="fitting-title">Pruébatelo.<br /><span>En directo.</span></h1>
          <p className="fitting-intro">Explora la colección. Elige una prenda con probador y mira cómo te queda con tu cámara.</p>
          <div className="fitting-actions">
            <Link className="fitting-primary" href="/productos?camara=1">Elegir prenda</Link>
            <Link href="/productos">Ver catálogo <ArrowUpRight size={17} aria-hidden /></Link>
          </div>
        </div>
      </section>

      <HomeInventory><HomeCatalog /></HomeInventory>

      <footer className="store-footer">
        <Link className="store-signature" href="/">TRYON WEB</Link>
        <nav aria-label="Enlaces de pie de página">
          <a href="#probador">Probador virtual</a>
          <Link href="/productos">Catálogo</Link>
        </nav>
      </footer>
    </main>
  )
}
