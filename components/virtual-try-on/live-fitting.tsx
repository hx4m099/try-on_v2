"use client"

import { createElement, useEffect, useCallback, useState } from "react"
import Script from "next/script"
import { Camera } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { apiFetch } from "@/lib/api-client"

type Product = { id: string; nombre: string; sku: string | null; metadata?: Record<string, unknown> | null }
const polo: Product = {id:"sample-striped-polo", nombre:"Polo de rayas · muestra", sku:null, metadata:{model_url:"/probador/ropa/polo.glb"}}
const styles: Record<string, [string,string]> = {
  "SAS-GRA-101":["blazer","#48454b"], "HYB-MTR-350":["jacket","#244363"],
  "RES-LIM-210":["shirt","#a2af60"], "ATH-NEB-001":["jogger","#9783ae"],
  "ATH-ION-002":["top","#529b9d"], "SKU-AR-001":["glasses","#353139"],
}
function profile(product: Product) {
  const url = product.metadata?.model_url
  if (url === polo.metadata?.model_url) return ["polo", ""]
  if (url === "/prendas/falda-plisada.glb") return ["falda-plisada", ""]
  if (url === "/prendas/capa-corta.glb") return ["capa-corta", ""]
  const key = product.metadata?.tryon_style
  if(typeof key === "string" && ["blazer","jacket","shirt","jogger","top","glasses"].includes(key)){
    const color=product.metadata?.tryon_color
    return [key, typeof color==="string" && /^#[a-f0-9]{6}$/i.test(color) ? color : "#726579"]
  }
  return styles[product.sku ?? ""]
}

export function LiveFitting({ product }: { product: Product }) {
  const [open,setOpen]=useState(false), [running,setRunning]=useState(false)
  const [products,setProducts]=useState<Product[]>([product,polo]), [id,setId]=useState(product.id)
  const [message,setMessage]=useState("Preparando la cámara…")
  const [devices,setDevices]=useState<{id:string;label:string}[]>([])
  const [device,setDevice]=useState("")
  const [activeDevice,setActiveDevice]=useState("")
  const listen = useCallback((node: HTMLDivElement | null) => {
    if (!node) return
    const status = (event: Event) => setMessage((event as CustomEvent<string>).detail)
    node.addEventListener("pose-status", status)
    const list=(event:Event)=>{
      const detail=(event as CustomEvent).detail
      setDevices(detail.devices)
      setActiveDevice(detail.active || "")
    }
    node.addEventListener("camera-list",list)
    return () => {node.removeEventListener("pose-status",status);node.removeEventListener("camera-list",list)}
  }, [])
  const selected=products.find(p=>p.id===id) ?? product
  const [engine,setEngine]=useState<typeof import("./wearable-renderer")>()
  useEffect(()=>{
    if(open)import("./wearable-renderer").then(setEngine).catch(()=>setMessage("No se pudo cargar el motor 3D."))
  },[open])
  const fit=profile(selected)
  useEffect(()=>{
    if(!open)return
    let active=true
    apiFetch<{data:Product[]}>("/api/products").then(r=>{
      if(active)setProducts([product,polo,...r.data.filter(p=>p.id!==product.id && profile(p))])
    }).catch(()=>{})
    return ()=>{active=false}
  },[open,product])
  return <Dialog open={open} onOpenChange={value=>{setOpen(value);setRunning(value && !!profile(product));setId(product.id);setMessage("Preparando la cámara…")}}>
    <DialogTrigger asChild><Button className="w-full"><Camera/> Probarme con la cámara</Button></DialogTrigger>
    <Button variant="outline" className="w-full" onClick={()=>{setId(polo.id);setRunning(true);setOpen(true);setMessage("Preparando la cámara…")}}>Probar polo de rayas</Button>
    <DialogContent className="max-h-[95svh] overflow-auto">
      <DialogTitle>Probador en vivo</DialogTitle>
      <label className="grid gap-1">Prenda<select className="rounded-md border bg-background p-2" value={id} onChange={e=>setId(e.target.value)}>
        {products.map(p=><option key={p.id} value={p.id}>{p.nombre}</option>)}
      </select></label>
      {devices.length>1 && <label className="grid gap-1">Cámara<select className="rounded-md border bg-background p-2" value={device || activeDevice} onChange={event=>{setMessage("Cambiando de cámara…");setDevice(event.target.value)}}>
        {devices.map((d,index)=><option key={d.id} value={d.id}>{d.label || `Cámara ${index+1}`}</option>)}
      </select></label>}
      <p className="text-sm text-muted-foreground">Modelo 3D aproximado con seguimiento corporal. El vídeo se procesa en tu dispositivo.</p>
      {running && fit && engine && <div ref={listen}><Script type="module" src="/probador/camera.mjs" onError={()=>setMessage("No se pudo cargar el probador. Comprueba tu conexión.")}/>
        {createElement("live-garment",{key:device,"data-device":device,ref:(node: HTMLElement & {createRenderer?: (canvas: HTMLCanvasElement)=>unknown} | null)=>{if(node)node.createRenderer=canvas=>new engine.WearableRenderer(canvas)}, "data-style":fit[0],"data-color":fit[1]})}</div>}
      <p role="status">{!fit?"Esta prenda aún necesita un perfil corporal. Puedes elegir otra.":running?message:"Cámara detenida."}</p>
      <Button disabled={!fit} onClick={()=>{setMessage("Preparando la cámara…");setRunning(!running)}}>{running?"Detener cámara":"Iniciar cámara"}</Button>
    </DialogContent>
  </Dialog>
}
