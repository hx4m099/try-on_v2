"use client"

import Image from "next/image"
import { useState } from "react"
import { ImageOff, ZoomIn } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog"

export function GarmentGallery({ name, cover, gallery }: { name: string; cover?: string; gallery?: unknown }) {
  const photos = [...new Set([cover, ...(Array.isArray(gallery) ? gallery : [])]
    .filter((url): url is string => typeof url === "string" && /^(https?:\/\/|\/[^/])/.test(url)))]
  const [selected, setSelected] = useState(0)
  const [failed, setFailed] = useState<string[]>([])
  const available = photos.filter(url => !failed.includes(url))
  const photo = available[selected] ?? available[0]
  return (
    <>
      <div className="relative aspect-[4/5] max-h-[68svh] w-full overflow-hidden rounded-2xl border bg-muted">
        {photo ? <>
          <Image src={photo} alt={name} fill sizes="(min-width: 1024px) 56vw, 100vw" className="object-contain motion-safe:transition-transform motion-safe:duration-500 motion-safe:hover:scale-110" onError={() => setFailed(previous => [...previous, photo])} />
          <Dialog>
            <DialogTrigger asChild><Button variant="secondary" className="absolute bottom-4 right-4"><ZoomIn /> Ampliar foto</Button></DialogTrigger>
            <DialogContent className="sm:max-w-4xl">
              <DialogTitle>{name}</DialogTitle>
              <div className="relative h-[70svh] overflow-auto rounded-lg bg-muted">
                <div className="relative h-[140svh] min-w-[150%]"><Image src={photo} alt={name} fill className="object-contain" /></div>
              </div>
            </DialogContent>
          </Dialog>
        </> : <p className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-muted-foreground"><ImageOff aria-hidden />Fotografía no disponible</p>}
      </div>
      {available.length > 1 && <div aria-label="Vistas de la prenda" className="mt-3 flex flex-wrap gap-2">
        {available.map((url, index) => <button key={url} type="button" aria-label={`Ver fotografía ${index + 1}`} aria-pressed={url === photo} onClick={() => setSelected(index)}
          className="relative size-16 overflow-hidden rounded-lg border bg-muted aria-pressed:ring-2 aria-pressed:ring-primary focus-visible:outline-2">
          <Image src={url} alt="" fill sizes="64px" className="object-contain" />
        </button>)}
      </div>}
    </>
  )
}
