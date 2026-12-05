import Image from "next/image"
import Link from "next/link"
import { ArrowUpRight, Camera } from "lucide-react"

import { HomeCatalog } from "@/components/virtual-try-on/home-catalog"
import { HomeInventory } from "@/components/virtual-try-on/home-inventory"
import { LiveFitting } from "@/components/virtual-try-on/live-fitting"

export default function HomePage() {
  return (
    <main className="store-home">
      <section id="probador" className="fitting-hero" aria-labelledby="fitting-title">
        <picture className="fitting-portrait">
          <source media="(max-width: 680px)" srcSet="/catalogo/portada-movil.webp" />
          <Image src="/catalogo/portada.webp" alt="Retrato editorial con un polo de rayas azul marino y blanco" width={1536} height={1024} loading="eager" fetchPriority="high" sizes="100vw" />
        </picture>
        <div className="fitting-copy">
          <p className="fitting-label"><Camera size={16} aria-hidden /> Probador virtual</p>
          <h1 id="fitting-title">Pruébatelo.<br /><span>En directo.</span></h1>
          <p className="fitting-intro">Mira cómo te queda el polo de rayas con la cámara de tu dispositivo.</p>
          <div className="fitting-actions">
            <LiveFitting label="Abrir probador" />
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
