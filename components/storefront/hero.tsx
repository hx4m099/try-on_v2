"use client"

import { useReducedMotion } from "@/components/storefront/use-reduced-motion"

import { useRef } from "react"
import { ArrowDown, ArrowRight, ScanLine } from "lucide-react"
import { motion, useScroll, useTransform } from "framer-motion"
import { TransitionLink as Link } from "@/components/storefront/transition-link"
import media from "@/lib/product-media.json"
import { Product360 } from "./product-360"
import { reveal, sequence } from "./variants"

export function Hero() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] })
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "7%"])
  const reduced = useReducedMotion()
  return <section ref={ref} id="probador" className="fitting-hero" aria-labelledby="fitting-title">
    <motion.div className="fitting-copy" variants={sequence} initial={reduced ? false : "resting"} animate="visible">
      <motion.p variants={reveal} className="fitting-label"><ScanLine size={17} /> Probador virtual</motion.p>
      <h1 id="fitting-title"><motion.span variants={reveal}>Pruébatelo.</motion.span> <span className="hero-line"><motion.i variants={reveal}>En</motion.i> <motion.i variants={reveal}>directo.</motion.i></span></h1>
      <motion.p variants={reveal} className="fitting-intro">Moda que puedes explorar. Prendas que puedes probar con tu cámara.</motion.p>
      <motion.div variants={reveal} className="fitting-actions">
        <Link href="/productos?camara=1" className="fitting-primary">Elegir prenda <ArrowRight size={17}/></Link>
        <Link href="/productos">Ver catálogo</Link>
      </motion.div>
    </motion.div>
    <motion.div className="hero-art" style={{ y: reduced ? 0 : y }}>
      <div className="garment-caption">Polo de rayas <span>Vista 360°</span></div>
      <Product360 {...media.hero} priority/>
      <Link className="look-link" href="/productos/polo-rayas">Ver prenda ↗</Link>
    </motion.div>
    <a className="hero-down" href="#coleccion" aria-label="Ir a la colección"><ArrowDown size={18}/></a>
  </section>
}
