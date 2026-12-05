import { Suspense } from "react"
import { HomeInventory } from "@/components/virtual-try-on/home-inventory"
import { studioCollection, studioHref } from "@/lib/studio-collection"
import { HomeMotion } from "@/components/virtual-try-on/home-motion"
import { StudioAvatar } from "@/components/virtual-try-on/studio-avatar"
import Image from "next/image"
import Link from "next/link"
import { ArrowUpRight } from "lucide-react"
import { LiveFitting } from "@/components/virtual-try-on/live-fitting"
import { HomeCatalog } from "@/components/virtual-try-on/home-catalog"
import { SampleCollection } from "@/components/virtual-try-on/sample-collection"

export default function HomePage() {
  return <HomeInventory><main className="atelier-home">
    <HomeMotion/>
    <div className="atelier-layout">
      <div className="studio-aperture" aria-hidden="true"><span>TRYON</span></div>
      <div className="atelier-copy">
        <p className="atelier-kicker">TRYON WEB / VESTIDOR 3D</p>
        <h1><span className="hero-line">Pruébate</span><span className="hero-line"><em>el look.</em></span></h1>
        <p className="atelier-intro">Elige una prenda, gira la modelo y explora el corte de frente, de perfil y de espaldas.</p>
        <div className="home-actions"><Link href="/productos" className="atelier-link">Ver catálogo <ArrowUpRight size={18}/></Link><Link href="#probador">Probarme con mi cámara</Link></div>
      </div>
      <figure className="atelier-figure hero-showcase"><Suspense fallback={<div className="avatar-studio look-resolving"><Image src={studioCollection[0].image} fill sizes="(max-width:760px) 90vw, 47vw" alt={studioCollection[0].nombre} className="object-contain"/></div>}><StudioAvatar/></Suspense></figure>
    </div>

    <section className="lookbook-edit" aria-labelledby="edit-heading">
      <div className="home-section-head"><h2 id="edit-heading">Vestidos</h2><Link href="/productos">Ver catálogo ↗</Link></div>
      <div className="edit-grid">{studioCollection.filter(item => item.category === "Vestidos").map(item =>
        <Link key={item.id} href={studioHref(item.id)}><Image src={item.image} width={680} height={800} sizes="(max-width:760px) 45vw, 42vw" alt={item.nombre}/><span>{item.nombre} ↗</span></Link>
      )}</div>
    </section>
    <HomeCatalog/>
    <section id="probador" className="home-method"><div><p className="atelier-kicker">PROBADOR EN VIVO</p><h2>El polo, con tu cámara</h2><Image width={480} height={560} className="fitting-preview" src="/prendas/polo-estudio.webp" alt="Polo de rayas"/><LiveFitting label="Probarme con mi cámara"/></div><ol>
      <li><strong>Activa tu cámara</strong><p>Elige la prenda y permite el acceso. El vídeo se procesa en tu dispositivo.</p></li>
      <li><strong>Encuadra el torso</strong><p>Deja visibles hombros y caderas. Mueve los brazos o gira despacio para ver el polo desde otro ángulo.</p></li>
      <li><strong>Observa el ajuste</strong><p>La posición es aproximada. Puedes detener la cámara o cerrar el probador en cualquier momento.</p></li>
    </ol></section>
    <section id="estudio" className="home-detail"><div><p className="atelier-kicker">ESTUDIO DE PRENDAS</p><h2>Explorar la prenda en 3D</h2><p>Gira la pieza aislada para observar el cuello, los bordes y los pliegues.</p></div><SampleCollection/></section>
    <footer className="atelier-footer"><span>TRYON</span><nav aria-label="Enlaces de pie de página"><Link href="/productos">Catálogo</Link><a href="#probador">Probador con cámara</a></nav></footer>
  </main></HomeInventory>
}
