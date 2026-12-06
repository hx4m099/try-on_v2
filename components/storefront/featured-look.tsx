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
  return <section className="featured-look" ref={ref} aria-labelledby="featured-title">
    <div className="look-stage">
      <div className="look-story"><p>Vestidos / Vista 360°</p>
        <h2 id="featured-title">Vestido midi <br/><em>granate.</em></h2>
        <p key={reduced ? "static" : view} className="look-angle">{reduced ? "Arrastra para explorar el corte." : ["El corte, de frente.", "El perfil de la falda.", "La caída por detrás.", "El volumen, de lado.", "Vuelve al frente."][view]}</p>
        <Link href="/productos/estudio/vestido-vino">Ver ficha del vestido ↗</Link>
      </div>
      <div className="look-photo"><Product360 {...media.featured} progress={scrollYProgress}/></div>
    </div>
  </section>
}
