"use client"

import { turntable } from "@/lib/assortment"
import media from "@/lib/product-media.json"
import { Product360 } from "@/components/storefront/product-360"
import dynamic from "next/dynamic"
import Image from "next/image"
import { useState } from "react"
import { ZoomIn } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog"

const OrbitGarment = dynamic(() => import("@/components/storefront/orbit-garment"), { ssr: false })

export function GarmentGallery({ name, cover, gallery, model, sku }: { name: string; cover?: string; gallery?: unknown; model?: string | null; sku?: string | null }) {
  const code = sku?.replace(/^STUDIO-/, "")
  const turn = turntable(sku ?? "") ?? (code === "polo-rayas" ? media.hero : code === "vestido-vino" ? media.featured : null)
  const photos = [...new Set([cover, ...(Array.isArray(gallery) ? gallery : [])]
    .filter((url): url is string => typeof url === "string" && /^(https?:\/\/|\/[^/])/.test(url)))]
  const [selected, setSelected] = useState(0)
  const [failed, setFailed] = useState<string[]>([])
  const available = photos.filter(url => !failed.includes(url))
  const photo = available[selected] ?? available[0]
  return (
    <>
      {photo && <div className="relative aspect-[4/5] max-h-[68svh] w-full overflow-hidden rounded-2xl border bg-muted">
        <>
          <Image data-product-cover style={{viewTransitionName:"tryon-product"}} src={photo} alt={name} fill sizes="(min-width: 1024px) 56vw, 100vw" className="object-contain motion-safe:transition-transform motion-safe:duration-500 motion-safe:hover:scale-110" onError={() => setFailed(previous => [...previous, photo])} />
          <Dialog>
            <DialogTrigger asChild><Button variant="secondary" className="absolute bottom-4 right-4"><ZoomIn /> Ampliar imagen</Button></DialogTrigger>
            <DialogContent className="sm:max-w-4xl">
              <DialogTitle>{name}</DialogTitle>
              <div className="relative h-[70svh] overflow-auto rounded-lg bg-muted">
                <div className="relative h-[140svh] min-w-[150%]"><Image src={photo} alt={name} fill className="object-contain" /></div>
              </div>
            </DialogContent>
          </Dialog>
        </>
      </div>}
      {!photo && turn && <figure><div className="detail-turn"><Product360 {...turn}/></div><figcaption className="mt-2 text-sm text-muted-foreground">Vista 360° · Arrastra para girar.</figcaption></figure>}
      {!turn && !photo && !model && <p className="py-4 text-sm text-muted-foreground">Esta prenda aún no tiene fotografía de estudio.</p>}
      {model && (photo || !turn) && <Dialog><DialogTrigger asChild><Button variant="outline">Ver prenda en 360°</Button></DialogTrigger>
        <DialogContent><DialogTitle>{name} · Vista 360°</DialogTitle><OrbitGarment src={model}/></DialogContent></Dialog>}
      {available.length > 1 && <div aria-label="Vistas de la prenda" className="mt-3 flex flex-wrap gap-2">
        {available.map((url, index) => <button key={url} type="button" aria-label={`Ver imagen ${index + 1}`} aria-pressed={url === photo} onClick={() => setSelected(index)}
          className="relative size-16 overflow-hidden rounded-lg border bg-muted aria-pressed:ring-2 aria-pressed:ring-primary focus-visible:outline-2">
          <Image src={url} alt="" fill sizes="64px" className="object-contain" />
        </button>)}
      </div>}
    </>
  )
}
