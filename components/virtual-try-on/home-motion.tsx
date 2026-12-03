"use client"

import { useEffect, useRef } from "react"

export function HomeMotion() {
  const marker = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const home = marker.current?.closest<HTMLElement>(".atelier-home")
    if (!home) return
    const preference = matchMedia("(prefers-reduced-motion: reduce)")
    let observer: IntersectionObserver | undefined
    let frame = 0
    const update = () => {
      frame = 0
      const hero = home.querySelector<HTMLElement>(".atelier-layout")
      if (!hero || preference.matches) return
      const progress = Math.min(1, Math.max(0, -hero.getBoundingClientRect().top / hero.offsetHeight))
      hero.style.setProperty("--journey", String(progress))
    }
    const scroll = () => { if (!frame) frame = requestAnimationFrame(update) }
    const configure = () => {
      observer?.disconnect()
      home.classList.remove("motion-ready")
      home.querySelectorAll(".is-revealed").forEach(node => node.classList.remove("is-revealed"))
      if (preference.matches || !("IntersectionObserver" in window)) return
      observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed")
            observer?.unobserve(entry.target)
          }
        })
      }, { threshold: 0.01 })
      home.querySelectorAll(".home-selection,.home-method,.home-detail").forEach(node => observer?.observe(node))
      home.classList.add("motion-ready")
      update()
    }
    configure()
    preference.addEventListener("change", configure)
    window.addEventListener("scroll", scroll, { passive: true })
    return () => {
      observer?.disconnect()
      cancelAnimationFrame(frame)
      preference.removeEventListener("change", configure)
      window.removeEventListener("scroll", scroll)
      home.classList.remove("motion-ready")
    }
  }, [])

  return <span ref={marker} hidden />
}
