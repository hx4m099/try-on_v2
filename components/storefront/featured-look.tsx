"use client"

import { useRef, useState } from "react"
import Link from "next/link"
import { useMotionValueEvent, useScroll } from "framer-motion"
import media from "@/lib/product-media.json"
import { Product360 } from "./product-360"
import { useReducedMotion } from "./use-reduced-motion"

export function FeaturedLook() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({target: ref, offset: ["start start", "end end"]})
  const reduced = useReducedMotion()
  const [view, setView] = useState(0)
  useMotionValueEvent(scrollYProgress, "change", value => setView(Math.round(value * 4)))
  return <section id="camiseta-marfil" className="featured-look" ref={ref} aria-labelledby="featured-title">
    <div className="look-stage">
      <div className="look-story"><p>Camisetas / Manga corta</p>
        <h2 id="featured-title">Camiseta <br/><em>marfil.</em></h2>
        <p key={reduced ? "static" : view} className="look-angle">{reduced ? "Arrastra para explorar el corte." : ["El corte, de frente.", "La forma de la manga.", "La caída por detrás.", "El volumen, de lado.", "Vuelve al frente."][view]}</p>
        <Link href="/productos">Explorar el catálogo ↗</Link>
      </div>
      <div className="look-photo"><Product360 {...media.ivoryTee} progress={scrollYProgress}/></div>
    </div>
  </section>
}
