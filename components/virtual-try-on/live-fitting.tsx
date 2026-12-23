"use client"

import { Options } from "@/components/shop/options"
import { visibleProducts } from "@/lib/assortment"
import { createElement, useEffect, useCallback, useState } from "react"
import { apiFetch } from "@/lib/api-client"
import { wearableUrl, poloGlb } from "@/lib/wearable"
import catalog from "@/lib/products.json"
import Script from "next/script"
import { Camera } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog"

export function LiveFitting({ label = "Probarme con la cámara", src = poloGlb, name = "Polo de rayas", chart }: { label?: string; src?: string; name?: string; chart?: {size:string; min_cm:number; max_cm:number}[] } = {}) {
  const [photo,setPhoto]=useState("")
  useEffect(()=>()=>{ if(photo) URL.revokeObjectURL(photo) },[photo])
  const calibrate=process.env.NODE_ENV==="development" && typeof window!=="undefined" && location.pathname==="/probador" && new URLSearchParams(location.search).get("calibrar")==="1"
  const garment=catalog.products.find(p=>typeof p.tryon==="object" && p.tryon.model===src)
  const [fit,setFit]=useState(typeof garment?.tryon==="object" ? garment.tryon.fit : undefined)
  const [ease,setEase]=useState("1")
  const [open,setOpen]=useState(false), [running,setRunning]=useState(false)
  const [message,setMessage]=useState("Preparando la cámara…")
  const [devices,setDevices]=useState<{id:string;label:string}[]>([])
  const [width,setWidth]=useState<number|null>(null)
  type CameraChoice = { id: string; name: string; src: string; chart?: typeof chart }
  const [choices, setChoices] = useState<CameraChoice[]>([])
  const [choiceId, setChoiceId] = useState("")
  const current = choices.find(item => item.id === choiceId) ?? { id: "", name, src, chart }
  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    type Product = { sku?: string; id: string; nombre: string; metadata?: Record<string, unknown> & { shoulder_size_chart?: typeof chart } }
    apiFetch<{ data: Product[] }>("/api/products", { signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return
        setChoices(data.flatMap(product => {
          const url = wearableUrl(product.metadata, product.sku)
          if (!url || (product.nombre === name && url === src)) return []
          return [{ id: product.id, name: product.nombre, src: url, chart: product.metadata?.shoulder_size_chart }]
        }))
      }).catch(() => {})
    return () => controller.abort()
  }, [open, name, src])
  useEffect(() => {
    if (!open || message !== "Seguimiento activo") return
    const next = [...choices, { src }].find(item => item.src !== current.src)
    if (!next?.src.startsWith("/probador/ropa/")) return
    const controller = new AbortController()
    fetch(next.src, { signal: controller.signal }).then(response => response.arrayBuffer()).catch(() => {})
    return () => controller.abort()
  }, [open, message, choices, current.src, src])
  const selectedProduct=visibleProducts.find(p=>p.faceModel===current.src||(typeof p.tryon==="object"&&p.tryon.model===current.src))
  const [glasses,setGlasses]=useState(""),[hat,setHat]=useState("")
  const accessory=selectedProduct?.faceModel
  const specs=selectedProduct?.category==="Gafas"?current.src:glasses
  const cap=selectedProduct?.category==="Gorras"?current.src:hat
  const sizes=width && Array.isArray(current.chart) ? current.chart.filter(row=>row && typeof row.size==="string" && width>=row.min_cm && width<=row.max_cm) : []
  const [handError,setHandError]=useState(false)
  const [device,setDevice]=useState("")
  const [activeDevice,setActiveDevice]=useState("")
  const listen = useCallback((node: HTMLDivElement | null) => {
    if (!node) return
    setWidth(null)
    setHandError(false)
    const unavailable=()=>setHandError(true)
    node.addEventListener("hands-unavailable",unavailable)
    const measure=(event:Event)=>setWidth((event as CustomEvent<number>).detail)
    node.addEventListener("shoulder-width",measure)
    const status = (event: Event) => setMessage((event as CustomEvent<string>).detail)
    node.addEventListener("pose-status", status)
    const list=(event:Event)=>{
      const detail=(event as CustomEvent).detail
      setDevices(detail.devices)
      setActiveDevice(detail.active || "")
    }
    node.addEventListener("camera-list",list)
    return () => {node.removeEventListener("hands-unavailable",unavailable);node.removeEventListener("shoulder-width",measure);node.removeEventListener("pose-status",status);node.removeEventListener("camera-list",list)}
  }, [])
  const [head,setHead]=useState<typeof import("./head-renderer")>()
  useEffect(()=>{if(open&&visibleProducts.some(p=>p.faceModel))import("./head-renderer").then(setHead)},[open])
  const [engine,setEngine]=useState<typeof import("./wearable-renderer")>()
  useEffect(()=>{
    if(open)import("./wearable-renderer").then(setEngine).catch(()=>setMessage("No se pudo iniciar el probador."))
  },[open])
  return <Dialog open={open} onOpenChange={value=>{setPhoto("");setOpen(value);setRunning(value);setChoiceId("");setMessage("Preparando la cámara…")}}>
    <DialogTrigger asChild><Button className="w-full"><Camera/> {label}</Button></DialogTrigger>
    <DialogContent className="fitting-room max-h-[95svh] overflow-auto">
      <DialogTitle><span className="folio">Probador virtual</span>{current.name}</DialogTitle>
      {choices.length > 0 && <label className="grid gap-1">Prenda
        <select aria-label="Prenda" value={choiceId} className="rounded-md border bg-background p-2"
          onChange={event => { setChoiceId(event.target.value);setPhoto(""); setWidth(null) }}>
          <option value="">{name}</option>
          {choices.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>}
      {head&&!photo&&<div className="grid grid-cols-2 gap-2">{["Gafas","Gorras"].filter(c=>selectedProduct?.category!==c).map(c=><label key={c}>{c}<select aria-label={c} className="w-full bg-background border rounded p-1" value={c==="Gafas"?glasses:hat} onChange={e=>(c==="Gafas"?setGlasses:setHat)(e.target.value)}><option value="">Sin accesorio</option>{visibleProducts.filter(p=>p.category===c&&p.faceModel).map(p=><option key={p.id} value={p.faceModel}>{p.name}</option>)}</select></label>)}</div>}
      {devices.length>1 && <label className="grid gap-1">Cámara<select className="rounded-md border bg-background p-2" value={device || activeDevice} onChange={event=>{setMessage("Cambiando de cámara…");setDevice(event.target.value)}}>
        {devices.map((d,index)=><option key={d.id} value={d.id}>{d.label || `Cámara ${index+1}`}</option>)}
      </select></label>}
      <DialogDescription>{accessory?"Encuadra tu rostro.":"Encuadra los hombros y la cintura."} El ajuste es aproximado y el vídeo se procesa en tu dispositivo.</DialogDescription>
      {running && engine && <div className="viewfinder" ref={listen}><Script type="module" src="/probador/camera.mjs" onError={()=>setMessage("No se pudo cargar el probador. Comprueba tu conexión.")}/>
        {createElement("live-garment",{key:device+photo,"data-photo":photo,"data-fit":calibrate && current.src===src ? JSON.stringify(fit) : undefined,"data-ease":ease,"data-device":device,ref:(node: HTMLElement & {createRenderer?: (canvas: HTMLCanvasElement)=>unknown} | null)=>{if(node){node.createRenderer=canvas=>new engine.WearableRenderer(canvas);if(head)Object.assign(node,{createHead:(canvas:HTMLCanvasElement)=>new head.HeadRenderer(canvas)})}}, "data-src":accessory?"":current.src,"data-glasses":head?specs:"","data-hat":head?cap:""})}</div>}
      {!accessory && running && message==="Seguimiento activo" && <p className="text-sm">{width ? `Ancho estimado entre hombros: ${width} cm. ${sizes.length===1 ? "Talla orientativa según la tabla: "+sizes[0].size : "Sin equivalencia de talla confirmada para esta prenda."}` : "Mira de frente y mantén los hombros visibles para estimar su ancho."}</p>}
      {running && !photo && (specs || cap) && handError && <p role="status">El seguimiento de manos no está disponible. Los accesorios pueden cubrir tus dedos.</p>}
      <p className="fit-status" role="status">{running?message:"Cámara detenida."}</p>
      {running && <div className="flex items-center justify-between gap-2">
        {!accessory&&<label>Holgura <select className="bg-background" value={ease} onChange={event=>setEase(event.target.value)}>
          {["S","M","L","XL"].map((size,i)=><option key={size} value={String([.94,1,1.06,1.12][i])}>{size}</option>)}
        </select></label>}
        <Button disabled={message!=="Seguimiento activo"} onClick={e=>e.currentTarget.closest('[role="dialog"]')?.querySelector<HTMLElement & {savePhoto:()=>void}>("live-garment")?.savePhoto()}>Capturar foto</Button>
      </div>}
      {!accessory&&!cap&&!specs&&<label>Subir una foto
        <input className="block max-w-full" type="file" accept="image/jpeg,image/png,image/webp" onChange={event=>{
          const file=event.target.files?.[0]
          if(file){setMessage("Preparando foto…");setPhoto(URL.createObjectURL(file));setRunning(true)}
          event.target.value=""
        }}/>
      </label>}
      {selectedProduct&&!selectedProduct.draft&&<details><summary>Agregar al carrito</summary><Options key={selectedProduct.sku} sku={selectedProduct.sku} compact/></details>}
      {calibrate && fit && current.src===src && <fieldset>
        {(["scale","offsetY","offsetZ"] as const).map(k=><label key={k}>{k}
          <input type="range" min={k==="scale"?.7:-.2} max={k==="scale"?1.5:.2} step=".005" value={fit[k]} onChange={e=>setFit({...fit,[k]:Number(e.target.value)})}/>{fit[k]}
        </label>)}
        {fit.rotation.map((v,i)=><label key={i}>Giro {"XYZ"[i]}<input type="range" min="-1" max="1" step=".01" value={v} onChange={e=>setFit({...fit,rotation:fit.rotation.map((a,j)=>j===i?Number(e.target.value):a)})}/></label>)}
        <Button onClick={()=>{
          const data=structuredClone(catalog)
          const target=data.products.find(p=>p.slug===garment?.slug)!
          if(typeof target.tryon==="object")target.tryon.fit=fit
          const a=document.createElement("a")
          a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}))
          a.download="products.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
        }}>Descargar products.json</Button>
      </fieldset>}
      <Button onClick={()=>{if(photo){setPhoto("");setRunning(true);return}setMessage("Preparando la cámara…");setRunning(!running)}}>{photo?"Volver a la cámara":running?"Detener cámara":"Iniciar cámara"}</Button>
    </DialogContent>
  </Dialog>
}
