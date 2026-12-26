"use client"

import Image from "next/image"
import { useState } from "react"
import { ImageOff } from "lucide-react"
import { byKey } from "@/lib/assortment"

export function PiecePhoto({ sku, image, large }: { sku?: string | null; image?: string; large?: boolean }) {
  const product = byKey(sku)
  const src = image || product?.thumbnails?.[0] || product?.images[0]
  const [failed, setFailed] = useState("")
  if (!src || src === failed || !/^(\/[^/]|https:\/\/)/.test(src)) {
    return <ImageOff size={18} aria-label="Sin foto" />
  }
  const width = large ? 380 : 108
  return (
    <Image
      src={src}
      unoptimized={!src.startsWith("/")}
      width={width}
      height={width}
      alt=""
      onError={() => setFailed(src)}
    />
  )
}
