"use client"

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { apiFetch } from "@/lib/api-client"

type Product = {
  id: string
  sku: string | null
  nombre: string
  estado: string
  destacado?: boolean
  valor_unitario: number | null
  categorias?: { id: string; nombre: string }
  metadata?: { material?: string; image_url?: string; wearable_id?: string; wearable_glb?: string; gallery?: string[] }
}

const Inventory = createContext<{ products: Product[] | null; failed: boolean; retry: () => void }>({
  products: null, failed: false, retry: () => {},
})

export function HomeInventory({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    const request = new AbortController()
    const timeout = window.setTimeout(() => request.abort(), 15000)
    apiFetch<{data: Product[]}>("/api/products", { signal: request.signal })
      .then(({ data }) => {
        if (!Array.isArray(data)) throw new Error("Inventario no disponible")
        if (active) setProducts(data)
      })
      .catch(() => { if (active) setFailed(true) })
      .finally(() => clearTimeout(timeout))
    return () => { active = false; clearTimeout(timeout); request.abort() }
  }, [attempt])
  const retry = () => { setFailed(false); setAttempt(value => value + 1) }
  return <Inventory.Provider value={{ products, failed, retry }}>{children}</Inventory.Provider>
}

export const useHomeInventory = () => useContext(Inventory)
