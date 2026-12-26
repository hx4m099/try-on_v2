"use client"
import { useEffect, useState } from "react"
import Link from "next/link"
import { money, type Quote } from "./cart"
import type { Variant } from "./options"
type Order = Quote & {
  id: string
  created: string
  status: string
  tracking: string
  contact: Record<string, string>
}
type Data = {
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
const next: Record<string, string> = {
  Pagado: "En preparación",
  "En preparación": "Enviado",
  Enviado: "Entregado",
}
const date = (iso: string) => new Date(iso).toLocaleDateString("sv-SE", { timeZone: "America/Bogota" })
export function Manage({ mode }: { mode: "mine" | "admin" | "settings" | "dashboard" | "stock" }) {
  const [data, set] = useState<Data>(),
    [message, say] = useState(""),
    [filter, choose] = useState(""),
    [counter, reload] = useState(0),
    [sku, select] = useState("")
  const admin = mode !== "mine"
  useEffect(() => {
    const controller = new AbortController()
    fetch("/api/shop/manage" + (admin ? "?admin=1&view=" + mode : ""), { signal: controller.signal })
      .then((r) => r.json())
      .then((d) => (d.message ? say(d.message) : set(d)))
      .catch(() => {
        if (!controller.signal.aborted) say("No se pudo conectar.")
      })
    return () => controller.abort()
  }, [admin, counter, mode])
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const res = await fetch("/api/shop/manage", {
      method: "POST",
      body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))),
    })
    say((await res.json()).message || "Cambios guardados")
    if (res.ok) reload((n) => n + 1)
  }
  if (!data && admin)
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
  if (!data)
    return (
      <p role="status">
        {message || "Consultando…"} {message && !admin && <Link href="/login">Iniciar sesión</Link>}
      </p>
    )
  const { orders, settings } = data
  const variants = data.variants ?? []
  const products = data.products ?? []
  if (mode === "settings" && !settings) return <p role="status">Las tarifas no están disponibles.</p>
  const product = products?.find((p) => p.sku === sku)
  const paid = orders.filter((o) => Object.hasOwn(next, o.status) || o.status === "Entregado")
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
          <div className="dash-list">
            {orders.slice(0, 4).map((o) => (
              <div key={o.id}>
                <div>
                  #{o.id.slice(0, 8)}
                  <small>{date(o.created)}</small>
                </div>
                <span>
                  {money(o.total)}
                  <small>{o.status}</small>
                </span>
              </div>
            ))}
            {!orders.length && <p className="work-sub">Todavía no hay pedidos registrados.</p>}
          </div>
        </section>
        <section className="work-sheet">
          <h2 className="work-title">Ventas</h2>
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
    <section className={admin && mode !== "admin" ? "shop work-sheet" : "shop grid gap-4 py-5 min-w-0"}>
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
      ) : mode === "stock" ? (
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
      ) : (
        <>
          <label>
            Estado
            <select value={filter} onChange={(e) => choose(e.target.value)}>
              <option value="">Todos</option>
              {[...new Set(orders.map((o) => o.status))].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          {!orders.length && <p>Aún no tienes pedidos.</p>}
          {orders
            .filter((o) => !filter || filter === o.status)
            .map((o) => (
              <article className="rounded-2xl p-5 border grid gap-3 break-words" key={o.id}>
                <strong>
                  {date(o.created)} · {o.status} · {money(o.total)}
                </strong>
                <small>{o.id}</small>
                {o.items.map((i) => (
                  <div key={i.sku}>
                    {i.qty} × {i.name} · {i.color} · {i.size} · {money(i.price * i.qty)}
                    {admin && (
                      <p>
                        Ubicación de prendas ·{" "}
                        {variants.find((v) => v.sku === i.sku)?.inventario_items?.ubicacion}
                      </p>
                    )}
                  </div>
                ))}
                <p>
                  {o.contact.name} · {o.contact.address}, {o.contact.city} · {o.contact.phone}
                </p>
                {o.tracking && <p>Guía de envío · {o.tracking}</p>}
                {admin && next[o.status] && (
                  <form className="grid gap-2 print:hidden" onSubmit={save}>
                    <input type="hidden" name="id" value={o.id} />
                    <input type="hidden" name="status" value={next[o.status]} />
                    <input
                      aria-label="Guía"
                      name="tracking"
                      placeholder="Transportadora y guía"
                      required={o.status === "En preparación"}
                      defaultValue={o.tracking || ""}
                    />
                    <button>Pasar a {next[o.status]}</button>
                  </form>
                )}
                <button
                  className="print:hidden"
                  onClick={(e) => {
                    const a = e.currentTarget.closest("article")!
                    a.classList.add("print-order")
                    window.print()
                    a.classList.remove("print-order")
                  }}
                >
                  Imprimir resumen
                </button>
              </article>
            ))}
        </>
      )}
    </section>
  )
}
