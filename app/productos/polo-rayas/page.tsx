import { studioCollection } from "@/lib/studio-collection"
import { formatCurrency } from "@/components/virtual-try-on/types"
import Image from "next/image"
import Link from "next/link"
import { LiveFitting } from "@/components/virtual-try-on/live-fitting"

export default function PoloPage() {
  return <main className="container mx-auto px-4 py-8">
    <Link href="/productos" className="underline underline-offset-4">← Volver al catálogo</Link>
    <div className="mt-8 grid gap-8 lg:grid-cols-2">
      <section aria-label="Imagen y probador de la prenda" className="space-y-4">
        <div className="relative aspect-[4/5] rounded-xl bg-muted">
          <Image fill priority src="/prendas/polo-estudio.webp" alt="Polo de rayas azul marino y blanco" className="object-contain" sizes="(max-width:1024px) 100vw, 50vw"/>
        </div>
        <Link href="/?look=polo-rayas" className="block text-center underline">Ver sobre la modelo 3D</Link>
        <LiveFitting label="Probarme con la cámara"/>
      </section>
      <section><p className="text-muted-foreground">Polos · Colección digital del estudio</p>
        <h1 className="mt-3 font-serif text-5xl">Polo de rayas</h1>
        <p className="mt-4 text-3xl font-semibold">{formatCurrency(studioCollection.find(item => item.id === "polo-rayas")!.price)}</p>
        <p className="mt-6">Prueba esta prenda con seguimiento corporal en vivo. Permite el acceso a la cámara y deja visibles los hombros y las caderas.</p>
        <p className="mt-4 text-muted-foreground">El ajuste es aproximado. El vídeo se procesa en tu dispositivo.</p>
      </section>
    </div>
  </main>
}
