"use client"

import { useReducedMotion } from "./use-reduced-motion"
import { useRef, useState } from "react"
import { motion, useMotionValueEvent, useScroll } from "framer-motion"
import { ArrowUpRight } from "lucide-react"
import { TransitionLink as Link } from "./transition-link"
import { sequence, reveal } from "./variants"

import Image from "next/image"
import { byKey } from "@/lib/assortment"

const pieces = ["aviador","blazer-cruzado","beisbol"].map(key=>byKey(key)!)
const steps=[
  ["Elige la prenda","En el catálogo puedes filtrar las prendas que admiten cámara."],
  ["Activa tu cámara","Permite el acceso y coloca el dispositivo frente a ti."],
  ["Mira cómo te queda","Encuadra el rostro o el torso. El ajuste es aproximado y el vídeo se procesa en tu dispositivo."],
]
export function CameraGuide(){
  const reduced=useReducedMotion()
  const ref=useRef<HTMLElement>(null)
  const [step,setStep]=useState(0)
  const {scrollYProgress}=useScroll({target:ref,offset:["start 75%","end 65%"]})
  useMotionValueEvent(scrollYProgress,"change",value=>{if(!reduced)setStep(Math.min(2,Math.floor(value*3)))})
  return <section id="guia-camara" ref={ref} className="camera-guide" aria-labelledby="guide-title">
    <figure data-step={step}><div className="absolute inset-0"><Image className="guide-example" key={step} src={pieces[step].images[0]} alt={pieces[step].name} fill sizes="(max-width:700px) 90vw, 40vw"/></div>
      <div className="guide-frame" aria-hidden/><span className="scan-line" aria-hidden/>
      <figcaption>{pieces[step].name}</figcaption>
    </figure>
    <div><h2 id="guide-title">Tu cámara,<br/>tu probador.</h2>
      <div className="guide-timeline"><svg className="steps-thread" viewBox="0 0 4 100" preserveAspectRatio="none" aria-hidden><motion.path d="M2 0V100" stroke="var(--copper)" style={{pathLength:reduced?1:scrollYProgress}}/></svg>
        <motion.ol initial={reduced?false:"resting"} whileInView="visible" viewport={{once:true}} variants={sequence}>
          {steps.map(([name,desc],i)=><motion.li key={name} variants={reveal}><button className="guide-step" aria-label={name} aria-pressed={step===i} onClick={()=>setStep(i)}>{i+1}</button><div><h3>{name}</h3><p>{desc}</p></div></motion.li>)}
        </motion.ol></div>
      <Link className="camera-cta" href="/productos?camara=1">Ver prendas con cámara <ArrowUpRight size={16}/></Link>
    </div>
  </section>
}
