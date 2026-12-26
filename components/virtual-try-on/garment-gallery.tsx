"use client"

import { byKey, turntable } from "@/lib/assortment"
import media from "@/lib/product-media.json"
import { Product360 } from "@/components/storefront/product-360"
import dynamic from "next/dynamic"
import Image from "next/image"
import { useMemo, useState } from "react"
import { Rotate3D, ZoomIn } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog"

const OrbitGarment = dynamic(() => import("@/components/storefront/orbit-garment"), { ssr: false })

export function GarmentGallery({
  name,
  cover,
  gallery,
  model,
  sku,
}: {
  name: string
  cover?: string
  gallery?: unknown
  model?: string | null
  sku?: string | null
}) {
  const code = sku?.replace(/^STUDIO-/, "")
  const turn = useMemo(
    () =>
      turntable(sku ?? "") ??
      (code === "polo-rayas" ? media.hero : code === "vestido-vino" ? media.featured : null),
    [sku, code],
  )
  const [rotating, setRotating] = useState(false)
  const faceModel = byKey(sku)?.faceModel
  const canSpin = !!turn || !!faceModel
  const photos = [
    ...new Set(
      [cover, ...(Array.isArray(gallery) ? gallery : [])].filter(
        (url): url is string => typeof url === "string" && /^(https?:\/\/|\/[^/])/.test(url),
      ),
    ),
  ]
  const [selected, setSelected] = useState(0)
  const [failed, setFailed] = useState<string[]>([])
  const available = photos.filter((url) => !failed.includes(url))
  const photo = available[selected] ?? available[0]
  const spin = canSpin && (rotating || !photo)
  return (
    <div className="item-gallery">
      {(photo || spin) && (
        <div className="gallery-bed">
          {spin ? (
            <>
              <Product360 image={turn?.image ?? photo} alt={name} frames={turn?.frames} model={faceModel} />
              <span className="swipe-cue">
                <Rotate3D size={16} /> Arrastra para girar
              </span>
            </>
          ) : (
            <>
              <Image
                key={photo}
                data-product-cover
                loading="eager"
                style={{ viewTransitionName: "tryon-product" }}
                src={photo}
                alt={name}
                fill
                sizes="(min-width: 1024px) 56vw, 100vw"
                className="object-contain motion-safe:transition-transform motion-safe:duration-500 motion-safe:hover:scale-110"
                onError={() => setFailed((previous) => [...previous, photo])}
              />
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="secondary" aria-label="Ampliar imagen" className="gallery-zoom">
                    <ZoomIn />
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-4xl">
                  <DialogTitle>{name}</DialogTitle>
                  <div className="relative h-[70svh] overflow-auto rounded-lg bg-muted" data-lenis-prevent="">
                    <div className="relative h-[140svh] min-w-[150%]">
                      <Image src={photo} alt={name} fill className="object-contain" />
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </>
          )}
        </div>
      )}
      {!canSpin && !photo && !model && (
        <p className="py-4 text-sm text-muted-foreground">Esta prenda aún no tiene fotografía de estudio.</p>
      )}
      <div role="group" aria-label="Vistas de la pieza" className="gallery-switch">
        {(canSpin || available.length > 1) &&
          available.map((url, index) => (
            <button
              key={url}
              type="button"
              aria-label={`Ver imagen ${index + 1}`}
              aria-pressed={!spin && url === photo}
              onClick={() => {
                setRotating(false)
                setSelected(index)
              }}
            >
              <Image src={url} alt="" width={80} height={80} className="object-contain" />
            </button>
          ))}
        {canSpin && !!photo && (
          <button type="button" aria-pressed={spin} onClick={() => setRotating(true)}>
            <Rotate3D size={20} />
            360°
          </button>
        )}
        {!canSpin && model && (
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">Ver prenda en 360°</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogTitle>{name} · Vista 360°</DialogTitle>
              <OrbitGarment src={model} />
            </DialogContent>
          </Dialog>
        )}
      </div>
    </div>
  )
}
