"use client"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, type ComponentProps } from "react"

const committed = "tryon:route-committed"
export function RouteCommit() {
  const pathname = usePathname()
  useEffect(() => { window.dispatchEvent(new Event(committed)) }, [pathname])
  return null
}

// Next handles modified clicks, downloads, external links and prefetching.
export function TransitionLink(props: ComponentProps<typeof Link>) {
  const router = useRouter()
  return <Link {...props} onNavigate={event => {
    const href = typeof props.href === "string" ? props.href : null
    if (!href?.startsWith("/") || href.startsWith("//") || !document.startViewTransition ||
        matchMedia("(prefers-reduced-motion: reduce)").matches ||
        new URL(href, location.href).pathname === location.pathname) return
    event.preventDefault()
    document.startViewTransition(() => new Promise<void>(resolve => {
      const done = () => {
        clearTimeout(timeout)
        window.removeEventListener(committed, done)
        resolve()
      }
      const timeout = setTimeout(done, 650)
      window.addEventListener(committed, done, { once: true })
      router.push(href)
    }))
  }}/>
}
