"use client"

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react"
import Image from "next/image"
import { motion } from "framer-motion"
import { ArrowUpRight } from "lucide-react"
import { useHomeInventory } from "@/components/virtual-try-on/home-inventory"
import { publicPath, visibleProducts } from "@/lib/assortment"
import { formatCurrency } from "@/components/virtual-try-on/types"
import { TransitionLink as Link } from "./transition-link"
import { useReducedMotion } from "./use-reduced-motion"

type Garment = typeof visibleProducts[number]
function Bracket({ end }: { end?: boolean }) {
  return <svg className={"rail-bracket " + (end ? "end" : "")} viewBox="0 0 36 42" aria-hidden>
    <ellipse cx="11" cy="10" rx="9" ry="7" fill="#85817c" stroke="#383635"/>
    <circle cx="7" cy="9" r="1" fill="#262422"/><circle cx="15" cy="10" r="1" fill="#262422"/>
    <path d="M11 11 24 27" fill="none" stroke="#494644" strokeWidth="6" strokeLinecap="round"/>
    <path d="m11 9 13 15" fill="none" stroke="#d4cec4" strokeWidth="2"/>
  </svg>
}

function Hanger() {
  return <svg className="hanger" viewBox="0 0 180 54" aria-hidden>
    <path d="M83 9c0-9 15-10 15-1 0 7-8 7-8 14v5" fill="none" stroke="#48433f" strokeWidth="2.3" strokeLinecap="round" vectorEffect="non-scaling-stroke"/>
    <path d="M85 24q5-3 10 0l76 23q6 3 4 6-1 2-7 1L99 40q-9-3-18 0L12 54q-6 1-7-2-2-3 5-6Z" fill="#aa7351" stroke="#704931" strokeWidth="1.1"/>
    <path d="m14 48 66-21q10-4 20 0l66 21" fill="none" stroke="#deb48c" strokeWidth="1.6"/>
  </svg>
}

function RackPiece({ product, index }: { product: Garment; index:number }) {
  const reduced = useReducedMotion()
  const gesture = useRef<{x:number;y:number}|null>(null)
  const dragged = useRef(false)
  const [angle, setAngle] = useState(0)
  const [frame, setFrame] = useState(0)
  const swing = useRef<HTMLDivElement>(null)
  const frameBase = useRef(0)
  const orbit = Boolean(product.spin)
  useEffect(()=>{
    if(reduced || !swing.current)return
    let disposed=false
    let tween: {kill:()=>void}|undefined
    const watch=new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting)return
      watch.disconnect()
      import("gsap").then(({gsap})=>{
        if(disposed || gesture.current)return
        const pose={value:0}
        tween=gsap.to(pose,{value:orbit?2:9,duration:.36,repeat:1,yoyo:true,delay:index*.075,
          onUpdate:()=>{if(gesture.current){tween?.kill();return} if(orbit)setFrame(Math.round(pose.value));else setAngle(pose.value)}
        })
      }).catch(()=>{})
    },{threshold:.35})
    watch.observe(swing.current)
    return ()=>{disposed=true;tween?.kill();watch.disconnect()}
  },[orbit,index,reduced])
  const wrap = (n:number) => ((n%18)+18)%18
  const pose = (dx:number) => {
    if (orbit) setFrame(wrap(frameBase.current + Math.round(dx/12)))
    else setAngle(Math.max(-16,Math.min(16,dx*.18)))
  }
  const move = (event:PointerEvent<HTMLAnchorElement>) => {
    if (!gesture.current) return
    const dx = event.clientX - gesture.current.x
    if (!dragged.current && Math.abs(dx) > 7 && Math.abs(dx) > Math.abs(event.clientY - gesture.current.y)) {
      dragged.current = true
      event.currentTarget.setPointerCapture(event.pointerId)
    }
    if (dragged.current) pose(dx)
  }
  const shoulder = product.slug === "chaqueta-denim" ? 79 : product.slug === "buzo-oversize-piedra" ? 75 : product.slug === "sueter-trenzado" ? 83 : 72
  const photo = frame && orbit ? "/catalogo/"+product.slug+"/giro/"+String(frame*2).padStart(2,"0")+".webp" : product.rackImage ?? product.images[0]
  return <Link href={publicPath(product.id)} className="rack-garment" draggable={false}
    style={{"--shoulders":shoulder+"%","--overlap":(orbit ? 19 : 15)+"%"} as CSSProperties}
    onPointerEnter={e=>{if(!reduced && e.pointerType==="mouse"){frameBase.current=frame;pose(14)}}}
    onPointerLeave={()=>{if(!gesture.current){setFrame(0);setAngle(0)}}}
    onPointerDown={e=>{gesture.current={x:e.clientX,y:e.clientY};frameBase.current=frame;dragged.current=false}}
    onPointerMove={move} onPointerUp={()=>{gesture.current=null}} onPointerCancel={()=>{gesture.current=null;dragged.current=false}}
    onClickCapture={e=>{if(dragged.current){dragged.current=false;e.preventDefault();e.stopPropagation()}}}>
    <motion.div ref={swing} className="rack-swing" initial={false} whileInView={reduced ? {} : {rotate:[-2.8,2,-.8,0]}} viewport={{once:true,amount:.3}} transition={{duration:.78,delay:index*.08}}>
      <div className="hung-look" style={{"--yaw":angle+"deg"} as CSSProperties}>
        <Hanger/><div className="hanging-photo"><Image unoptimized width={540} height={620} data-product-image src={photo} alt="" loading="lazy" draggable={false}/></div>
      </div>
    </motion.div>
    <span className="rack-caption">{product.name}<small>{formatCurrency(product.price)}</small></span>
  </Link>
}

export function PhotoRack() {
  const { products } = useHomeInventory()
  const garments = visibleProducts.filter(p=>p.rack).flatMap(product=>{
    if (!products) return [product]
    const row=products.find(p=>p.id===product.id)
    return row ? [{...product,name:row.nombre,price:row.valor_unitario??product.price}] : []
  })
  return <section id="perchero" className="photo-rack" aria-labelledby="rack-title">
    <header><h2 id="rack-title">El perchero.</h2><Link className="rack-link" href="/productos?perchero=1">Explorar la sala <ArrowUpRight size={15}/></Link></header>
    <div className="atelier-rail">{[0,2].map(start=><div key={start} className="rail-bay">
      <Bracket/><Bracket end/>{garments.slice(start,start+2).map((product,i)=><RackPiece key={product.id} product={product} index={start+i}/>)}
    </div>)}</div>
  </section>
}
