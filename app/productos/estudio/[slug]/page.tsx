import Link from "next/link"
import { notFound } from "next/navigation"
import { studioCollection } from "@/lib/studio-collection"
import Image from "next/image"
import { formatCurrency } from "@/components/virtual-try-on/types"

export default async function StudioProduct({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const item = studioCollection.find(product => product.id === slug && product.id !== "polo-rayas")
  if (!item) notFound()
  return <main className="container mx-auto px-4 py-8">
    <Link href="/productos" className="underline">← Volver al catálogo</Link>
    <div className="product-studio mt-8 grid gap-8 lg:grid-cols-2">
      <Image src={item.image} alt={item.nombre} width={680} height={800} priority className="w-full max-h-[70svh] rounded-xl bg-[#ede7df] object-contain"/>
      <div><p className="text-muted-foreground">{item.category} · Colección digital del estudio</p>
        <h1 className="my-4 font-serif text-5xl">{item.nombre}</h1>
        <p className="mb-6 text-3xl font-semibold">{formatCurrency(item.price)}</p><p>Color: {item.color}</p>
        <Link href={`/?look=${item.id}`} className="atelier-link">Probar en el vestidor 3D ↗</Link>
      </div>
    </div>
  </main>
}
