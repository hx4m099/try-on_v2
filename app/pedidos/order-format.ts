import type { Order } from "@/lib/orders"

const shortDate = new Intl.DateTimeFormat("es-CO", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "America/Bogota",
})
const time = new Intl.DateTimeFormat("es-CO", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: "America/Bogota",
})
export const dateLabel = (order: Order) => shortDate.format(new Date(order.created))
export const timeLabel = (order: Order) => time.format(new Date(order.created))
export const shortId = (order: Order) =>
  order.source === "demo" ? order.id : "#" + order.id.slice(0, 8).toUpperCase()
export const pieces = (order: Order) => order.items.reduce((n, item) => n + item.qty, 0)

// El archivo no incluye contactos, direcciones ni números de guía.
export function downloadSummary(orders: Order[]) {
  const rows = [
    ["Pedido", "Fecha (Bogotá)", "Origen", "Estado", "Unidades", "Envío COP", "Descuento COP", "Total COP"],
    ...orders.map((o) => [
      o.id,
      dateLabel(o),
      o.source === "demo" ? "Simulación" : "Tienda",
      o.status,
      pieces(o),
      o.shipping,
      o.discount,
      o.total,
    ]),
  ]
  const csv = rows
    .map((row) =>
      row
        .map((value) => {
          const s = String(value).replaceAll('"', '""')
          return '"' + (/^\s*[=+@-]/.test(s) ? "'" : "") + s + '"'
        })
        .join(";"),
    )
    .join("\r\n")
  const link = document.createElement("a")
  link.href = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }))
  link.download = "TryOn-pedidos.csv"
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
