"use client"

import Image from "next/image"
import { useState } from "react"

export function ProductPhoto({ photos, sizes }: { photos: string[]; name: string; sizes: string }) {
  const [failed, setFailed] = useState<string[]>([])
  const [loaded, setLoaded] = useState<string[]>([])
  const markLoaded = (src: string) => setLoaded(previous => previous.includes(src) ? previous : [...previous, src])
  const available = Array.from(new Set(photos)).filter(src => !failed.includes(src))
  const [front, alternate] = available
  const fail = (src: string) => setFailed(previous => [...previous, src])
  if (!front) return <div className="photo-unavailable">Imagen pendiente</div>
  return <div className="product-photo" data-product-image data-ready={loaded.includes(front)} data-alternate={!!alternate && loaded.includes(alternate)}>
    <Image key={front} src={front} alt="" fill sizes={sizes} onLoad={() => markLoaded(front)} onError={() => fail(front)} />
    {alternate && <Image key={alternate} className="photo-alternate" onLoad={() => markLoaded(alternate)} src={alternate} alt="" fill sizes={sizes} onError={() => fail(alternate)} />}
  </div>
}
