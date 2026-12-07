"use client"

import Image from "next/image"
import { useState } from "react"

export function ProductPhoto({ photos, sizes }: { photos: string[]; name: string; sizes: string }) {
  const [failed, setFailed] = useState<string[]>([])
  const [ready, setReady] = useState(false)
  const available = photos.filter(src => !failed.includes(src))
  const [front, alternate] = available
  const fail = (src: string) => setFailed(previous => [...previous, src])
  if (!front) return <div className="photo-unavailable">Imagen pendiente</div>
  return <div className="product-photo" data-ready={ready}>
    <Image data-product-image src={front} alt="" fill sizes={sizes} onLoad={() => setReady(true)} onError={() => fail(front)} />
    {alternate && <Image className="photo-alternate" src={alternate} alt="" fill sizes={sizes} onError={() => fail(alternate)} />}
  </div>
}
