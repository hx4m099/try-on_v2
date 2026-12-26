"use client"
import { useEffect } from "react"
import { useReducedMotion } from "./use-reduced-motion"

export function PointerEffects() {
  const reduced = useReducedMotion()
  useEffect(() => {
    if (reduced || !matchMedia("(pointer:fine) and (hover:hover)").matches) return
    let active: HTMLElement | null = null
    function reset() {
      active?.style.removeProperty("--mx")
      active?.style.removeProperty("--my")
      active = null
    }
    function move(event: PointerEvent) {
      const element = (event.target as Element).closest<HTMLElement>(".collection-image,.gallery-actions a,.gallery-piece,.studio-object")
      if (active !== element) reset()
      if (!element) return
      active = element
      const rect = element.getBoundingClientRect()
      element.style.setProperty("--mx", String((event.clientX - rect.left) / rect.width - 0.5))
      element.style.setProperty("--my", String((event.clientY - rect.top) / rect.height - 0.5))
    }
    const leave = (e:PointerEvent) => { if(active && !active.contains(e.relatedTarget as Node | null)) reset() }
    document.addEventListener("pointerout", leave)
    document.addEventListener("pointermove", move, { passive:true })
    window.addEventListener("blur", reset)
    return () => { reset(); document.removeEventListener("pointerout",leave); document.removeEventListener("pointermove", move); window.removeEventListener("blur", reset) }
  }, [reduced])
  return null
}
