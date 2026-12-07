"use client"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useRef, type ComponentProps } from "react"

const committed="tryon:route-committed"
export function RouteCommit(){
  const pathname=usePathname()
  useEffect(()=>{window.dispatchEvent(new Event(committed))},[pathname])
  return null
}

export function TransitionLink(props:ComponentProps<typeof Link>){
  const router=useRouter()
  const anchor=useRef<HTMLAnchorElement>(null)
  return <Link {...props} ref={anchor} onNavigate={event=>{
    const href=typeof props.href==="string"?props.href:null
    if(!href?.startsWith("/") || href.startsWith("//") || !document.startViewTransition ||
      matchMedia("(prefers-reduced-motion: reduce)").matches || new URL(href,location.href).pathname===location.pathname)return
    event.preventDefault()
    const source=anchor.current?.querySelector<HTMLElement>("[data-product-image]")
    if(source)source.style.viewTransitionName="tryon-product"
    const transition=document.startViewTransition(()=>new Promise<void>(resolve=>{
      let observer:MutationObserver|undefined
      const finish=()=>{
        clearTimeout(timeout);observer?.disconnect();window.removeEventListener(committed,ready);resolve()
      }
      const ready=()=>{
        if(!source){finish();return}
        const target=document.querySelector<HTMLImageElement>("[data-product-cover]")
        if(target){observer?.disconnect();target.decode().then(finish,finish);return}
        if(!observer){observer=new MutationObserver(ready);observer.observe(document.body,{childList:true,subtree:true})}
      }
      const timeout=setTimeout(finish,850)
      window.addEventListener(committed,ready,{once:true});router.push(href)
    }))
    transition.finished.finally(()=>{if(source)source.style.removeProperty("view-transition-name")}).catch(()=>{})
  }}/>
}
