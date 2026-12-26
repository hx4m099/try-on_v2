"use client"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useRef, type ComponentProps } from "react"

export function isWorkspace(pathname: string) {
  return /^\/(dashboard|inventario|categorias|configuracion|pedidos)(\/|$)/.test(pathname)
}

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
    if (!href?.startsWith("/") || href.startsWith("//")) return
    const target = new URL(href, location.href)
    if (target.pathname === location.pathname) return
    // El panel anima su propio contenido. Al entrar desde el menú, abrir por el título
    // sin capturar toda la página anterior ni perder el historial de desplazamiento.
    if (isWorkspace(target.pathname)) {
      if (!target.hash) window.addEventListener(committed, () => {
        if (location.pathname === target.pathname && !location.hash) {
          window.scrollTo({ top: 0, behavior: "instant" })
        }
      }, { once: true })
      return
    }
    if (!document.startViewTransition || document.documentElement.hasAttribute("data-quiet") ||
      matchMedia("(prefers-reduced-motion: reduce)").matches) return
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
