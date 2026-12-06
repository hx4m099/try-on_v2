"use client"

import { useEffect, useRef, useState } from "react"
import { useInView, type MotionValue } from "framer-motion"
import { useReducedMotion } from "./use-reduced-motion"

type Props = { image: string; alt: string; frames: string[]; priority?: boolean; progress?: MotionValue<number> }

const frameSizes = "(max-width: 700px) 94vw, 48vw"
function compactFrame(src: string) {
  return src.replace(/\/([^/]+)$/, "/compact/$1")
}

function frameSources(src: string) {
  return compactFrame(src) + " 640w, " + src + (src.startsWith("/editorial/salvia/") ? " 3200w" : " 1600w")
}

export function Product360({ image, alt, frames, priority = false, progress }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const offset = useRef(0)
  const drag = useRef<{ x: number; index: number } | null>(null)
  const [index, setIndex] = useState(0)
  const [focused, setFocused] = useState(false)
  const [held, setHeld] = useState(false)
  const [explored, setExplored] = useState(false)
  const [failed, setFailed] = useState(false)
  const visible = useInView(ref)
  const reduced = useReducedMotion()
  const count = frames.length
  const interactive = !failed && count > 1
  const wrap = (value: number) => (value % count + count) % count

  useEffect(() => {
    if (!visible || reduced || !interactive || focused || held) return
    if (progress) return progress.on("change", value => setIndex((Math.round(value * (count - 1)) + offset.current + count) % count))
    // Touch devices start with the poster and fetch additional angles when explored.
    if (!explored && window.matchMedia("(hover: none)").matches) return
    let cancelled = false
    const timer = window.setTimeout(async () => {
      if (document.hidden) return
      const next = (index + 1) % count
      const img = new Image()
      img.sizes = frameSizes
      img.srcset = window.matchMedia("(max-width: 700px)").matches ? compactFrame(frames[next]) : frameSources(frames[next])
      img.src = frames[next]
      try {
        await img.decode()
        if (!cancelled) setIndex(next)
      } catch { if (!cancelled) setFailed(true) }
    }, index === 0 && priority ? 1400 : 190)
    const resume = () => { if (!document.hidden && !cancelled) setIndex(current => (current + 1) % count) }
    document.addEventListener("visibilitychange", resume)
    return () => { cancelled = true; clearTimeout(timer); document.removeEventListener("visibilitychange", resume) }
  }, [visible, reduced, interactive, focused, held, progress, index, count, frames, priority, explored])

  return <div ref={ref} className="hero-photo" data-interactive={interactive}
    role={interactive ? "slider" : undefined} tabIndex={interactive ? 0 : undefined}
    aria-label={interactive ? alt + ". Arrastra o usa las flechas para girar." : undefined}
    aria-valuemin={interactive ? 0 : undefined} aria-valuemax={interactive ? 360 - 360 / count : undefined}
    aria-valuenow={interactive ? index * 360 / count : undefined}
    onFocus={e => setFocused(e.currentTarget.matches(":focus-visible"))} onBlur={() => setFocused(false)}
    onKeyDown={e => {
      if (!interactive || !["ArrowLeft","ArrowRight","Home"].includes(e.key)) return
      e.preventDefault()
      setIndex(e.key === "Home" ? 0 : wrap(index + (e.key === "ArrowRight" ? 1 : -1)))
    }}
    onPointerDown={e => {
      if (!interactive) return
      setExplored(true)
      drag.current = { x: e.clientX, index }
      setHeld(true)
      e.currentTarget.setPointerCapture(e.pointerId)
    }}
    onPointerMove={e => {
      if (drag.current) setIndex(wrap(drag.current.index + Math.round((drag.current.x - e.clientX) / 10)))
      else if (!reduced && e.pointerType === "mouse") {
        const box = e.currentTarget.getBoundingClientRect()
        e.currentTarget.style.setProperty("--tilt", ((e.clientX - box.left) / box.width * 4 - 2) + "deg")
      }
    }}
    onLostPointerCapture={() => {
      if (progress) offset.current = index - Math.round(progress.get() * (count - 1))
      drag.current = null
      setHeld(false)
    }}>
    <picture><source media="(max-width: 700px)" srcSet={compactFrame(interactive ? frames[index] : image)}/>
      <img src={interactive ? frames[index] : image} alt={alt} width={1600} height={1920} sizes={frameSizes} srcSet={frameSources(interactive ? frames[index] : image)}
      loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"}
      draggable={false} onError={() => setFailed(true)} /></picture>
  </div>
}
