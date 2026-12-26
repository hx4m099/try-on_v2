"use client"

import { useReducedMotion } from "@/components/storefront/use-reduced-motion"

import { useEffect } from "react"
import { MotionConfig, motion, useScroll } from "framer-motion"
import { isWorkspace, RouteCommit } from "./transition-link"
import { PointerEffects } from "./pointer-effects"
import type Lenis from "lenis"
import { usePathname } from "next/navigation"
import "lenis/dist/lenis.css"

export function SiteMotion({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const reduced = useReducedMotion()
  const { scrollYProgress } = useScroll()
  useEffect(() => {
    if (pathname === "/" || isWorkspace(pathname) || reduced || !matchMedia("(hover: hover) and (pointer: fine)").matches) return
    let disposed = false
    let scroll: Lenis | undefined
    void import("lenis").then(({ default: SmoothScroll }) => {
      if (disposed) return
      scroll = new SmoothScroll({
      autoRaf: true, duration: 0.68, allowNestedScroll: true,
      prevent: node => Boolean(node.closest('[role="dialog"], [role="listbox"], [data-lenis-prevent]')) || document.body.hasAttribute("data-scroll-locked"),
    })
    }).catch(() => {})
    return () => { disposed = true; scroll?.destroy() }
  }, [reduced, pathname])
  return <MotionConfig reducedMotion="user">
    <motion.div className="reading-progress" style={{ scaleX: scrollYProgress }} aria-hidden />
    <RouteCommit/><PointerEffects/>
    {children}
  </MotionConfig>
}
