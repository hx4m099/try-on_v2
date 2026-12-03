"use client"

import { useEffect, useRef, useState } from "react"
import type { ModelViewerElement } from "@google/model-viewer"

const looks = [
  { name: "Conjunto base", file: "persona" },
  { name: "Capa corta", file: "persona-capa" },
  { name: "Falda plisada", file: "persona-falda" },
]

export function StudioAvatar() {
  const host = useRef<HTMLDivElement>(null)
  const viewer = useRef<ModelViewerElement | null>(null)
  const [look, setLook] = useState(0)
  const [paused, setPaused] = useState(true)
  const [status, setStatus] = useState("Preparando el estudio…")

  useEffect(() => {
    let active = true
    const preference = matchMedia("(prefers-reduced-motion: reduce)")
    const motion = () => setPaused(preference.matches)
    motion()
    preference.addEventListener("change", motion)
    import("@google/model-viewer").then(() => {
      if (!active || !host.current) return
      const element = document.createElement("model-viewer") as ModelViewerElement
      viewer.current = element
      element.style.cssText = "width:100%;height:100%"
      element.cameraControls = true
      element.alt = "Modelo humano de cuerpo completo vestido en el estudio TRYON"
      element.cameraOrbit = "0deg 86deg 105%"
      element.shadowIntensity = .85
      element.setAttribute("rotation-per-second", "14deg")
      element.setAttribute("touch-action", "pan-y")
      element.setAttribute("disable-pan", "")
      element.setAttribute("interaction-prompt", "none")
      element.autoRotate = !preference.matches
      element.addEventListener("load", () => setStatus(""))
      element.addEventListener("error", () => setStatus("No se pudo abrir esta vista 3D."))
      element.src = "/estudio/persona.glb"
      host.current.append(element)
    }).catch(() => { if (active) setStatus("El visor 3D no está disponible.") })
    return () => {
      active = false
      preference.removeEventListener("change", motion)
      viewer.current?.remove()
      viewer.current = null
    }
  }, [])

  useEffect(() => { if (viewer.current) viewer.current.autoRotate = !paused }, [paused])

  function rotate() {
    const element = viewer.current
    if (!element) return
    const orbit = element.getCameraOrbit()
    element.cameraOrbit = `${orbit.theta + Math.PI / 4}rad ${orbit.phi}rad ${orbit.radius}m`
  }

  return <div className="avatar-studio flex flex-col">
    <div ref={host} className="min-h-0 flex-1" />
    {status && <p className="avatar-status" role="status">{status}</p>}
    <div className="flex flex-wrap items-center justify-center gap-2 bg-[#f4f1e9] p-3 text-sm">
      <label>Vestuario <select value={look} onChange={event => {
        const index = Number(event.target.value)
        if (!viewer.current) return
        setLook(index)
        setStatus("Cargando vestuario…")
        viewer.current.src = `/estudio/${looks[index].file}.glb`
      }}>{looks.map((item,index) => <option key={item.file} value={index}>{item.name}</option>)}</select></label>
      <button onClick={rotate}>Girar 45°</button>
      <button onClick={() => viewer.current?.zoom(1)} aria-label="Acercar">＋</button>
      <button onClick={() => viewer.current?.zoom(-1)} aria-label="Alejar">－</button>
      <button onClick={() => setPaused(!paused)}>{paused ? "Animar figura" : "Pausar animación"}</button>
    </div>
  </div>
}
