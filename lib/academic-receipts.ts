import type { Quote } from "@/components/shop/cart"
import type { DispatchStatus, Order, OrderStatus } from "./orders"

export type Receipt = Quote & {
  id: string
  created: string
  status?: OrderStatus
  tracking?: string | null
}
export const receiptsKey = "tryon:academic-receipts"

export function readReceipts(): Receipt[] {
  const entries = JSON.parse(localStorage.getItem(receiptsKey) ?? "[]")
  if (!Array.isArray(entries)) throw new Error("No se pudo leer el historial local.")
  return entries
}

export function saveReceipt(order: Receipt) {
  localStorage.setItem(receiptsKey, JSON.stringify([order, ...readReceipts()].slice(0, 30)))
}

export function simulatedOrders(): Order[] {
  // Ningún dato de contacto del checkout se guarda ni se envía al panel.
  return readReceipts()
    .filter((r) => r.id?.startsWith("DEMO-") && Array.isArray(r.items))
    .map((r) => ({
      ...r,
      source: "demo",
      status: r.status ?? "Pagado",
      tracking: r.tracking ?? null,
      contact: null,
    }))
}

export function updateReceipt(order: Order, status: DispatchStatus, tracking: string) {
  const entries = readReceipts()
  const index = entries.findIndex((item) => item.id === order.id)
  const saved = entries[index]
  if (
    order.source !== "demo" ||
    !saved ||
    (saved.status ?? "Pagado") !== order.status ||
    (saved.tracking ?? "") !== (order.tracking ?? "")
  ) {
    throw new Error("El comprobante cambió. Actualiza los pedidos e inténtalo de nuevo.")
  }
  entries[index] = { ...saved, status, tracking }
  localStorage.setItem(receiptsKey, JSON.stringify(entries))
}
