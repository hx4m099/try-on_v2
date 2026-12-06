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
      const element = (event.target as Element).closest<HTMLElement>(".collection-image,.fitting-actions a")
      if (active !== element) reset()
      if (!element) return
      active = element
      const rect = element.getBoundingClientRect()
      element.style.setProperty("--mx", String((event.clientX - rect.left) / rect.width - 0.5))
      element.style.setProperty("--my", String((event.clientY - rect.top) / rect.height - 0.5))
    }
    document.addEventListener("pointermove", move, { passive:true })
    window.addEventListener("blur", reset)
    return () => { reset(); document.removeEventListener("pointermove", move); window.removeEventListener("blur", reset) }
  }, [reduced])
  return null
}
