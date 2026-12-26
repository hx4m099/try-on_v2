"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import { compactFrame, decodeFrame } from "./orbit-images"

const sessionKey = "tryon.studio.entry"

export function StudioEntry({ frames }: { frames: string[] }) {
  const [present, setPresent] = useState(false)
  const [retracting, setRetracting] = useState(false)

  const startedHere = useRef(false)
  useEffect(() => {
    if (location.hash) return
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
    const start = Number(document.documentElement.dataset.entry) || performance.now()
    delete document.documentElement.dataset.entry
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
      setRetracting(true)
      later(finish, reduce ? 180 : 630)
    }

    setRetracting(false)
    window.addEventListener("pointerdown", finish, true)
    window.addEventListener("keydown", finish, true)
    // Reveal even when the network stalls. The poster is already in the HTML.
    later(reveal, Math.max(0, (reduce ? 250 : 1770) - (performance.now() - start)))
    const first = [2, 3, 1].map((i) => decodeFrame(compactFrame(frames[i])))
    Promise.all(first)
      .then(() => {
        if (active) later(reveal, Math.max(0, (reduce ? 120 : 1030) - (performance.now() - start)))
      })
      .catch(() => {
        if (active) reveal()
      })
    return () => {
      active = false
      timers.forEach(clearTimeout)
      window.removeEventListener("pointerdown", finish, true)
      window.removeEventListener("keydown", finish, true)
    }
  }, [present, frames])

  return (
    <div
      className="studio-entry"
      data-show={present}
      data-phase={retracting ? "retracting" : "drawing"}
      aria-hidden="true"
    >
      <div className="entry-imprint">
        <Image className="entry-logo" src="/logo.png" width={500} height={500} alt="" loading="eager" />
      </div>
    </div>
  )
}
