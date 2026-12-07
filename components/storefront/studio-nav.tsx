"use client"
import { useEffect, useState } from "react"

const sections=[["perchero","Perchero"],["coleccion","Colección"],["buzo-piedra","Buzo piedra"],["guia-camara","Probador"]]
export function StudioNav(){
  const [active,setActive]=useState("")
  useEffect(()=>{
    const anchors=sections.map(([id])=>document.getElementById(id))
    let raf=0
    const update=()=>{
      raf=0
      const line=Math.min(innerHeight*.42,280)
      const current=anchors.findLast(node=>node && node.getBoundingClientRect().top<=line)
      setActive(current?.id??"")
    }
    const queue=()=>{if(!raf)raf=requestAnimationFrame(update)}
    update();window.addEventListener("scroll",queue,{passive:true});window.addEventListener("resize",queue)
    return ()=>{cancelAnimationFrame(raf);window.removeEventListener("scroll",queue);window.removeEventListener("resize",queue)}
  },[])
  return <nav aria-label="Secciones del estudio" className="studio-nav">{sections.map(([id,label])=>
    <a key={id} href={"#"+id} aria-current={active===id?"location":undefined}>{label}</a>)}</nav>
}
