import Link from "next/link"
import { ArrowUpRight } from "lucide-react"
import { SampleCollection } from "@/components/virtual-try-on/sample-collection"

export default function HomePage() {
  return <main className="atelier-home">
    <div className="atelier-layout">
      <div className="atelier-copy">
        <p className="atelier-kicker">TRYON / ESTUDIO DE MODA</p>
        <h1>La forma<br />del <em>tejido.</em></h1>
        <p className="atelier-intro">Explora el volumen, los pliegues y la silueta de una prenda desde cualquier ángulo.</p>
        <Link href="/productos" className="atelier-link">Ver catálogo <ArrowUpRight size={19} /></Link>
      </div>
      <SampleCollection />
    </div>
    <footer className="atelier-footer"><span>TRYON</span><Link href="/login">Acceso de gestión ↗</Link></footer>
  </main>
}
