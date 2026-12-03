import Image from "next/image"
import Link from "next/link"
import { ArrowUpRight } from "lucide-react"
import { LiveFitting } from "@/components/virtual-try-on/live-fitting"
import { HomeCatalog } from "@/components/virtual-try-on/home-catalog"
import { SampleCollection } from "@/components/virtual-try-on/sample-collection"

export default function HomePage() {
  return <main className="atelier-home">
    <div className="atelier-layout">
      <div className="atelier-copy">
        <p className="atelier-kicker">TRYON / ESTUDIO DE MODA</p>
        <h1>El polo,<br/><em>en tu piel.</em></h1>
        <p className="atelier-intro">Descubre el catálogo y prueba el polo de rayas en vivo con tu cámara.</p>
        <div className="home-actions"><Link href="/productos" className="atelier-link">Ver catálogo <ArrowUpRight size={18}/></Link><LiveFitting label="Probar con la cámara"/></div>
      </div>
      <figure className="atelier-figure"><div className="home-cover"><Image priority fill sizes="(max-width:760px) 100vw, 52vw" src="/prendas/polo-estudio.webp" alt="Polo azul marino y blanco, con cuello abierto y mangas cortas, visto en tres cuartos"/></div>
        <figcaption><strong>Polo de rayas</strong><span>Disponible en el probador</span></figcaption>
      </figure>
    </div>
    <HomeCatalog/>
    <section className="home-method"><div><p className="atelier-kicker">PROBADOR EN VIVO</p><h2>Cómo probarte el polo</h2></div><ol>
      <li><strong>Activa tu cámara</strong><p>Pulsa «Probar con la cámara» y permite el acceso. El vídeo se procesa en tu dispositivo.</p></li>
      <li><strong>Encuadra el torso</strong><p>Deja visibles hombros y caderas. Mueve los brazos o gira despacio para ver el polo desde otro ángulo.</p></li>
      <li><strong>Observa el ajuste</strong><p>La posición es aproximada. Puedes detener la cámara o cerrar el probador en cualquier momento.</p></li>
    </ol></section>
    <section className="home-detail"><div><p className="atelier-kicker">ESTUDIO DE PRENDAS</p><h2>Volumen y pliegues</h2><p>Observa cómo la luz recorre los pliegues de la falda o el cuello de la capa. Gira cada muestra para ver su construcción en 3D.</p></div><SampleCollection/></section>
    <footer className="atelier-footer"><span>TRYON</span><Link href="/login">Acceso de gestión ↗</Link></footer>
  </main>
}
