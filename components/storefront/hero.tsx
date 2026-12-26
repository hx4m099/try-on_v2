"use client"

import { useRef, useState } from "react"
import Image from "next/image"
import { ArrowUpRight, ArrowDown, Plus, ScanLine } from "lucide-react"
import { motion, useScroll, useTransform } from "framer-motion"
import { TransitionLink as Link } from "./transition-link"
import { Product360 } from "./product-360"
import { useReducedMotion } from "./use-reduced-motion"
import { byKey, publicPath, turntable } from "@/lib/assortment"
import { wearableUrl } from "@/lib/wearable"
import { formatCurrency } from "@/components/virtual-try-on/types"
import { LiveFitting } from "@/components/virtual-try-on/live-fitting"
import { Dialog, DialogContent, DialogTrigger, DialogTitle, DialogDescription } from "@/components/ui/dialog"

const selection = ["blazer-cruzado", "buzo-oversize-piedra", "aviador", "beisbol"].flatMap((slug) => {
  const item = byKey(slug)
  const camera = wearableUrl(null, item?.sku)
  if (!item || !camera) return []
  const spin = turntable(slug)
  return [{ item, camera, spin }]
})

function Orbit({ angle }: { angle: number }) {
  const t = (angle * Math.PI) / 180
  return (
    <svg className="studio-orbit" viewBox="0 0 600 86" aria-hidden>
      <ellipse
        cx="300"
        cy="43"
        rx="286"
        ry="35"
        fill="none"
        stroke="currentColor"
        strokeOpacity=".38"
        strokeWidth=".8"
      />
      <path d="M19 37l-6 6 7 5m560 0 7-5-6-6" stroke="currentColor" fill="none" strokeWidth="1.4" />
      <g transform={`translate(${300 + 286 * Math.sin(t)} ${43 + 35 * Math.cos(t)})`}>
        <circle r="8" fill="var(--copper)" opacity=".23" />
        <circle r="4" stroke="var(--bone)" fill="#ab5d2d" />
      </g>
    </svg>
  )
}

export function Hero() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] })
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "-6%"])
  const [index, setIndex] = useState(0)
  const [angle, setAngle] = useState(20)
  const reduced = useReducedMotion()
  if (!selection.length) return <Link href="/productos">Ver catálogo</Link>
  const { item, camera, spin } = selection[index]
  const front = angle <= 30 || angle >= 330
  return (
    <section id="probador" ref={ref} className="studio" aria-labelledby="studio-title">
      <div className="studio-pane">
        <motion.div className="studio-silk" style={{ y: reduced ? 0 : y }} aria-hidden />
        <div className="studio-layout">
          <div className="studio-intro">
            <p className="studio-eyebrow">
              <ScanLine size={20} strokeWidth={1.6} /> Probador virtual
            </p>
            <h1 id="studio-title">
              <span>Tu estilo,</span> <em>en vivo.</em>
            </h1>
            <p className="studio-copy">Explora cada ángulo y pruébate prendas y accesorios con tu cámara.</p>
            <div className="studio-actions">
              <LiveFitting key={item.id} src={camera} name={item.name} label="Probar con cámara" />
              <Link href="/productos">
                Ver catálogo <ArrowUpRight size={18} />
              </Link>
            </div>
          </div>
          <div className="studio-picker" role="group" aria-label="Elige una pieza">
            {selection.map(({ item: p }, i) => (
              <button
                key={p.id}
                aria-label={p.name}
                title={p.name}
                type="button"
                aria-pressed={index === i}
                onClick={() => {
                  if (index !== i) {
                    setIndex(i)
                    setAngle(20)
                  }
                }}
              >
                <Image src={p.thumbnails?.[0] ?? p.images[0]} alt="" width={112} height={112} />
                {index === i && (
                  <motion.span
                    layoutId="pick"
                    transition={{ duration: reduced ? 0 : 0.34, ease: [0.25, 0.85, 0.2, 1] }}
                  />
                )}
              </button>
            ))}
          </div>
          <div className="studio-display">
            <div className="studio-object">
              <Orbit angle={angle} />
              <div className="studio-float" key={item.id}>
                <Product360
                  image={item.images[0]}
                  alt={item.name}
                  frames={spin?.frames}
                  model={item.faceModel}
                  priority
                  onAngle={setAngle}
                  progress={scrollYProgress}
                  initialAngle={20}
                />
                {front && (
                  <Dialog>
                    <DialogTrigger
                      className="fabric-pin"
                      data-piece={item.slug}
                      aria-label={"Ver detalle de " + item.name}
                    >
                      <Plus size={17} aria-hidden />
                    </DialogTrigger>
                    <DialogContent className="fabric-dialog">
                      <div className="fabric-macro" data-piece={item.slug}>
                        <Image src={item.images[0]} alt={"Detalle de " + item.name} fill sizes="1000px" />
                      </div>
                      <div>
                        <DialogTitle>{item.name}</DialogTitle>
                        <DialogDescription>{item.description}</DialogDescription>
                        <p>
                          {item.material} · {item.tone}
                        </p>
                        <Link href={publicPath(item.id)}>
                          Ver ficha <ArrowUpRight size={16} />
                        </Link>
                      </div>
                    </DialogContent>
                  </Dialog>
                )}
              </div>
            </div>
            <div className="studio-legend" aria-live="polite">
              <Link key={item.id} href={publicPath(item.id)}>
                {item.name} <ArrowUpRight size={17} />
              </Link>
              <span>{formatCurrency(item.price)} COP</span>
            </div>
          </div>
          <div className="studio-foot">
            <a href="#perchero">
              <ArrowDown size={16} /> Explorar colección
            </a>
            <span>
              <svg
                width="28"
                height="18"
                viewBox="0 0 28 18"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.3"
                aria-hidden
              >
                <path d="M11 13C-4 12-1 4 14 4s17 8 2 9m3-3-3 3 3 3" />
              </svg>
              Arrastra para girar <b>{String(angle).padStart(3, "0")}°</b>
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}
