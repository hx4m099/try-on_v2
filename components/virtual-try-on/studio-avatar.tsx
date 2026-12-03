"use client"

import { catalogFits, studioCollection, studioHref } from "@/lib/studio-collection"
import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import type { ModelViewerElement } from "@google/model-viewer"
import { apiFetch } from "@/lib/api-client"

type Product = { id: string; sku: string; nombre: string; estado: string }

const studioLooks = studioCollection.map(item => ({
  id: item.id, nombre: item.nombre, file: "/estudio/" + item.model, preview: item.image, href: studioHref(item.id),
}))

export function StudioAvatar() {
  const host = useRef<HTMLDivElement>(null)
  const viewerRef = useRef<ModelViewerElement | null>(null)
  const [ready, setReady] = useState(false)
  const [products, setProducts] = useState(studioLooks)
  const [selectedId, setSelectedId] = useState(studioLooks[0].id)
  const [paused, setPaused] = useState(true)
  const [status, setStatus] = useState("Cargando prendas del catálogo…")
  const product = products.find(item => item.id === selectedId)

  useEffect(() => {
    const request = new AbortController()
    const initial = new URLSearchParams(window.location.search).get("look")
    if (studioLooks.some(item => item.id === initial)) setSelectedId(initial!)
    apiFetch<{ data: Product[] }>("/api/products", { signal: request.signal })
      .then(({ data }) => {
        if (request.signal.aborted) return
        const compatible = data.filter(item => catalogFits.has(item.sku) && item.estado === "disponible")
          .map(item => ({ id: item.id, nombre: item.nombre, ...catalogFits.get(item.sku)!, href: "/productos/" + item.id }))
        setProducts([...studioLooks, ...compatible])
        if (compatible.some(item => item.id === initial)) setSelectedId(initial!)
      })
      .catch(() => { /* Studio garments are available even when inventory is offline. */ })
    return () => request.abort()
  }, [])

  useEffect(() => {
    let active = true
    const preference = matchMedia("(prefers-reduced-motion: reduce)")
    const motion = () => setPaused(preference.matches)
    motion()
    preference.addEventListener("change", motion)
    import("@google/model-viewer").then(() => {
      if (!active || !host.current) return
      const element = document.createElement("model-viewer") as ModelViewerElement
      element.style.cssText = "width:100%;height:100%"
      element.cameraControls = true
      element.cameraOrbit = "0deg 86deg 105%"
      element.shadowIntensity = .85
      element.setAttribute("rotation-per-second", "14deg")
      element.setAttribute("touch-action", "pan-y")
      element.setAttribute("disable-pan", "")
      element.setAttribute("interaction-prompt", "none")
      host.current.append(element)
      viewerRef.current = element
      setReady(true)
    }).catch(() => { if (active) setStatus("El visor 3D no está disponible en este navegador.") })
    const container = host.current
    return () => {
      active = false
      preference.removeEventListener("change", motion)
      container?.replaceChildren()
      viewerRef.current = null
    }
  }, [])

  useEffect(() => {
    const viewer = viewerRef.current
    if (!viewer || !product) return
    const loaded = () => setStatus("")
    const failed = () => setStatus("No pudimos abrir esta prenda. Puedes consultar su ficha.")
    viewer.addEventListener("load", loaded)
    viewer.addEventListener("error", failed)
    setStatus("Vistiendo a la modelo…")
    viewer.alt = `Modelo con ${product.nombre}`
    viewer.src = product.file
    return () => {
      viewer.removeEventListener("load", loaded)
      viewer.removeEventListener("error", failed)
    }
  }, [ready, product])

  useEffect(() => { if (viewerRef.current) viewerRef.current.autoRotate = !paused }, [paused, ready])

  function face(degrees: number) {
    const viewer = viewerRef.current
    if (!viewer) return
    setPaused(true)
    viewer.resetTurntableRotation()
    viewer.cameraOrbit = `${degrees}deg 86deg ${viewer.getCameraOrbit().radius}m`
  }

  return <section aria-label="Pruébate el look" className="look-panel">
    <div className="avatar-studio">
      <div ref={host} className="h-full" />
      {status && <p className="avatar-status" role="status">{status}</p>}
    </div>
    <div className="look-panel-controls">
      <div className="garment-swatches" role="group" aria-label="Cambiar de prenda">
        {products.map(item => <button type="button" key={item.id} className="garment-swatch"
          aria-label={item.nombre} title={item.nombre} aria-pressed={item.id === selectedId}
          onClick={() => setSelectedId(item.id)}>
          <img src={item.preview} alt="" width="38" height="44"/>
        </button>)}
      </div>
      {product && <div className="look-product">
        <label>Prenda del catálogo<select value={product.id} onChange={event => setSelectedId(event.target.value)}>
          {products.map(item => <option value={item.id} key={item.id}>{item.nombre}</option>)}
        </select></label>
        <Link href={product.href}>Ver ficha ↗</Link>
      </div>}
      <fieldset disabled={!ready || !!status} aria-label="Controles del avatar">
        <button onClick={() => face(0)}>Frente</button>
        <button onClick={() => face(90)}>Perfil</button>
        <button onClick={() => face(180)}>Espalda</button>
        <button onClick={() => viewerRef.current?.zoom(1)} aria-label="Acercar">+</button>
        <button onClick={() => viewerRef.current?.zoom(-1)} aria-label="Alejar">−</button>
        <button onClick={() => setPaused(!paused)}>{paused ? "Girar 360°" : "Pausar giro"}</button>
      </fieldset>
      <p>Representación aproximada. El selector incluye las prendas con un modelo preparado para este cuerpo.</p>
    </div>
  </section>
}
