"use client"

import { Options } from "@/components/shop/options"
import { visibleProducts } from "@/lib/assortment"
import { createElement, useEffect, useCallback, useState } from "react"
import { apiFetch } from "@/lib/api-client"
import { wearableUrl, poloGlb } from "@/lib/wearable"
import catalog from "@/lib/products.json"
import Image from "next/image"
import Script from "next/script"
import {
  Camera,
  CameraOff,
  Download,
  ImageUp,
  LockKeyhole,
  ScanLine,
  Shirt,
  ShoppingBag,
  Video,
  VideoOff,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { formatCurrency } from "./types"

type Chart = { size: string; min_cm: number; max_cm: number }[]
type Piece = { name: string; src: string; chart?: Chart }
const slots = ["Prendas", "Gafas", "Gorras"] as const
type Slot = (typeof slots)[number]
type Look = Partial<Record<Slot, Piece>>
type LiveNode = HTMLElement & {
  savePhoto: () => string | undefined
  createRenderer?: (canvas: HTMLCanvasElement) => unknown
}
function productFor(src: string) {
  return visibleProducts.find(
    (p) => p.faceModel === src || (typeof p.tryon === "object" && p.tryon.model === src),
  )
}
function slotFor(src: string): Slot {
  const category = productFor(src)?.category
  return category === "Gafas" || category === "Gorras" ? category : "Prendas"
}
const localPieces = visibleProducts.flatMap((p) => {
  const src = wearableUrl(null, p.sku)
  return src ? [{ src, name: p.name }] : []
})

export function LiveFitting({
  label = "Probarme con la cámara",
  src = poloGlb,
  name = "Polo de rayas",
  chart,
}: { label?: string; src?: string; name?: string; chart?: Chart } = {}) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="w-full try-trigger" aria-label={label + " · " + name}>
          <Camera /> {label}
        </Button>
      </DialogTrigger>
      {open && <FittingStudio name={name} src={src} chart={chart} />}
    </Dialog>
  )
}

