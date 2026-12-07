"use client"

import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { brandTrace } from "./brand-trace"
import { compactFrame, decodeFrame } from "./orbit-images"

const sessionKey = "tryon.studio.entry"

export function StudioEntry({ frames }: { frames: string[] }) {
  const [present, setPresent] = useState(false)
  const [openingDoors, setOpeningDoors] = useState(false)
  const [loaded, setLoaded] = useState(0)

  const startedHere = useRef(false)
  useEffect(() => {
    const forced = new URLSearchParams(location.search).get("intro") === "1"
    try {
      if (!forced && !startedHere.current && sessionStorage.getItem(sessionKey)) return
      startedHere.current = true
      sessionStorage.setItem(sessionKey, "1")
    } catch {
      if (!forced) return
    }
    setPresent(true)
  }, [])

  useEffect(() => {
    if (!present) return
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches
    const start = performance.now()
    const timers: number[] = []
    let active = true
    let opening = false
    const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms))
    const finish = () => {
      active = false
      setPresent(false)
      timers.forEach(clearTimeout)
      window.removeEventListener("pointerdown", finish, true)
      window.removeEventListener("keydown", finish, true)
    }
    const reveal = () => {
      if (!active || opening) return
      opening = true
      setOpeningDoors(true)
      later(finish, reduce ? 180 : 630)
    }

    setLoaded(0)
    setOpeningDoors(false)
    window.addEventListener("pointerdown", finish, true)
    window.addEventListener("keydown", finish, true)
    // Reveal even when the network stalls. The poster is already in the HTML.
    later(reveal, reduce ? 250 : 1770)
    const stride = matchMedia("(max-width: 700px)").matches ? 2 : 1
    const first = [0, stride, stride * 2].map(i => decodeFrame(compactFrame(frames[i])).then(() => {
      if (active) setLoaded(value => value + 1)
    }))
    Promise.all(first).then(() => {
      if (active) later(reveal, Math.max(0, (reduce ? 120 : 1030) - (performance.now() - start)))
    }).catch(() => { if (active) reveal() })
    return () => {
      active = false
      timers.forEach(clearTimeout)
      window.removeEventListener("pointerdown", finish, true)
      window.removeEventListener("keydown", finish, true)
    }
  }, [present, frames])

  if (!present) return null
  return createPortal(<div className="studio-entry" data-phase={openingDoors ? "opening" : "drawing"} aria-hidden="true">
    {["left", "right"].map(side => <div className={'fitting-door '+side} key={side}>
      <div className="door-scene">
        <svg className="entry-emblem" viewBox="17 21 146 137" focusable="false">
          <path d={brandTrace} pathLength="1"/>
        </svg>
        <strong className="entry-signature">TryOn</strong>
        <div className="entry-progress"><i style={{ transform: `scaleX(${loaded / 3})` }}/></div>
      </div>
    </div>)}
  </div>, document.body)
}
