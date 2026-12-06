import Link from "next/link"
import { Hero } from "@/components/storefront/hero"
import { CameraGuide } from "@/components/storefront/camera-guide"

import { HomeCatalog } from "@/components/virtual-try-on/home-catalog"
import { HomeInventory } from "@/components/virtual-try-on/home-inventory"

export default function HomePage() {
  return (
    <main className="store-home">
      <Hero />
      <HomeInventory><HomeCatalog /></HomeInventory>
      <CameraGuide />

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
