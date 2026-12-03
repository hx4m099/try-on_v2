import Link from "next/link"
import { notFound } from "next/navigation"
import { studioCollection } from "@/lib/studio-collection"
import { GarmentStage } from "@/components/virtual-try-on/garment-stage"

export default async function StudioProduct({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const item = studioCollection.find(product => product.id === slug && product.id !== "polo-rayas")
  if (!item) notFound()
  return <main className="container mx-auto px-4 py-8">
    <Link href="/productos" className="underline">← Volver al catálogo</Link>
    <div className="product-studio mt-8 grid gap-8 lg:grid-cols-2">
      <GarmentStage src={`/estudio/${item.model}`} name={item.nombre} poster={item.image}/>
      <div><p className="text-muted-foreground">{item.category} · Colección del estudio</p>
        <h1 className="my-4 font-serif text-5xl">{item.nombre}</h1>
        <p>Muestra digital en color {item.color.toLowerCase()}, disponible para explorar sobre la modelo.</p>
        <Link href={`/?look=${item.id}`} className="atelier-link">Probar en el vestidor 3D ↗</Link>
      </div>
    </div>
  </main>
}
