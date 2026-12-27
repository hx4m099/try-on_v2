"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { receiptsKey, simulatedOrders, updateReceipt } from "@/lib/academic-receipts"
import { useOrderUpdates } from "@/components/shop/use-order-updates"
import { shortId } from "./order-format"
import { validDispatch, type Order, type DispatchStatus, type OrderPage } from "@/lib/orders"

const initialPage: OrderPage = { orders: [], locations: {}, total: 0, missingLocations: false }
const endpoint = "/api/shop/manage?admin=1&view=orders"

export function useOrders() {
  const [shop, setShop] = useState(initialPage)
  const [local, setLocal] = useState<Order[]>([])
  const [localError, setLocalError] = useState(false)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState("")
  const [notice, setNotice] = useState("")
  const controller = useRef<AbortController | null>(null)
  const offset = useRef(0)
  const pending = useRef(false)

  const readLocal = useCallback(() => {
    try {
      setLocal(simulatedOrders())
      setLocalError(false)
    } catch {
      setLocalError(true)
    }
  }, [])

  const load = useCallback(
    async (append = false, silent = false) => {
      if (pending.current) return
      controller.current?.abort()
      const request = new AbortController()
      controller.current = request
      if (!silent) setLoading(true)
      setError("")
      if (!append) readLocal()
      const start = append ? offset.current : 0
      const limit = silent ? Math.max(80, offset.current) : 80
      try {
        const result = await fetch(endpoint + "&offset=" + start + "&limit=" + limit, {
          signal: request.signal,
          cache: "no-store",
        })
        if (result.status === 401 || result.status === 403) {
          window.location.replace("/")
          return
        }
        if (!result.ok) throw new Error()
        const page: OrderPage = await result.json()
        if (request.signal.aborted) return
        offset.current = start + page.orders.length
        setShop((old) => {
          if (!append) return page
          const merged = new Map(old.orders.map((o) => [o.id, o]))
          page.orders.forEach((o) => merged.set(o.id, o))
          return {
            ...page,
            orders: [...merged.values()],
            locations: { ...old.locations, ...page.locations },
            missingLocations: old.missingLocations || page.missingLocations,
          }
        })
      } catch {
        if (!request.signal.aborted) setError("No se pudieron actualizar los pedidos de la tienda.")
      } finally {
        if (!request.signal.aborted) setLoading(false)
      }
    },
    [readLocal],
  )

  useEffect(() => {
    void load()
    const sync = (event: StorageEvent) => {
      if (event.key === receiptsKey || event.key === null) readLocal()
    }
    window.addEventListener("storage", sync)
    return () => {
      window.removeEventListener("storage", sync)
      controller.current?.abort()
    }
  }, [load, readLocal])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(""), 4000)
    return () => window.clearTimeout(timer)
  }, [notice])

  useOrderUpdates(shop.topic, () => {
    if (!pending.current && !loading && offset.current <= 400) void load(false, true)
  })

  const update = useCallback(
    async (order: Order, status: DispatchStatus, tracking: string) => {
      if (pending.current || loading) return
      if (!validDispatch(order.status, status, tracking)) throw new Error("Revisa el estado y la guía.")
      controller.current?.abort()
      pending.current = true
      setSaving(order.id)
      setNotice("")
      try {
        if (order.source === "demo" && order.id.startsWith("DEMO-")) {
          updateReceipt(order, status, tracking)
          readLocal()
        } else {
          const res = await fetch("/api/shop/manage", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              id: order.id,
              from: order.status,
              previousTracking: order.tracking,
              status,
              tracking,
            }),
          })
          if (res.status === 401 || res.status === 403) {
            window.location.replace("/")
            return
          }
          if (res.status === 409) throw new Error("El pedido cambió. Actualiza la lista antes de continuar.")
          if (!res.ok) throw new Error("No se pudo guardar el pedido. Vuelve a intentarlo.")
          const { order: saved } = await res.json()
          setShop((old) => ({
            ...old,
            orders: old.orders.map((o) => (o.id === order.id ? { ...o, ...saved } : o)),
          }))
        }
        const action = order.status === status ? "Guía actualizada" : status
        setNotice(shortId(order) + " · " + action)
      } finally {
        pending.current = false
        setSaving("")
      }
    },
    [readLocal, loading],
  )

  const orders = useMemo(() => [...shop.orders, ...local], [shop.orders, local])
  return {
    orders,
    shop,
    localError,
    demoCount: orders.filter((o) => o.source === "demo").length,
    error,
    loading,
    saving,
    notice,
    load,
    update,
  }
}
