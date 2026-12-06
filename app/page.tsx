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
      <PhotoRack />
      <HomeInventory><HomeCatalog /></HomeInventory>
      <FeaturedLook />
      <CameraGuide />

      <footer className="store-footer">
        <Link className="store-signature" href="/">TryOn</Link>
        <nav aria-label="Enlaces de pie de página">
          <a href="#guia-camara">Probador virtual</a>
          <Link href="/productos">Catálogo</Link>
          <a href="https://sketchfab.com/3d-models/ef5004219aad4e8f933b6cb39ad48745">Camiseta de Arkify 3D</a>
          <a href="https://sketchfab.com/3d-models/8c838d3ea1e8494396438b5f5dc78ad8">Camiseta de ajith98adithya</a>
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
        </nav>
      </footer>
    </main>
  )
}
