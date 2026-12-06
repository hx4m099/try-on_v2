"use client"

import { useReducedMotion } from "@/components/storefront/use-reduced-motion"

import { useRef, useState } from "react"
import { motion, useScroll, useTransform } from "framer-motion"
import { ArrowUpRight, ScanFace } from "lucide-react"
import Image from "next/image"
import { TransitionLink as Link } from "@/components/storefront/transition-link"
import { sequence, reveal } from "./variants"

const steps = [
  ["Elige la prenda", "Busca la etiqueta «Con cámara» en el catálogo y abre su ficha."],
  ["Activa tu cámara", "Permite el acceso y encuadra los hombros y la cintura."],
  ["Mira cómo te queda", "Muévete despacio para ver el ajuste aproximado. El vídeo se procesa en tu dispositivo."],
]
export function CameraGuide() {
  const reduced = useReducedMotion()
  const ref = useRef<HTMLElement>(null)
  const [step, setStep] = useState(0)
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 78%", "end 82%"] })
  const progress = useTransform(scrollYProgress, [0,1], [0,1])
  return <section id="guia-camara" ref={ref} className="camera-guide" aria-labelledby="guide-title">
    <figure data-step={step}><Image src="/editorial/polo/compact/04.webp" alt="Vista de ejemplo del polo de rayas dentro del encuadre de cámara" fill sizes="(max-width:680px) 100vw, 45vw"/>
      <div className="guide-frame" aria-hidden/><figcaption><ScanFace size={16}/> {["Vista de ejemplo", "Encuadra los hombros", "Deja visible la cintura"][step]}</figcaption>
    </figure>
    <div><h2 id="guide-title">Tu cámara,<br/>tu probador.</h2>
      <div className="guide-timeline"><motion.ol initial={reduced ? false : "resting"} whileInView="visible" viewport={{ once: true, amount: 0.2 }} variants={sequence}>
        {steps.map(([name, desc], i) => <motion.li key={name} variants={reveal}><button className="guide-step" aria-label={name} aria-pressed={step === i} onClick={() => setStep(i)}>{i + 1}</button><div><h3>{name}</h3><p>{desc}</p></div></motion.li>)}
      </motion.ol><motion.div aria-hidden className="guide-progress" style={{scaleX:reduced ? 1 : progress}}/></div>
      <Link href="/productos?camara=1">Ver prendas con cámara <ArrowUpRight size={16}/></Link>
    </div>
  </section>
}
