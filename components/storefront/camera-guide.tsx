"use client"

import { useReducedMotion } from "@/components/storefront/use-reduced-motion"

import { motion } from "framer-motion"
import { ArrowUpRight, ScanFace } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { sequence, reveal } from "./variants"

const steps = [
  ["Elige la prenda", "Busca la etiqueta «Con cámara» en el catálogo y abre su ficha."],
  ["Activa tu cámara", "Permite el acceso y encuadra los hombros y la cintura."],
  ["Mira cómo te queda", "Muévete despacio para ver el ajuste aproximado. El vídeo se procesa en tu dispositivo."],
]
export function CameraGuide() {
  const reduced = useReducedMotion()
  return <section className="camera-guide" aria-labelledby="guide-title">
    <figure><Image src="/editorial/estudio.webp" alt="Persona con una sudadera gris, encuadrada de frente" fill sizes="(max-width:680px) 100vw, 45vw"/>
      <div className="guide-frame" aria-hidden/><figcaption><ScanFace size={16}/> Ejemplo de encuadre</figcaption>
    </figure>
    <div><h2 id="guide-title">Tu cámara,<br/>tu probador.</h2>
      <motion.ol initial={reduced ? false : "resting"} whileInView="visible" viewport={{ once: true, amount: 0.2 }} variants={sequence}>
        {steps.map(([name, desc], i) => <motion.li key={name} variants={reveal}><span>{i + 1}</span><div><h3>{name}</h3><p>{desc}</p></div></motion.li>)}
      </motion.ol>
      <Link href="/productos?camara=1">Ver prendas con cámara <ArrowUpRight size={16}/></Link>
    </div>
  </section>
}
