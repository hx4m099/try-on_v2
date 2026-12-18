"use client"

import { useEffect, useRef } from "react"
import type { MotionValue } from "framer-motion"
import { compactFrame, decodeFrame } from "./orbit-images"
import { useReducedMotion } from "./use-reduced-motion"

type Props = { image:string; alt:string; frames:string[]; priority?:boolean; onAngle?:(angle:number)=>void; progress?:MotionValue<number> }

export function Product360({image,alt,frames,priority=false,onAngle,progress}:Props) {
  const root=useRef<HTMLDivElement>(null)
  const canvas=useRef<HTMLCanvasElement>(null)
  const reduced=useReducedMotion()
  useEffect(()=>{
    const node=root.current, surface=canvas.current
    if(!node || !surface || frames.length<2)return
    const ctx=surface.getContext("2d")
    if(!ctx)return
    const small=matchMedia("(max-width:700px)").matches
    const stride=small?2:1, count=Math.ceil(frames.length/stride)
    node.setAttribute("aria-valuemax",String((count-1)*stride*360/frames.length))
    surface.width=small?420:640
    surface.height=surface.width*1.2
    let visible=false,live=true,current=0,target=0,offset=0,tick=0,lastTime=0,requested=-1,version=0
    let drag:{x:number;start:number}|null=null
    let auto:ReturnType<typeof setInterval>|undefined
    const wrap=(value:number)=>((value%count)+count)%count
    const path=(position:number)=>compactFrame(frames[wrap(position)*stride])
    const draw=(position:number)=>{
      const index=wrap(position)
      if(index===requested)return
      requested=index
      const ticket=++version
      const direction=target>=current?1:-1
      decodeFrame(path(index)).then(bitmap=>{
        if(!live || !visible || ticket!==version)return
        ctx.clearRect(0,0,surface.width,surface.height)
        ctx.drawImage(bitmap,0,0,surface.width,surface.height)
        node.dataset.painted=String(index!==0)
        surface.dataset.frame=String(index*stride)
        onAngle?.(Math.round(index*stride*360/frames.length))
        node.setAttribute("aria-valuenow",String(index*stride*360/frames.length))
        void decodeFrame(path(index+direction)).catch(()=>{})
      }).catch(()=>{if(live && ticket===version)requested=-1})
    }
    const animate=(now:number)=>{
      tick=0
      if(!visible || document.hidden)return
      const dt=Math.min(50,now-lastTime||16)
      lastTime=now
      current+= (target-current)*(reduced?1:1-Math.exp(-dt/60))
      if(Math.abs(target-current)<.025)current=target
      draw(Math.round(current))
      if(current!==target)tick=requestAnimationFrame(animate)
    }
    const schedule=()=>{if(visible && !tick)tick=requestAnimationFrame(animate)}
    const scroll=(v:number)=>{if(!reduced && !drag){target=v*count+offset;schedule()}}
    const off=progress?.on("change",scroll)
    const observer=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting
      clearInterval(auto)
      if(visible) {
        if(progress && !reduced)scroll(progress.get())
        schedule()
        if(!progress && !reduced && !small)auto=setInterval(()=>{
          if(!drag && !document.hidden && document.activeElement!==node){target++;schedule()}
        },220)
      }
    })
    observer.observe(node)
    const down=(e:PointerEvent)=>{
      if(e.button!==0)return
      drag={x:e.clientX,start:current};node.setPointerCapture(e.pointerId)
    }
    const move=(e:PointerEvent)=>{
      if(!drag)return
      target=drag.start+(drag.x-e.clientX)/(small?13:10)
      schedule()
    }
    const release=()=>{if(drag){target=Math.round(target);offset=target-(progress?.get()??0)*count;drag=null;schedule()}}
    const key=(e:KeyboardEvent)=>{
      if(!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return
      e.preventDefault()
      target=e.key==="Home"?0:e.key==="End"?count-1:Math.round(target)+(e.key==="ArrowRight"?1:-1)
      offset=target-(progress?.get()??0)*count
      schedule()
    }
    const resume=()=>{if(!document.hidden)schedule()}
    node.addEventListener("pointerdown",down);node.addEventListener("pointermove",move)
    node.addEventListener("lostpointercapture",release);node.addEventListener("keydown",key)
    document.addEventListener("visibilitychange",resume)
    return ()=>{
      live=false;off?.();observer.disconnect();cancelAnimationFrame(tick);clearInterval(auto)
      node.removeEventListener("pointerdown",down);node.removeEventListener("pointermove",move)
      node.removeEventListener("lostpointercapture",release);node.removeEventListener("keydown",key)
      document.removeEventListener("visibilitychange",resume)
    }
  },[frames,progress,reduced,onAngle])
  return <div ref={root} className="hero-photo orbit-stage" data-interactive={frames.length>1}
    role="slider" tabIndex={0} aria-label={alt+". Arrastra o usa las flechas para girar."}
    aria-valuemin={0} aria-valuemax={360-360/frames.length} aria-valuenow={0}>
    <div className="orbit-plane"><picture><source media="(max-width:700px)" srcSet={compactFrame(image)}/>
      <img src={image} alt="" width={1600} height={1920} loading={priority?"eager":"lazy"} fetchPriority={priority?"high":"auto"} draggable={false}/>
    </picture><canvas ref={canvas} aria-hidden/></div>
  </div>
}
