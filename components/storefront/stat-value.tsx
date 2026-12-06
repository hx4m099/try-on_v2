"use client"

import { useReducedMotion } from "@/components/storefront/use-reduced-motion"
import { useEffect, useRef } from "react"
import { animate, useInView } from "framer-motion"

const formatter = new Intl.NumberFormat("es-CO")
export function StatValue({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const visible = useInView(ref, { once: true })
  const reduced = useReducedMotion()
  useEffect(() => {
    const node = ref.current
    if (!node || !visible || reduced) return
    const animation = animate(0, value, {
      duration: 0.55, ease: "easeOut",
      onUpdate: n => { node.textContent = formatter.format(Math.round(n)) },
    })
    return () => animation.stop()
  }, [visible, reduced, value])
  return <><span className="sr-only">{formatter.format(value)}</span><span aria-hidden ref={ref}>{formatter.format(value)}</span></>
}
