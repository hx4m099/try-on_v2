"use client"

import { useRef, useState } from "react"
import { ArrowUpRight } from "lucide-react"
import { motion, useScroll, useTransform } from "framer-motion"
import { TransitionLink as Link } from "./transition-link"
import { Product360 } from "./product-360"
import { useReducedMotion } from "./use-reduced-motion"
import { StudioEntry } from "./studio-entry"
import { turntable } from "@/lib/assortment"

const jacket = turntable("blazer-cruzado")

export function Hero() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] })
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "-4%"])
  const [angle,setAngle] = useState(0)
  const side = Math.round(angle/90)
  const reduced = useReducedMotion()
  return <section id="probador" ref={ref} className="gallery-entrance" aria-labelledby="gallery-title">
    {jacket && <StudioEntry frames={jacket.frames}/>}
    <div className="gallery-room">
      <div className="gallery-heading">
        <div className="folio">TryOn &nbsp; / &nbsp; Edición 01</div>
        <h1 id="gallery-title"><span>El arte</span> <br/><em>de vestir</em></h1>
        <p className="hero-note" key={reduced ? 0 : side}>{["Blazer negro cruzado. Lana mate y botones cobre.","La línea del hombro y la caída de la manga.","La espalda del blazer, de hombro a bajos.","El perfil del corte cruzado.","Blazer negro cruzado. Vista frontal."][side]}</p>
        <div className="gallery-actions">
          <Link href="/productos" className="gallery-primary">Ver catálogo <ArrowUpRight size={17}/></Link>
          <Link href="/productos?camara=1">Probar con cámara <ArrowUpRight size={16}/></Link>
        </div>
      </div>
      <motion.div className="gallery-piece" style={{ y: reduced ? 0 : y }}>
        {jacket && <Product360 {...jacket} priority onAngle={setAngle} progress={scrollYProgress}/>}
      </motion.div>
      <div className="plate">
        <Link href="/productos/blazer-cruzado">01 &nbsp; / &nbsp; Blazer negro cruzado <ArrowUpRight size={15}/></Link>
        <span aria-hidden="true">Arrastra para girar &nbsp; — &nbsp; {String(angle).padStart(3,"0")}°</span>
      </div>

    </div>
  </section>
}
