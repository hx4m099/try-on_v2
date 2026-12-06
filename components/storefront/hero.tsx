"use client"

import { useRef } from "react"
import { ArrowDownRight, ArrowUpRight } from "lucide-react"
import { motion, useScroll, useTransform } from "framer-motion"
import { TransitionLink as Link } from "./transition-link"
import { Product360 } from "./product-360"
import { useReducedMotion } from "./use-reduced-motion"
import { turntable } from "@/lib/assortment"

const jacket = turntable("blazer-cruzado")

export function Hero() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] })
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "-4%"])
  const reduced = useReducedMotion()
  return <section id="probador" ref={ref} className="gallery-entrance" aria-labelledby="gallery-title">
    <div className="gallery-room">
      <div className="gallery-floor" aria-hidden="true"/>
      <div className="gallery-heading">
        <h1 id="gallery-title">Estudio<br/><em>TryOn.</em></h1>
        <p>Explora suéteres, chaquetas y buzos. Descubre el probador virtual con tu cámara.</p>
        <div className="gallery-actions">
          <Link href="/productos" className="gallery-primary">Ver catálogo <ArrowUpRight size={17}/></Link>
          <Link href="/productos?camara=1">Probar con cámara <ArrowUpRight size={16}/></Link>
        </div>
      </div>
      <motion.div className="gallery-piece" style={{ y: reduced ? 0 : y }}>
        {jacket && <Product360 {...jacket} priority progress={scrollYProgress}/>}
      </motion.div>
      <nav aria-label="Secciones del estudio" className="gallery-dock">
        <a href="#coleccion">Colección <ArrowDownRight size={14}/></a>
        <a href="#perchero">Perchero</a><a href="#guia-camara">Probador</a>
      </nav>
    </div>
  </section>
}
