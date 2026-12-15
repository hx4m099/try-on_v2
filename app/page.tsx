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
          <details><summary className="cursor-pointer">Créditos 3D</summary>
            <a href="https://sketchfab.com/3d-models/22d1f6c446d145d0ad63250238069904">Jacket · Aumkar.Rane · adaptación y rig</a> · <a href="https://sketchfab.com/3d-models/d51e89bfa33646ba8771ddf972dc1af2">Hoodie · Alexander Kurmanin · adaptación</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
          </details>
        </nav>
      </footer>
    </main>
  )
}
