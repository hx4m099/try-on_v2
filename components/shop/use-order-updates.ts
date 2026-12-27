"use client"

import { useEffect, useRef, useState } from "react"

// El aviso solo invalida la vista. Los datos siempre se solicitan a Next.js con la sesión actual.
export function useOrderUpdates(topic: string | undefined, refresh: () => void) {
  const latest = useRef(refresh)
  const [live, setLive] = useState(false)
  useEffect(() => {
    latest.current = refresh
  }, [refresh])

  useEffect(() => {
    if (!topic) return
    let closed = false
    let connected = false
    let unsubscribe: (() => void) | undefined
    let timer: ReturnType<typeof setTimeout>
    let queued: ReturnType<typeof setTimeout>

    const poll = () => {
      clearTimeout(timer)
      timer = setTimeout(
        () => {
          if (!document.hidden && navigator.onLine) latest.current()
          poll()
        },
        connected ? 60000 : 8000,
      )
    }
    const sync = () => {
      if (closed || document.hidden) return
      clearTimeout(queued)
      queued = setTimeout(() => latest.current(), 250)
      poll()
    }
    const connection = (open: boolean) => {
      if (closed) return
      connected = open
      setLive(open)
      if (open) sync()
      else poll()
    }
    poll()
    if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      void import("@/lib/supabase/client")
        .then(({ supabase }) => {
          if (closed) return
          const channel = supabase
            .channel(topic)
            .on("broadcast", { event: "changed" }, sync)
            .subscribe((state) => connection(state === "SUBSCRIBED"))
          unsubscribe = () => {
            void supabase.removeChannel(channel)
          }
        })
        .catch(() => connection(false))
    }
    document.addEventListener("visibilitychange", sync)
    window.addEventListener("online", sync)
    window.addEventListener("pageshow", sync)
    return () => {
      closed = true
      clearTimeout(timer)
      clearTimeout(queued)
      document.removeEventListener("visibilitychange", sync)
      window.removeEventListener("online", sync)
      window.removeEventListener("pageshow", sync)
      unsubscribe?.()
    }
  }, [topic])

  return Boolean(topic) && live
}
