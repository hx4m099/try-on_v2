"use client"

import { useRef, useState } from "react"
import Link from "next/link"
import { useMotionValueEvent, useScroll } from "framer-motion"
import { byKey, publicPath, turntable } from "@/lib/assortment"

const slug = "buzo-oversize-piedra"
const hoodie = turntable(slug)
import { Product360 } from "./product-360"
import { useReducedMotion } from "./use-reduced-motion"

export function FeaturedLook() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({target: ref, offset: ["start start", "end end"]})
  const reduced = useReducedMotion()
  const [view, setView] = useState(0)
  useMotionValueEvent(scrollYProgress, "change", value => setView(Math.round(value * 4)))
  if (!hoodie || !byKey(slug)) return null
  return <section id="buzo-piedra" className="featured-look" ref={ref} aria-labelledby="featured-title">
    <div className="look-stage">
      <div className="look-story"><p>Buzos / Corte oversize</p>
        <h2 id="featured-title">Buzo <br/><em>piedra.</em></h2>
        <p key={reduced ? "static" : view} className="look-angle">{reduced ? "Arrastra para explorar el corte." : ["El corte, de frente.", "El pliegue de la manga.", "La caída de la capucha.", "El volumen, de lado.", "Vuelve al frente."][view]}</p>
        <Link href={publicPath(slug)}>Ver en el catálogo ↗</Link>
      </div>
      <div className="look-photo"><Product360 {...hoodie} progress={scrollYProgress}/></div>
    </div>
  </section>
}
