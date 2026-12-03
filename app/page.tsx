import { studioCollection, studioHref } from "@/lib/studio-collection"
import { HomeMotion } from "@/components/virtual-try-on/home-motion"
import { StudioAvatar } from "@/components/virtual-try-on/studio-avatar"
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
        <h1><span className="hero-line">Pruébate</span><span className="hero-line"><em>el look.</em></span></h1>
        <p className="atelier-intro">Elige una prenda del catálogo y gira a la modelo para ver cómo queda desde cada ángulo.</p>
        <div className="home-actions"><Link href="/productos" className="atelier-link">Ver catálogo <ArrowUpRight size={18}/></Link><Link href="#probador">Probarme con mi cámara</Link></div>
      </div>
      <figure className="atelier-figure hero-showcase"><StudioAvatar/></figure>
    </div>

    <section className="lookbook-edit" aria-labelledby="edit-heading">
      <div className="home-section-head"><h2 id="edit-heading">Vestidos del estudio</h2><Link href="/productos">Ver catálogo ↗</Link></div>
      <div className="edit-grid">{studioCollection.filter(item => item.category === "Vestidos").map(item =>
        <Link key={item.id} href={studioHref(item.id)}><img src={item.image} loading="lazy" alt={item.nombre + " sobre la modelo"}/><span>{item.nombre} ↗</span></Link>
      )}</div>
    </section>
    <HomeCatalog/>
    <section id="probador" className="home-method"><div><p className="atelier-kicker">PROBADOR EN VIVO</p><h2>Prendas con cámara</h2><img className="fitting-preview" src="/prendas/polo-estudio.webp" alt="Polo de rayas"/><LiveFitting label="Probarme con mi cámara"/></div><ol>
      <li><strong>Activa tu cámara</strong><p>Elige la prenda y permite el acceso. El vídeo se procesa en tu dispositivo.</p></li>
      <li><strong>Encuadra el torso</strong><p>Deja visibles hombros y caderas. Mueve los brazos o gira despacio para ver el polo desde otro ángulo.</p></li>
      <li><strong>Observa el ajuste</strong><p>La posición es aproximada. Puedes detener la cámara o cerrar el probador en cualquier momento.</p></li>
    </ol></section>
    <section id="estudio" className="home-detail"><div><p className="atelier-kicker">ESTUDIO DE PRENDAS</p><h2>Volumen y pliegues</h2><p>Observa cómo la luz recorre los pliegues de la falda o el cuello de la capa. Gira cada muestra para ver su construcción en 3D.</p></div><SampleCollection/></section>
    <footer className="atelier-footer"><span>TRYON</span><Link href="/login">Acceso de gestión ↗</Link></footer>
  </main>
}
