"use client"

import Image from "next/image"
import { useEffect, useRef, useState } from "react"
import { canRenderModel } from "./webgl-support"
import type { ModelViewerElement } from "@google/model-viewer"

export type Look = {
  id: string
  nombre: string
  category: string
  preview: string
  file: string
  href: string
  collection: string
}

type Phase = "loading" | "ready" | "failed"

export function AvatarStage({ look, introduce }: { look: Look; introduce: boolean }) {
  const introduction = useRef(introduce)
  const host = useRef<HTMLDivElement>(null)
  const viewer = useRef<ModelViewerElement | null>(null)
  const [phase, setPhase] = useState<Phase>("loading")
  const [progress, setProgress] = useState(0)
  const [attempt, setAttempt] = useState(0)
  const [rotating, setRotating] = useState(false)

  useEffect(() => {
    let active = true
    let element: ModelViewerElement | undefined
    let timeout: number
    let frame: number
    const preference = matchMedia("(prefers-reduced-motion: reduce)")
    const stopMotion = () => { if (preference.matches) setRotating(false) }
    preference.addEventListener("change", stopMotion)
    const failed = () => {
      if (!active) return
      active = false
      clearTimeout(timeout)
      element?.remove()
      viewer.current = null
      setPhase("failed")
      setRotating(false)
    }
    const start = async () => {
      timeout = window.setTimeout(failed, 20000)
      try {
        if (!canRenderModel()) { failed(); return }
        await import("@google/model-viewer")
        if (!active || !host.current) return
        const scene = document.createElement("model-viewer") as ModelViewerElement
        element = scene
        viewer.current = scene
        scene.alt = `Vista de cuerpo completo con ${look.nombre}`
        scene.cameraControls = true
        const turn = introduction.current && !preference.matches
        scene.cameraOrbit = turn ? "-24deg 86deg 105%" : "0deg 86deg 105%"
        scene.shadowIntensity = .82
        scene.shadowSoftness = .9
        scene.setAttribute("interaction-prompt", "none")
        scene.setAttribute("touch-action", "pan-y")
        scene.setAttribute("disable-pan", "")
        scene.setAttribute("rotation-per-second", "14deg")
        scene.setAttribute("loading", "eager")
        scene.addEventListener("error", failed)
        scene.addEventListener("progress", event => {
          if (active && event instanceof CustomEvent) setProgress(Math.round(event.detail.totalProgress * 100))
        })
        scene.addEventListener("load", () => {
          if (!active) return
          clearTimeout(timeout)
          scene.jumpCameraToGoal()
          setPhase("ready")
          if (turn && !preference.matches) {
            frame = requestAnimationFrame(() => { scene.cameraOrbit = "0deg 86deg 105%" })
          }
        }, { once: true })
        host.current.append(scene)
        scene.src = look.file + (attempt ? `?retry=${attempt}` : "")
      } catch { failed() }
    }
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { observer?.disconnect(); void start() }
    }, { rootMargin: "180px" })
    if (observer && host.current) observer.observe(host.current)
    else void start()
    return () => {
      active = false
      clearTimeout(timeout)
      cancelAnimationFrame(frame)
      observer?.disconnect()
      preference.removeEventListener("change", stopMotion)
      element?.remove()
      viewer.current = null
    }
  }, [look.file, look.nombre, attempt])

  useEffect(() => { if (viewer.current) viewer.current.autoRotate = rotating }, [rotating])

  function face(degrees: number) {
    const scene = viewer.current
    if (!scene) return
    setRotating(false)
    scene.resetTurntableRotation()
    scene.cameraOrbit = `${degrees}deg 86deg ${scene.getCameraOrbit().radius}m`
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) scene.jumpCameraToGoal()
  }

  return <>
    <div className="avatar-studio">
      <div ref={host} className="look-viewer" aria-hidden={phase !== "ready"} inert={phase !== "ready"}/>
      {phase !== "ready" && <div className="look-poster">
        <Image src={look.preview} fill sizes="(max-width:760px) 90vw, 47vw" alt={`Vista de producto de ${look.nombre}`}/>
        <div className="look-status">
          <span role="status">{phase === "failed" ? "Vista 3D no disponible" : `Preparando vista 3D${progress ? " · " + progress + "%" : "…"}`}</span>
          {phase === "failed" && <button onClick={() => { setPhase("loading"); setProgress(0); setAttempt(n => n + 1) }}>Reintentar</button>}
        </div>
      </div>}
    </div>
    <fieldset className="view-tools" disabled={phase !== "ready"} aria-label="Controles del avatar">
      <button onClick={() => face(0)}>Frente</button>
      <button onClick={() => face(90)}>Perfil</button>
      <button onClick={() => face(180)}>Espalda</button>
      <button onClick={() => viewer.current?.zoom(1)} aria-label="Acercar">+</button>
      <button onClick={() => viewer.current?.zoom(-1)} aria-label="Alejar">−</button>
      <button aria-pressed={rotating} onClick={() => setRotating(value => !value)}>{rotating ? "Pausar giro" : "Girar 360°"}</button>
    </fieldset>
  </>
}
