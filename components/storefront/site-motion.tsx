"use client"

import { useReducedMotion } from "@/components/storefront/use-reduced-motion"

import { useEffect } from "react"
import { MotionConfig, motion, useScroll } from "framer-motion"
import { RouteCommit } from "./transition-link"
import { PointerEffects } from "./pointer-effects"
import Lenis from "lenis"
import { usePathname } from "next/navigation"
import "lenis/dist/lenis.css"

export function SiteMotion({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const reduced = useReducedMotion()
  const { scrollYProgress } = useScroll()
  useEffect(() => {
    if (pathname === "/" || reduced || !matchMedia("(hover: hover) and (pointer: fine)").matches) return
    const lenis = new Lenis({
      autoRaf: true, duration: 0.68, allowNestedScroll: true,
      prevent: node => Boolean(node.closest('[role="dialog"], [role="listbox"], [data-lenis-prevent]')) || document.body.hasAttribute("data-scroll-locked"),
    })
    return () => lenis.destroy()
  }, [reduced, pathname])
  return <MotionConfig reducedMotion="user">
    <motion.div className="reading-progress" style={{ scaleX: scrollYProgress }} aria-hidden />
    <RouteCommit/><PointerEffects/>
    {children}
  </MotionConfig>
}
