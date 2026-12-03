import { HomeMotion } from "@/components/virtual-try-on/home-motion"
import Image from "next/image"
import Link from "next/link"
import { ArrowUpRight } from "lucide-react"
import { LiveFitting } from "@/components/virtual-try-on/live-fitting"
import { HomeCatalog } from "@/components/virtual-try-on/home-catalog"
import { SampleCollection } from "@/components/virtual-try-on/sample-collection"

export default function HomePage() {
  return <main className="atelier-home">
    <HomeMotion/>
    <div className="atelier-layout">
      <div className="studio-aperture" aria-hidden="true"><span>TRYON</span></div>
      <div className="atelier-copy">
        <p className="atelier-kicker">TRYON WEB</p>
        <h1><span className="hero-line">Tu vestidor</span><span className="hero-line"><em>virtual.</em></span></h1>
        <p className="atelier-intro">Explora prendas por categoría, consulta su disponibilidad y descubre cuáles puedes probarte con la cámara.</p>
        <div className="home-actions"><Link href="/productos" className="atelier-link">Ver catálogo <ArrowUpRight size={18}/></Link><Link href="#probador">Ir al probador ↘</Link></div>
      </div>
      <figure className="atelier-figure hero-showcase"><div className="home-cover"><span className="studio-orbit" aria-hidden="true"/><span className="studio-word" aria-hidden="true">ESTUDIO</span><Image priority fill sizes="(max-width:760px) 100vw, 52vw" src="/prendas/estudio-virtual.webp" alt="Ilustración editorial de una persona probándose una chaqueta ante un espejo digital"/></div>
        <figcaption><strong>Moda en otra dimensión</strong><span>Ilustración conceptual</span></figcaption>
      </figure>
    </div>
    <div className="studio-divider"><span>Descubre. Explora. Pruébate.</span><a href="#probador">Tu próxima perspectiva ↓</a></div>
    <HomeCatalog/>
    <section id="probador" className="home-method"><div><p className="atelier-kicker">PROBADOR EN VIVO</p><h2>Prendas con cámara</h2><img className="fitting-preview" src="/prendas/polo-estudio.webp" alt="Polo de rayas"/><LiveFitting label="Probar polo de rayas"/></div><ol>
      <li><strong>Activa tu cámara</strong><p>Elige la prenda y permite el acceso. El vídeo se procesa en tu dispositivo.</p></li>
      <li><strong>Encuadra el torso</strong><p>Deja visibles hombros y caderas. Mueve los brazos o gira despacio para ver el polo desde otro ángulo.</p></li>
      <li><strong>Observa el ajuste</strong><p>La posición es aproximada. Puedes detener la cámara o cerrar el probador en cualquier momento.</p></li>
    </ol></section>
    <section id="estudio" className="home-detail"><div><p className="atelier-kicker">ESTUDIO DE PRENDAS</p><h2>Volumen y pliegues</h2><p>Observa cómo la luz recorre los pliegues de la falda o el cuello de la capa. Gira cada muestra para ver su construcción en 3D.</p></div><SampleCollection/></section>
    <footer className="atelier-footer"><span>TRYON</span><Link href="/login">Acceso de gestión ↗</Link></footer>
  </main>
}
