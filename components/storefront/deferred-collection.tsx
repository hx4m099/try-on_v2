"use client"

import { useEffect, useRef, useState } from "react"
import type { ComponentType } from "react"
import Link from "next/link"

export function DeferredCollection() {
  const marker = useRef<HTMLDivElement>(null)
  const [Body, setBody] = useState<ComponentType>()
  useEffect(() => {
    let live = true
    let pending = false
    const load = () => {
      if (pending) return
      pending = true
      import("./collection-body").then(module => {
        if (live) setBody(() => module.default)
      }).catch(() => { pending = false })
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) load()
    }, { rootMargin: "80% 0px" })
    if (marker.current) observer.observe(marker.current)
    if (location.hash || location.search.includes("hombros=")) load()
    window.addEventListener("hashchange", load)
    window.addEventListener("scroll", load, {passive:true,once:true})
    return () => {
      live = false
      observer.disconnect()
      window.removeEventListener("hashchange", load)
      window.removeEventListener("scroll", load)
    }
  }, [])
  useEffect(() => {
    if (Body && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView()
  }, [Body])
  return Body ? <Body/> : <div ref={marker} className="grid min-h-svh place-items-center">
    <Link className="underline" href="/productos">Explorar la colección</Link>
  </div>
}
