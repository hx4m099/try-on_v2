import type { Quote } from "@/components/shop/cart"

export const orderStates = [
  "Pendiente de pago",
  "Pagado",
  "En preparación",
  "Enviado",
  "Entregado",
  "Cancelado",
  "Reembolsado",
] as const
export type OrderStatus = (typeof orderStates)[number]
export type DispatchStatus = "En preparación" | "Enviado" | "Entregado"
export type Order = Quote & {
  id: string
  created: string
  contact: Record<string, string> | null
  status: OrderStatus
  tracking: string | null
  source: "shop" | "demo"
}
export type OrderPage = {
  orders: Order[]
  total: number
  locations: Record<string, string>
  missingLocations: boolean
}

export const dispatchSteps = ["Pagado", "En preparación", "Enviado", "Entregado"] as const
export const priorStatus: Record<DispatchStatus, OrderStatus> = {
  "En preparación": "Pagado",
  Enviado: "En preparación",
  Entregado: "Enviado",
}

export function nextStatus(status: OrderStatus): DispatchStatus | undefined {
  if (status === "Pagado") return "En preparación"
  if (status === "En preparación") return "Enviado"
  if (status === "Enviado") return "Entregado"
}

export function validDispatch(from: OrderStatus, to: OrderStatus, tracking: string) {
  const editing = from === to && (from === "En preparación" || from === "Enviado")
  if (!editing && nextStatus(from) !== to) return false
  return tracking.length <= 120 && (to === "En preparación" || Boolean(tracking.trim()))
}

export function searchText(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/#/g, "")
    .trim()
}

export function searchableOrder(order: Order) {
  return searchText(
    [
      order.id,
      order.tracking,
      order.contact?.name,
      order.contact?.city,
      order.contact?.email,
      ...order.items.flatMap((line) => [line.name, line.sku, line.color]),
    ].join(" "),
  )
}

export const orderSorts = ["Más recientes", "Más antiguos", "Mayor importe", "Menor importe"] as const
export type OrderSort = (typeof orderSorts)[number]

export function compareOrders(a: Order, b: Order, sort: OrderSort) {
  if (sort === "Mayor importe" && b.total !== a.total) return b.total - a.total
  if (sort === "Menor importe" && b.total !== a.total) return a.total - b.total
  const diff = Date.parse(b.created) - Date.parse(a.created)
  return sort === "Más antiguos" ? -diff : diff
}
