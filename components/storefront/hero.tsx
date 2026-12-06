"use client"

import { useReducedMotion } from "@/components/storefront/use-reduced-motion"

import { useRef } from "react"
import { ArrowDown, ArrowRight, ScanLine } from "lucide-react"
import { motion, useScroll, useTransform } from "framer-motion"
import Link from "next/link"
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
      <h1 id="fitting-title"><motion.span variants={reveal}>Pruébatelo.</motion.span> <motion.span variants={reveal}>En directo.</motion.span></h1>
      <motion.p variants={reveal} className="fitting-intro">Descubre la colección y prueba las prendas compatibles con la cámara de tu dispositivo.</motion.p>
      <motion.div variants={reveal} className="fitting-actions">
        <Link href="/productos?camara=1" className="fitting-primary">Elegir prenda <ArrowRight size={17}/></Link>
        <Link href="/productos">Ver catálogo</Link>
      </motion.div>
    </motion.div>
    <motion.div className="hero-art" style={{ y: reduced ? 0 : y }}>
      <Product360 {...media.hero} mobile={media.hero.image === "/editorial/chaqueta.webp" ? "/editorial/chaqueta-mobile.webp" : undefined}/>
    </motion.div>
    <a className="hero-down" href="#coleccion" aria-label="Ir a la colección"><ArrowDown size={18}/></a>
  </section>
}
