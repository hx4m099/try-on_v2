"use client"
import { useEffect, useState } from "react"
import Link from "next/link"
import { money, type Quote } from "./cart"
import { useOrderUpdates } from "./use-order-updates"
import { countsAsSale, orderReference, type OrderStatus } from "@/lib/orders"
import type { Variant } from "./options"
type Order = Quote & {
  source: "shop" | "demo"
  id: string
  created: string
  status: OrderStatus
  tracking: string
  contact: Record<string, string>
}
type Data = {
  topic?: string
  orders: Order[]
  variants: (Variant & {
    product: string
    reserved: number
    inventory: string
    inventario_items?: { ubicacion: string }
  })[]
  settings: { standard: number; express: number; shipping: string }
  products: {
    sku: string
    nombre: string
    inventario_items: { id: string; ubicacion: string; cantidad: number }[]
  }[]
}
const date = (iso: string) => new Date(iso).toLocaleDateString("sv-SE", { timeZone: "America/Bogota" })
export function Manage({ mode }: { mode: "settings" | "dashboard" | "stock" }) {
  const [data, set] = useState<Data>(),
    [message, say] = useState(""),
    [filter, choose] = useState(""),
    [counter, reload] = useState(0),
    [sku, select] = useState("")
  useOrderUpdates(mode === "dashboard" ? data?.topic : undefined, () => reload((n) => n + 1))
  useEffect(() => {
    const controller = new AbortController()
    fetch("/api/shop/manage?admin=1&view=" + mode, { signal: controller.signal })
      .then((r) => r.json())
      .then((d) => {
        if (controller.signal.aborted) return
        if (d.message) say(d.message)
        else {
          set(d)
          if (mode === "dashboard") say("")
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) say("No se pudo conectar.")
      })
    return () => controller.abort()
  }, [counter, mode])
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const res = await fetch("/api/shop/manage", {
      method: "POST",
      body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))),
    })
    say((await res.json()).message || "Cambios guardados")
    if (res.ok) reload((n) => n + 1)
  }
  if (!data)
    return (
      <div className="work-sub" role="status">
        {message || "Consultando la tienda…"}{" "}
        {message && (
          <button
            className="underline"
            onClick={() => {
              say("")
              reload((n) => n + 1)
            }}
          >
            Reintentar
          </button>
        )}
      </div>
    )
  const { orders, settings } = data
  const variants = data.variants ?? []
  const products = data.products ?? []
  if (mode === "settings" && !settings) return <p role="status">Las tarifas no están disponibles.</p>
  const product = products?.find((p) => p.sku === sku)
  const paid = orders.filter(countsAsSale)
  const sales = (days: number) =>
    money(
      paid
        .filter((o) => date(o.created).startsWith(date(new Date().toISOString()).slice(0, days)))
        .reduce((s, o) => s + o.total, 0),
    )
  const top = new Map<string, number>()
  paid.forEach((o) => o.items.forEach((i) => top.set(i.name, (top.get(i.name) || 0) + i.qty)))
  const low = variants?.filter((v) => Number(v.stock) - v.reserved < 5) ?? []
  const selected = variants?.find((v) => v.sku === filter)
  if (mode === "dashboard")
    return (
      <div className="dash-insights">
        <section className="work-sheet">
          <div className="work-row">
            <h2 className="work-title">Pedidos recientes</h2>
            <Link href="/pedidos" className="work-sub underline">
              Ver pedidos
            </Link>
          </div>
          {message && (
            <p role="alert" className="work-sub">
              {message}
            </p>
          )}
          <div className="dash-list">
            {orders.slice(0, 4).map((o) => (
              <div key={o.id}>
                <div>
                  {orderReference(o.id, o.source === "demo")}
                  <small>
                    {o.source === "demo" && "Prueba · "}
                    {date(o.created)}
                  </small>
                </div>
                <span>
                  {money(o.total)}
                  <small>{o.source === "demo" && o.status === "Pagado" ? "Por preparar" : o.status}</small>
                </span>
              </div>
            ))}
            {!orders.length && <p className="work-sub">Todavía no hay pedidos registrados.</p>}
          </div>
        </section>
        <section className="work-sheet">
          <h2 className="work-title">Ventas</h2>
          {orders.some((o) => o.source === "demo") && (
            <p className="work-sub">Las simulaciones no suman ingresos.</p>
          )}
          <div className="dash-list">
            <div>
              Hoy <b>{sales(10)}</b>
            </div>
            <div>
              Este mes <b>{sales(7)}</b>
            </div>
          </div>
          <p className="work-sub mt-5">Más vendidos</p>
          <div className="dash-list">
            {[...top]
              .sort((a, b) => b[1] - a[1])
              .slice(0, 3)
              .map(([name, qty]) => (
                <div key={name}>
                  {name}
                  <b>× {qty}</b>
                </div>
              ))}
            {!top.size && <p className="work-sub">Sin ventas registradas.</p>}
          </div>
          <details className="mt-5 text-sm">
            <summary>Variantes con stock bajo · {low.length}</summary>
            {low.map((v) => (
              <p key={v.sku}>
                {v.sku} · {Number(v.stock) - v.reserved}
              </p>
            ))}
          </details>
        </section>
      </div>
    )
  return (
    <section className="shop work-sheet">
      {message && (
        <p role="status" className="mb-3">
          {message}
        </p>
      )}
      {mode === "settings" && settings ? (
        <form className="grid gap-3" onSubmit={save}>
          <h2 className="work-title">Envíos y devoluciones</h2>
          <label>
            Texto público
            <textarea required name="shipping" defaultValue={settings.shipping} />
          </label>
          <label>
            Estándar COP
            <input type="number" name="standard" defaultValue={settings.standard} />
          </label>
          <label>
            Exprés COP
            <input type="number" name="express" defaultValue={settings.express} />
          </label>
          <button>Guardar tarifas</button>
        </form>
      ) : (
        <details>
          <summary>Stock por variante · {low.length} alertas</summary>
          <form key={filter} onSubmit={save} className="grid md:grid-cols-2 gap-3 py-4">
            <label>
              Producto
              <select
                name="product"
                required
                value={sku}
                onChange={(e) => {
                  select(e.target.value)
                  choose("")
                }}
              >
                <option value="">Elige producto</option>
                {products
                  ?.filter((p) => p.sku)
                  .map((p) => (
                    <option key={p.sku} value={p.sku}>
                      {p.nombre}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Variante
              <select value={filter} onChange={(e) => choose(e.target.value)}>
                <option value="">Crear variante</option>
                {variants
                  ?.filter((v) => v.product === sku)
                  .map((v) => (
                    <option key={v.sku}>{v.sku}</option>
                  ))}
              </select>
            </label>
            <label>
              SKU
              <input required name="sku" readOnly={!!selected} defaultValue={selected?.sku} />
            </label>
            <label>
              Talla
              <input required name="size" readOnly={!!selected} defaultValue={selected?.size} />
            </label>
            <label>
              Color
              <input required name="color" readOnly={!!selected} defaultValue={selected?.color} />
            </label>
            <label>
              Hexadecimal
              <input required name="hex" defaultValue={selected?.hex || "#0b0b0c"} />
            </label>
            <label>
              Bodega
              <select required name="inventory" defaultValue={selected?.inventory || ""}>
                <option value="">Elige ubicación</option>
                {product?.inventario_items.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.ubicacion} · {i.cantidad} físicas
                  </option>
                ))}
              </select>
            </label>
            <label>
              Asignadas (incluye {selected?.reserved || 0} reservadas)
              <input
                type="number"
                name="stock"
                required
                min={selected?.reserved || 0}
                defaultValue={selected?.stock ?? 0}
              />
            </label>
            <button>Guardar variante</button>
          </form>
        </details>
      )}
    </section>
  )
}
