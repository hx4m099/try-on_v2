import { redirectMigratedProduct } from "@/lib/studio-redirect"
import Link from "next/link"
import { notFound } from "next/navigation"
import { studioCollection } from "@/lib/studio-collection"
import { catalogPhotos } from "@/lib/catalog-image"
import { GarmentGallery } from "@/components/virtual-try-on/garment-gallery"
import { formatCurrency } from "@/components/virtual-try-on/types"

export default async function StudioProduct({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const item = studioCollection.find(product => product.id === slug && product.id !== "polo-rayas")
  if (!item) notFound()
  await redirectMigratedProduct(slug)
  return <main className="container mx-auto px-4 py-8">
    <Link href="/productos" className="underline">← Volver al catálogo</Link>
    <div className="product-studio mt-8 grid gap-8 lg:grid-cols-2">
      <section><GarmentGallery sku={item.id} name={item.nombre} gallery={catalogPhotos(item.id)} /></section>
      <div><p className="text-muted-foreground">{item.category} · Colección digital del estudio</p>
        <h1 className="my-4 font-display text-5xl font-semibold tracking-tight">{item.nombre}</h1>
        <p className="mb-6 text-3xl font-semibold">{formatCurrency(item.price)}</p><p>Color: {item.color}</p>
      </div>
    </div>
  </main>
}
