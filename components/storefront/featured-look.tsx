"use client"

import { useRef, useState } from "react"
import Link from "next/link"
import { ZoomIn, ZoomOut } from "lucide-react"
import { useScroll } from "framer-motion"
import { byKey, publicPath, turntable } from "@/lib/assortment"
import { wearableUrl } from "@/lib/wearable"
import { LiveFitting } from "@/components/virtual-try-on/live-fitting"
import { Product360 } from "./product-360"

const slug = "buzo-oversize-piedra"
const hoodie = turntable(slug)
const item = byKey(slug)
const camera = wearableUrl(null, item?.sku)
const descriptions = [
  "Felpa de algodón y capucha amplia.",
  "La manga cae desde el hombro.",
  "La capucha descansa sobre la espalda.",
  "El volumen del corte lateral.",
]

export function FeaturedLook() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] })
  const [angle, setAngle] = useState(0)
  const [zoom, setZoom] = useState(false)
  const side = Math.round(angle / 90) % 4
  if (!hoodie || !item) return null
  return (
    <section id="buzo-piedra" className="featured-look" ref={ref} aria-labelledby="featured-title">
      <div className="look-stage">
        <div className="look-story">
          <p>Buzos / Corte oversize</p>
          <h2 id="featured-title">
            Buzo <br />
            <em>piedra.</em>
          </h2>
          <p key={side} className="look-angle">
            {descriptions[side]}
          </p>
          <div className="look-actions">
            {camera && <LiveFitting src={camera} name={item.name} label="Probar con cámara" />}
            <Link href={publicPath(slug)}>Ver en el catálogo ↗</Link>
          </div>
        </div>
        <div
          className="look-photo"
          data-zoom={zoom}
          onPointerMove={(event) => {
            if (!zoom || event.pointerType !== "mouse") return
            const node = event.currentTarget
            const rect = node.getBoundingClientRect()
            node.style.setProperty(
              "--focus",
              (100 * (event.clientX - rect.left)) / rect.width +
                "% " +
                (100 * (event.clientY - rect.top)) / rect.height +
                "%",
            )
          }}
        >
          <Product360 {...hoodie} onAngle={setAngle} progress={scrollYProgress} />
          <button className="study-zoom" type="button" aria-pressed={zoom} onClick={() => setZoom(!zoom)}>
            {zoom ? <ZoomOut size={17} /> : <ZoomIn size={17} />} {zoom ? "Vista completa" : "Ver de cerca"}
          </button>
        </div>
      </div>
    </section>
  )
}
