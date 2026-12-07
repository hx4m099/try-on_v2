"use client"

import { useRef, useState } from "react"
import Link from "next/link"
import { motion, useMotionValueEvent, useScroll, useTransform } from "framer-motion"
import { byKey, publicPath, turntable } from "@/lib/assortment"

const slug = "buzo-oversize-piedra"
const hoodie = turntable(slug)
import { Product360 } from "./product-360"
import { useReducedMotion } from "./use-reduced-motion"

export function FeaturedLook() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({target: ref, offset: ["start start", "end end"]})
  const {scrollYProgress:arrival}=useScroll({target:ref,offset:["start end","start start"]})
  const roomOpacity=useTransform(arrival,[.12,.85],[0,1])
  const reduced = useReducedMotion()
  const [view, setView] = useState(0)
  useMotionValueEvent(scrollYProgress, "change", value => setView(Math.round(value * 4)))
  if (!hoodie || !byKey(slug)) return null
  return <section id="buzo-piedra" className="featured-look" ref={ref} aria-labelledby="featured-title">
    <div className="look-stage"><motion.div className="look-backdrop" aria-hidden style={{opacity:reduced?1:roomOpacity}}/>
      <div className="look-story"><p>Buzos / Corte oversize</p>
        <h2 id="featured-title">Buzo <br/><em>piedra.</em></h2>
        <p key={reduced ? "static" : view} className="look-angle">{reduced ? "Arrastra para explorar el corte." : ["Algodón gris piedra y capucha recogida.", "La manga cae desde el hombro.", "La capucha descansa sobre la espalda.", "El volumen, de lado.", "Vista frontal del buzo."][view]}</p>
        <Link href={publicPath(slug)}>Ver en el catálogo ↗</Link>
      </div>
      <div className="look-photo"><Product360 {...hoodie} progress={scrollYProgress}/></div>
    </div>
  </section>
}
