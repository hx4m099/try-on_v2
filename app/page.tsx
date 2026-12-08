import { PhotoRack } from "@/components/storefront/photo-rack"
import { FeaturedLook } from "@/components/storefront/featured-look"
import Link from "next/link"
import { Hero } from "@/components/storefront/hero"
import { CameraGuide } from "@/components/storefront/camera-guide"

import { HomeCatalog } from "@/components/virtual-try-on/home-catalog"
import { HomeInventory } from "@/components/virtual-try-on/home-inventory"

export default function HomePage() {
  return (
    <main className="store-home">
      <Hero />
      <HomeInventory><PhotoRack /><HomeCatalog /></HomeInventory>
      <FeaturedLook />
      <CameraGuide />

      <footer className="store-footer">
        <Link className="store-signature" href="/">TryOn</Link>
        <nav aria-label="Enlaces de pie de página">
          <a href="#guia-camara">Probador virtual</a>
          <Link href="/productos">Catálogo</Link>
          <Link href="/creditos">Créditos</Link>
        </nav>
      </footer>
    </main>
  )
}
