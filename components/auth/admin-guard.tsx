"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"
import { apiFetch } from "@/lib/api-client"
import { Button } from "@/components/ui/button"

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [authorized, setAuthorized] = useState(false)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const request = new AbortController()
    apiFetch<{ data: { role: string } | null }>("/api/auth/me", { signal: request.signal })
      .then(({ data }) => {
        if (request.signal.aborted) return
        if (data?.role === "admin") setAuthorized(true)
        else router.replace("/")
      })
      .catch(() => { if (!request.signal.aborted) setFailed(true) })
    return () => request.abort()
  }, [router, attempt])

  if (authorized) return <>{children}</>
  return <div className="grid min-h-screen place-content-center justify-items-center gap-4">
    {failed ? <>
      <p role="alert">No pudimos verificar tu sesión.</p>
      <Button onClick={() => { setFailed(false); setAttempt(n => n + 1) }}>Reintentar</Button>
    </> : <>
      <Loader2 className="size-8 animate-spin motion-reduce:animate-none" aria-hidden />
      <p role="status">Verificando permisos…</p>
    </>}
  </div>
}
