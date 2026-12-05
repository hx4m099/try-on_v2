"use client"

import Image from "next/image"
import { useEffect, useRef, useState } from "react"
import { canRenderModel } from "./webgl-support"
import type { ModelViewerElement } from "@google/model-viewer"
import { Box, Minus, Plus, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"

type Props = {
  src: string
  name: string
  poster?: string
  onReady?: () => void
  onClose?: () => void
}

const orbit = "18deg 76deg auto"

export function GarmentStage({ src, name, poster, onReady, onClose }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const viewer = useRef<ModelViewerElement | null>(null)
  const callbacks = useRef({ onReady, onClose })
  useEffect(() => { callbacks.current = { onReady, onClose } }, [onReady, onClose])
  const [attempt, setAttempt] = useState(0)
  const [open, setOpen] = useState(false)
  const [progress, setProgress] = useState(0)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!open) return
    let disposed = false
    let recorded = false
    const fail = () => {
      if (disposed) return
      disposed = true
      clearTimeout(deadline)
      viewer.current?.remove()
      viewer.current = null
      setError(true)
    }
    const deadline = window.setTimeout(fail, 20000)
    const mount = async () => {
      try {
        if (!canRenderModel()) { fail(); return }
        await import("@google/model-viewer")
        if (disposed || !host.current) return
        const element = document.createElement("model-viewer") as ModelViewerElement
        viewer.current = element
        element.alt = name
        element.cameraControls = true
        element.cameraOrbit = orbit
        element.shadowIntensity = 0.75
        element.shadowSoftness = 0.9
        element.setAttribute("touch-action", "pan-y")
        element.setAttribute("interaction-prompt", "none")
        element.setAttribute("disable-pan", "")
        element.addEventListener("progress", event => {
          if (!disposed && event instanceof CustomEvent) setProgress(Math.round(event.detail.totalProgress * 100))
        })
        element.addEventListener("load", () => {
          if (disposed) return
          clearTimeout(deadline)
          setReady(true)
          if (!recorded) { recorded = true; callbacks.current.onReady?.() }
        })
        element.addEventListener("error", fail)
        host.current.append(element)
        element.src = src
      } catch {
        fail()
      }
    }
    void mount()
    return () => {
      disposed = true
      clearTimeout(deadline)
      viewer.current?.remove()
      viewer.current = null
      if (recorded) callbacks.current.onClose?.()
    }
  }, [open, src, name, attempt])

  function close() {
    setOpen(false)
    setError(false)
    setReady(false)
    setProgress(0)
  }

  return <section className="garment-stage" aria-label={`Vista de ${name}`}>
    <div className="garment-canvas" ref={host} />
    {(!open || !ready || error) && poster && <Image fill sizes="(min-width: 760px) 52vw, 100vw" className="garment-poster" src={poster} alt={name} />}
    {!open && <Button className="stage-launch" onClick={() => setOpen(true)}><Box /> Explorar en 3D</Button>}
    {open && !ready && !error && <p role="status" className="stage-message">Cargando prenda · {progress}%</p>}
    {open && error && <div className="stage-message" role="alert"><p>No se pudo mostrar la prenda en este dispositivo.</p><Button variant="secondary" onClick={() => { setError(false); setReady(false); setProgress(0); setAttempt(n => n + 1) }}>Reintentar</Button><Button variant="secondary" onClick={close}>Volver a la vista previa</Button></div>}
    {open && ready && !error && <div className="stage-controls">
      <Button variant="secondary" size="icon" aria-label="Acercar" onClick={() => viewer.current?.zoom(2)}><Plus /></Button>
      <Button variant="secondary" size="icon" aria-label="Alejar" onClick={() => viewer.current?.zoom(-2)}><Minus /></Button>
      <Button variant="secondary" size="icon" aria-label="Restablecer vista" onClick={() => { if (viewer.current) { viewer.current.cameraOrbit = orbit; viewer.current.fieldOfView = "auto" } }}><RotateCcw /></Button>
      <Button variant="secondary" onClick={close}>Cerrar 3D</Button>
    </div>}
  </section>
}
