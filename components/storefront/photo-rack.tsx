"use client"

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react"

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
    <rect x="7" y="5" width="18" height="30" rx="4" fill="#55534f"/>
    <rect x="10" y="8" width="12" height="24" rx="2" fill="#aba69e"/>
    <circle cx="16" cy="11" r="1.5" fill="#343330"/>
    <path d="M13 18h10v7H13z" fill="#353432"/>
  </svg>
}

type Fit = NonNullable<Garment["hanger"]>

function Hanger({fit, photo, frame}: {fit: Fit; photo: string; frame:number}) {
  // All coordinates use image width as their unit, including vertical distances.
  const top = .34 - (fit.left[1] + fit.right[1]) / 2
  const [x, neck] = fit.neck
  const y = top + neck
  const angle = Math.cos(frame * Math.PI / 9)
  const span = .9 * Math.max(.1, Math.abs(angle))
  const left = (x - fit.left[0]) * span
  const right = (fit.right[0] - x) * span
  const hook = `M ${x-.036} .021 C ${x-.036} -.02 ${x+.028} -.02 ${x+.028} .018 S ${x} .055 ${x} .072 V ${y}`
  const arms = ` L ${x-left} ${y+left*fit.slope[0]} Q ${x-left-.008} ${y+left*fit.slope[0]+.015} ${x-left+.009} ${y+left*fit.slope[0]+.015} L ${x+right-.009} ${y+right*fit.slope[1]+.015} Q ${x+right+.008} ${y+right*fit.slope[1]+.015} ${x+right} ${y+right*fit.slope[1]} L ${x} ${y}`
  return <svg className="wire-look" viewBox="0 0 1 1.68" aria-hidden="true">
    <g fill="none" stroke="#272626" strokeWidth=".007" strokeLinejoin="round" strokeLinecap="round">
      <path d={hook + arms}/>
      <image data-product-image href={photo} x="0" y={top} width="1" height={fit.height} preserveAspectRatio="none"/>
      <path d={hook}/>
    </g>
    <g className="shoulder-guide" stroke="#C07A4B" strokeWidth=".007" fill="#F2EFE9">
      <path d={`M ${fit.left[0]} ${top+fit.left[1]} L ${x} ${y} L ${fit.right[0]} ${top+fit.right[1]}`} fill="none"/>
      {[fit.left,fit.neck,fit.right].map(([px,py],i)=><circle key={i} cx={px} cy={top+py} r=".014"/>)}
    </g>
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
  const photo = frame && orbit ? "/catalogo/"+product.slug+"/giro/"+String(frame*2).padStart(2,"0")+".webp" : product.rackImage ?? product.images[0]
  return <Link href={publicPath(product.id)} className="rack-garment" draggable={false}
    onPointerEnter={e=>{if(!reduced && e.pointerType==="mouse"){frameBase.current=frame;pose(14)}}}
    onPointerLeave={()=>{if(!gesture.current){setFrame(0);setAngle(0)}}}
    onPointerDown={e=>{gesture.current={x:e.clientX,y:e.clientY};frameBase.current=frame;dragged.current=false}}
    onPointerMove={move} onPointerUp={()=>{gesture.current=null}} onPointerCancel={()=>{gesture.current=null;dragged.current=false}}
    onClickCapture={e=>{if(dragged.current){dragged.current=false;e.preventDefault();e.stopPropagation()}}}>
    <motion.div ref={swing} className="rack-swing" initial={false} whileInView={reduced ? {} : {rotate:[-2.8,2,-.8,0]}} viewport={{once:true,amount:.3}} transition={{duration:.78,delay:index*.08}}>
      <div className="hung-look" style={{"--yaw":angle+"deg"} as CSSProperties}>
        {product.hanger && <Hanger fit={product.hanger} photo={photo} frame={frame}/>}
      </div>
    </motion.div>
    <span className="rack-caption">{product.name}<small>{formatCurrency(product.price)}</small></span>
  </Link>
}

export function PhotoRack() {
  const { products } = useHomeInventory()
  const [debug, setDebug] = useState(false)
  useEffect(() => { setDebug(new URLSearchParams(location.search).get("hombros") === "1") }, [])
  const garments = visibleProducts.filter(p=>p.rack).flatMap(product=>{
    if (!products) return [product]
    const row=products.find(p=>p.id===product.id)
    return row ? [{...product,name:row.nombre,price:row.valor_unitario??product.price}] : []
  })
  return <section id="perchero" data-debug={debug} className="photo-rack" aria-labelledby="rack-title">
    <header><h2 id="rack-title">El <em>perchero.</em></h2><Link className="rack-link" href="/productos?perchero=1">Explorar la sala <ArrowUpRight size={15}/></Link></header>
    <div className="atelier-rail">{[0,2].map(start=><div key={start} className="rail-bay">
      <Bracket/><Bracket end/>{garments.slice(start,start+2).map((product,i)=><RackPiece key={product.id} product={product} index={start+i}/>)}
    </div>)}</div>
  </section>
}