function FittingStudio({ name, src, chart }: Piece) {
  const [photo, setPhoto] = useState("")
  const [preview, setPreview] = useState("")
  const [disconnected, setDisconnected] = useState(false)
  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo)
    },
    [photo],
  )
  const calibrate =
    process.env.NODE_ENV === "development" &&
    typeof window !== "undefined" &&
    location.pathname === "/probador" &&
    new URLSearchParams(location.search).get("calibrar") === "1"
  const garment = catalog.products.find((p) => typeof p.tryon === "object" && p.tryon.model === src)
  const [fit, setFit] = useState(typeof garment?.tryon === "object" ? garment.tryon.fit : undefined)
  const [ease, setEase] = useState("1")
  const [running, setRunning] = useState(true)
  const [message, setMessage] = useState("Preparando la cámara…")
  const [devices, setDevices] = useState<{ id: string; label: string }[]>([])
  const [width, setWidth] = useState<number | null>(null)
  const [choices, setChoices] = useState<Piece[]>(localPieces)
  const [slot, setSlot] = useState<Slot>(slotFor(src))
  const [look, setLook] = useState<Look>({ [slot]: { src, name, chart } })
  const torso = look.Prendas
  const specs = look.Gafas?.src ?? "",
    cap = look.Gorras?.src ?? ""
  const current = look[slot]
  const selectedProduct = current && productFor(current.src)
  const pieces = [{ src, name, chart }, ...choices].filter(
    (p, i, all) => slotFor(p.src) === slot && all.findIndex((o) => p.src === o.src) === i,
  )
  const active = running && message === "Seguimiento activo"
  const busy =
    !disconnected && running && /^(Preparando|Cargando|Esperando|Analizando|Cambiando)/.test(message)
  function select(piece: Piece | undefined) {
    const next = { ...look, [slot]: piece }
    setLook(next)
    if (slot === "Prendas") {
      setWidth(null)
      setEase("1")
    }
  }
  useEffect(() => {
    const controller = new AbortController()
    type Product = {
      sku?: string
      nombre: string
      metadata?: Record<string, unknown> & { shoulder_size_chart?: Chart }
    }
    apiFetch<{ data: Product[] }>("/api/products", { signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return
        setChoices(
          data.flatMap((product) => {
            const url = wearableUrl(product.metadata, product.sku)
            return url
              ? [{ name: product.nombre, src: url, chart: product.metadata?.shoulder_size_chart }]
              : []
          }),
        )
      })
      .catch(() => {})
    return () => controller.abort()
  }, [])
  const sizes =
    width && Array.isArray(torso?.chart)
      ? torso.chart.filter(
          (row) => row && typeof row.size === "string" && width >= row.min_cm && width <= row.max_cm,
        )
      : []
  const [handError, setHandError] = useState(false)
  const [device, setDevice] = useState("")
  const [activeDevice, setActiveDevice] = useState("")
  const listen = useCallback((node: HTMLDivElement | null) => {
    if (!node) return
    setWidth(null)
    setHandError(false)
    const unavailable = () => setHandError(true)
    node.addEventListener("hands-unavailable", unavailable)
    const measure = (event: Event) => setWidth((event as CustomEvent<number>).detail)
    node.addEventListener("shoulder-width", measure)
    const status = (event: Event) => setMessage((event as CustomEvent<string>).detail)
    const offline = () => setDisconnected(true)
    node.addEventListener("camera-error", offline)
    node.addEventListener("pose-status", status)
    const list = (event: Event) => {
      const detail = (event as CustomEvent).detail
      setDevices(detail.devices)
      setActiveDevice(detail.active || "")
    }
    node.addEventListener("camera-list", list)
    return () => {
      node.removeEventListener("camera-error", offline)
      node.removeEventListener("hands-unavailable", unavailable)
      node.removeEventListener("shoulder-width", measure)
      node.removeEventListener("pose-status", status)
      node.removeEventListener("camera-list", list)
    }
  }, [])
  const [head, setHead] = useState<typeof import("./head-renderer")>()
  const [engine, setEngine] = useState<typeof import("./wearable-renderer")>()
  const [loadError, setLoadError] = useState(false)
  const needsHead = !!(specs || cap)
  const needsTorso = !!torso
  useEffect(() => {
    if (!running) return
    let current = true
    setLoadError(false)
    const fail = () => {
      if (current) setLoadError(true)
    }
    if (needsTorso && !engine) import("./wearable-renderer").then(setEngine).catch(fail)
    if (needsHead && !head) import("./head-renderer").then(setHead).catch(fail)
    return () => {
      current = false
    }
  }, [running, needsTorso, needsHead, head, engine])
  const showPhoto = !!photo
  const [restart, setRestart] = useState(0)
  function toggle() {
    setDisconnected(false)
    setRestart((n) => n + 1)
    setPreview("")
    setPhoto("")
    setMessage("Preparando la cámara…")
    setRunning(disconnected || showPhoto || !running)
  }
  return (
    <DialogContent className="try-studio" data-lenis-prevent="">
      <div className="try-screen">
        <div className="try-stage" ref={listen}>
          {running && (engine || head) && (
            <>
              <Script type="module" src="/probador/camera.mjs" onError={() => setLoadError(true)} />
              {createElement("live-garment", {
                key: restart + device + photo,
                "data-preview": preview ? "1" : "",
                "data-photo": photo,
                "data-fit": calibrate && torso?.src === src ? JSON.stringify(fit) : undefined,
                "data-ease": ease,
                "data-device": device,
                ref: (node: LiveNode | null) => {
                  if (node) {
                    if (engine) node.createRenderer = (canvas) => new engine.WearableRenderer(canvas)
                    if (head)
                      Object.assign(node, {
                        createHead: (canvas: HTMLCanvasElement) => new head.HeadRenderer(canvas),
                      })
                  }
                },
                "data-src": engine ? (torso?.src ?? "") : "",
                "data-glasses": head ? specs : "",
                "data-hat": head ? cap : "",
              })}
            </>
          )}
          {(!running || disconnected || loadError) && (
            <div className="try-idle">
              {selectedProduct && (
                <Image
                  key={selectedProduct.id}
                  src={selectedProduct.thumbnails?.[0] ?? selectedProduct.images[0]}
                  width={420}
                  height={500}
                  alt=""
                />
              )}
              <span>
                <CameraOff size={17} />
                {running ? "Cámara no disponible" : "Cámara detenida"}
              </span>
            </div>
          )}
          {busy && !loadError && (
            <div aria-hidden className="try-scan">
              <ScanLine size={38} strokeWidth={1.25} />
            </div>
          )}
          {preview && (
            <Image unoptimized fill className="try-preview" src={preview} alt="Vista previa de tu captura" />
          )}
          <i className="try-corners" aria-hidden />
        </div>
        <div className="try-toolbar">
          {preview ? (
            <>
              <button onClick={() => setPreview("")}>Volver al probador</button>
              <a href={preview} download="TryOn.jpg">
                <Download size={16} /> Descargar
              </a>
            </>
          ) : (
            <>
              <button onClick={toggle}>
                {disconnected || !running || showPhoto ? <Video size={17} /> : <VideoOff size={17} />}
                {showPhoto
                  ? "Volver a la cámara"
                  : disconnected
                    ? "Reintentar"
                    : running
                      ? "Detener cámara"
                      : "Iniciar cámara"}
              </button>
              <button
                disabled={!active || loadError || disconnected}
                onClick={(event) =>
                  setPreview(
                    event.currentTarget
                      .closest(".try-screen")
                      ?.querySelector<LiveNode>("live-garment")
                      ?.savePhoto?.() ?? "",
                  )
                }
              >
                <Camera size={17} /> Capturar foto
              </button>
            </>
          )}
        </div>
      </div>
      <div className="try-panel">
        <div className="try-top">
          <DialogTitle>
            <ScanLine size={18} /> Probador virtual
          </DialogTitle>
          <p role="status" data-ready={active && !preview}>
            {preview
              ? "Vista previa"
              : !running
                ? "Cámara detenida"
                : loadError
                  ? "No se pudo cargar el probador. Comprueba tu conexión."
                  : message}
          </p>
        </div>
        <DialogDescription className="try-guide">
          {preview
            ? "Descarga tu captura o vuelve para seguir probando."
            : torso
              ? "Encuadra los hombros y la cintura."
              : "Encuadra tu rostro."}{" "}
          El ajuste es aproximado.
        </DialogDescription>
        {!preview && (
          <>
            <div className="try-tabs" role="group" aria-label="Combinar piezas">
              {slots.map((key) => (
                <button
                  key={key}
                  disabled={showPhoto && key !== "Prendas"}
                  aria-pressed={slot === key}
                  onClick={() => setSlot(key)}
                >
                  {key}
                  {look[key] && <i aria-label="en uso" />}
                </button>
              ))}
            </div>
            <div className="try-choices" key={slot} role="group" aria-label={slot}>
              {pieces.map((p) => {
                const product = productFor(p.src)
                return (
                  <button
                    className="try-tile"
                    type="button"
                    key={p.src}
                    aria-pressed={current?.src === p.src}
                    aria-label={p.name}
                    title={p.name}
                    onClick={() => select(p)}
                  >
                    {product ? (
                      <Image
                        src={product.thumbnails?.[0] ?? product.images[0]}
                        alt=""
                        height={110}
                        width={110}
                      />
                    ) : (
                      <>
                        <Shirt size={18} />
                        {p.name}
                      </>
                    )}
                  </button>
                )
              })}
            </div>
            <div key={current?.src} className="try-selection">
              <div aria-live="polite">
                <h3>
                  {current?.name ??
                    "Elige " +
                      (slot === "Gafas" ? "unas gafas" : slot === "Gorras" ? "una gorra" : "una prenda")}
                </h3>
                {selectedProduct && <p>{formatCurrency(selectedProduct.price)} COP</p>}
              </div>
              {current && slots.some((k) => k !== slot && look[k]) && (
                <button onClick={() => select(undefined)} aria-label={"Quitar " + current.name}>
                  <X size={16} /> Quitar
                </button>
              )}
            </div>
            {slot === "Prendas" && torso && (
              <>
                <div className="try-ease" role="group" aria-label="Holgura">
                  Holgura
                  {["S", "M", "L", "XL"].map((size, i) => {
                    const value = String([0.94, 1, 1.06, 1.12][i])
                    return (
                      <button key={size} aria-pressed={ease === value} onClick={() => setEase(value)}>
                        {size}
                      </button>
                    )
                  })}
                </div>
                {active && width && (
                  <p className="text-sm">
                    Hombros · {width} cm aprox.{sizes.length === 1 && " · Talla orientativa " + sizes[0].size}
                  </p>
                )}
              </>
            )}
            {running && !photo && needsHead && handError && (
              <p role="status">El seguimiento de manos no está disponible.</p>
            )}
            {selectedProduct && !selectedProduct.draft && (
              <details key={selectedProduct.id} className="try-shop">
                <summary>
                  <ShoppingBag size={17} />
                  Agregar al carrito
                </summary>
                <Options sku={selectedProduct.sku} compact />
              </details>
            )}
            {devices.length > 1 && running && !photo && (
              <label className="grid gap-1 text-sm">
                Cámara
                <select
                  className="rounded-md border bg-background p-2"
                  value={device || activeDevice}
                  onChange={(event) => {
                    setMessage("Cambiando de cámara…")
                    setDisconnected(false)
                    setDevice(event.target.value)
                  }}
                >
                  {devices.map((d, index) => (
                    <option key={d.id} value={d.id}>
                      {d.label || `Cámara ${index + 1}`}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {torso && !needsHead && (
              <label className="try-upload">
                <ImageUp size={16} /> Usar una foto
                <input
                  className="sr-only"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) => {
                    const file = event.target.files?.[0]
                    if (file) {
                      setDisconnected(false)
                      setSlot("Prendas")
                      setMessage("Preparando foto…")
                      setPhoto(URL.createObjectURL(file))
                      setRunning(true)
                    }
                    event.target.value = ""
                  }}
                />
              </label>
            )}
            {calibrate && fit && torso?.src === src && (
              <fieldset>
                {(["scale", "offsetY", "offsetZ"] as const).map((k) => (
                  <label key={k}>
                    {k}
                    <input
                      type="range"
                      min={k === "scale" ? 0.7 : -0.2}
                      max={k === "scale" ? 1.5 : 0.2}
                      step=".005"
                      value={fit[k]}
                      onChange={(e) => setFit({ ...fit, [k]: Number(e.target.value) })}
                    />
                    {fit[k]}
                  </label>
                ))}
                {fit.rotation.map((v, i) => (
                  <label key={i}>
                    Giro {"XYZ"[i]}
                    <input
                      type="range"
                      min="-1"
                      max="1"
                      step=".01"
                      value={v}
                      onChange={(e) =>
                        setFit({
                          ...fit,
                          rotation: fit.rotation.map((a, j) => (j === i ? Number(e.target.value) : a)),
                        })
                      }
                    />
                  </label>
                ))}
                <Button
                  onClick={() => {
                    const data = structuredClone(catalog)
                    const target = data.products.find((p) => p.slug === garment?.slug)!
                    if (typeof target.tryon === "object") target.tryon.fit = fit
                    const a = document.createElement("a")
                    a.href = URL.createObjectURL(
                      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
                    )
                    a.download = "products.json"
                    a.click()
                    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
                  }}
                >
                  Descargar products.json
                </Button>
              </fieldset>
            )}
          </>
        )}
        <small className="try-privacy">
          <LockKeyhole size={14} /> Tu imagen se procesa solo en tu dispositivo.
        </small>
      </div>
    </DialogContent>
  )
}
