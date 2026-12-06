"use client"

import { useReducedMotion } from "@/components/storefront/use-reduced-motion"

import { useEffect, useRef, useState } from "react"
import { Pause, Play, RotateCcw, RotateCw } from "lucide-react"
import { useInView } from "framer-motion"

type Props = { image: string; alt: string; frames: string[]; mobile?: string }
export function Product360({ image, mobile, alt, frames }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const pointer = useRef<{ x: number; frame: number } | null>(null)
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [broken, setBroken] = useState(false)
  const [missing, setMissing] = useState(false)
  const visible = useInView(ref)
  const reduced = useReducedMotion()
  const interactive = !broken && frames.length >= 2
  const rotating = interactive && visible && playing && !reduced
  const step = (n: number) => setIndex((n % frames.length + frames.length) % frames.length)
  useEffect(() => {
    if (!rotating) return
    let cancelled = false
    const next = (index + 1) % frames.length
    const img = new Image()
    img.src = frames[next]
    const id = window.setTimeout(() => {
      img.decode().then(() => { if (!cancelled && !document.hidden) setIndex(next) })
        .catch(() => { if (!cancelled) setBroken(true) })
    }, 145)
    const resume = () => { if (!document.hidden && !cancelled) setIndex(next) }
    document.addEventListener("visibilitychange", resume)
    return () => { cancelled = true; clearTimeout(id); document.removeEventListener("visibilitychange", resume) }
  }, [rotating, frames, index])
  return <div ref={ref} className="hero-photo" data-interactive={interactive} data-paused={!playing || !visible}
    onPointerDown={e => {
      if (!interactive) return
      pointer.current = { x: e.clientX, frame: index }
      setPlaying(false)
      e.currentTarget.setPointerCapture(e.pointerId)
    }}
    onPointerMove={e => {
      if (pointer.current && interactive) step(pointer.current.frame + Math.round((pointer.current.x - e.clientX) / 10))
      else if (!reduced && e.pointerType === "mouse") {
        const bounds = e.currentTarget.getBoundingClientRect()
        e.currentTarget.style.setProperty("--tilt", ((e.clientX - bounds.left) / bounds.width * 4 - 2) + "deg")
      }
    }} onPointerUp={() => { pointer.current = null }} onPointerCancel={() => { pointer.current = null }}>
    {missing ? <div className="photo-pending">Imagen editorial no disponible</div> : <picture>
      {!interactive && mobile && <source media="(max-width: 680px)" srcSet={mobile} />}
      {/* A picture keeps the mobile crop and frame sequence independent of the Next image loader. */}
      <img src={interactive ? frames[index] : image} width={1920} height={2400} alt={alt}
        fetchPriority="high" draggable={false} onError={() => interactive ? setBroken(true) : setMissing(true)} />
    </picture>}
    {!missing && <div className="spin-controls" onPointerDown={e => e.stopPropagation()}>
      {interactive && <button aria-label="Ángulo anterior" onClick={() => { setPlaying(false); step(index - 1) }}><RotateCcw size={16} /></button>}
      {!reduced && <button onClick={() => setPlaying(v => !v)} aria-label={playing ? "Pausar movimiento" : "Reanudar movimiento"}>{playing ? <Pause size={15} /> : <Play size={15} />}</button>}
      {interactive && <button aria-label="Ángulo siguiente" onClick={() => { setPlaying(false); step(index + 1) }}><RotateCw size={16} /></button>}
    </div>}
  </div>
}
