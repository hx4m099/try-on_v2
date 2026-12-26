"use client"

import { useReducedMotion } from "@/components/storefront/use-reduced-motion"
import { useEffect, useRef } from "react"
import { animate, useInView } from "framer-motion"

const formatter = new Intl.NumberFormat("es-CO")
export function StatValue({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const from = useRef(0)
  const visible = useInView(ref, { once: true })
  const reduced = useReducedMotion()
  useEffect(() => {
    const node = ref.current
    if (!node || !visible) return
    if (reduced) {
      node.textContent = formatter.format(value)
      from.current = value
      return
    }
    const animation = animate(from.current, value, {
      duration: 0.55,
      ease: "easeOut",
      onUpdate: (n) => {
        from.current = n
        node.textContent = formatter.format(Math.round(n))
      },
    })
    return () => animation.stop()
  }, [visible, reduced, value])
  return (
    <>
      <span className="sr-only">{formatter.format(value)}</span>
      <span aria-hidden ref={ref}>
        {formatter.format(value)}
      </span>
    </>
  )
}
