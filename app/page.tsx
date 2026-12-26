import { DeferredCollection } from "@/components/storefront/deferred-collection"
import Link from "next/link"
import { Hero } from "@/components/storefront/hero"

import { StudioEntry } from "@/components/storefront/studio-entry"
import { turntable } from "@/lib/assortment"

const intro = turntable("blazer-cruzado")

export default function HomePage() {
  return (
    <main className="store-home">
      {intro && <StudioEntry frames={intro.frames}/>}
      <Hero />
      <DeferredCollection />

      <footer className="store-footer">
        <Link className="store-signature" href="/">TryOn</Link>
        <nav aria-label="Enlaces de pie de página">
          <a href="#guia-camara">Probador virtual</a>
          <Link href="/legal/terminos">Términos</Link><Link href="/legal/privacidad">Privacidad</Link><Link href="/legal/envios">Envíos y devoluciones</Link><Link href="/cuenta/pedidos">Mis pedidos</Link>
          <Link href="/productos">Catálogo</Link>
          <details><summary className="cursor-pointer">Créditos 3D</summary>
            <a href="https://sketchfab.com/3d-models/22d1f6c446d145d0ad63250238069904">Jacket · Aumkar.Rane · adaptación y rig</a> · <a href="https://sketchfab.com/3d-models/d51e89bfa33646ba8771ddf972dc1af2">Hoodie · Alexander Kurmanin · adaptación</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
          </details>
        </nav>
      </footer>
    </main>
  )
}
