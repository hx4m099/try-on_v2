"use client"
import { useEffect, useRef, useState } from "react"
import { brandTrace } from "./brand-trace"
import { compactFrame, decodeFrame } from "./orbit-images"

const sessionKey = "tryon.studio.entry"
export function StudioEntry({frames}:{frames:string[]}) {
  const screen=useRef<HTMLDivElement>(null)
  const [active,setActive]=useState(false)
  const [loaded,setLoaded]=useState(0)
  useEffect(()=>{
    try { if (sessionStorage.getItem(sessionKey)) return } catch { return }
    setActive(true)
  },[])
  useEffect(()=>{
    if(!active || !screen.current) return
    const panel=screen.current
    try { sessionStorage.setItem(sessionKey,"1") } catch {}
    const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches
    let live=true
    let closing=false
    const started=performance.now()
    const timers:number[]=[]
    const animations:Animation[]=[]
    const later=(fn:()=>void,ms:number)=>timers.push(window.setTimeout(fn,ms))
    const finish=()=>{ if(live) setActive(false) }
    const close=()=>{
      if(!live || closing)return
      closing=true
      if(reduced){animations.push(panel.animate([{opacity:1},{opacity:0}],{duration:160,fill:"forwards"}));later(finish,160);return}
      const mark=panel.querySelector<HTMLElement>(".entry-mark")!
      const nav=document.querySelector(".fixed-navbar a[aria-label=TryOn] img")
      if(nav){
        const a=mark.getBoundingClientRect(), b=nav.getBoundingClientRect()
        const x=b.left+b.width/2-a.left-a.width/2,y=b.top+b.height/2-a.top-a.height/2
        animations.push(mark.animate([{transform:"none"},{transform:"translate("+x+"px,"+y+"px) scale("+b.width/a.width+")",opacity:0}],{duration:470,easing:"cubic-bezier(.4,0,.2,1)",fill:"forwards"}))
      }
      panel.dataset.closing="true"
      later(finish,480)
    }
    later(finish,1800)
    later(close,1260)
    const skip=()=>finish()
    window.addEventListener("pointerdown",skip,{capture:true,once:true})
    window.addEventListener("keydown",skip,{capture:true,once:true})
    const step=matchMedia("(max-width:700px)").matches?2:1
    let completed=0
    for (let i=0;i<3;i++) {
      decodeFrame(compactFrame(frames[i*step])).then(()=>{
        if(!live || closing)return
        completed++
        setLoaded(completed)
        if(completed===3)later(close,Math.max(0,320-(performance.now()-started)))
      }).catch(close)
    }
    return ()=>{live=false;timers.forEach(clearTimeout);animations.forEach(a=>a.cancel());window.removeEventListener("pointerdown",skip,true);window.removeEventListener("keydown",skip,true)}
  },[active,frames])
  if(!active) return null
  return <div className="studio-entry" ref={screen} aria-hidden>
    <div className="entry-box"><div className="entry-doors"><i/><i/></div>
      <div className="entry-mark"><svg viewBox="17 21 146 137"><path d={brandTrace} pathLength="1"/></svg></div>
      <strong>TryOn</strong><div className="entry-progress"><i style={{transform:"scaleX("+loaded/3+")"}}/></div>
    </div>
  </div>
}
