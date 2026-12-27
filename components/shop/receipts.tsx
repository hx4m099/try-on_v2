"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  ArrowRight,
  Check,
  Copy,
  History,
  Printer,
  ShoppingBag,
  Trash2,
  Package,
  Truck,
  CircleCheck,
  Radio,
  RefreshCw,
} from "lucide-react"
import { demoLines } from "@/lib/demo-shop"
import { money } from "./cart"
import { readReceipts, receiptsKey, type Receipt } from "@/lib/academic-receipts"
import { dispatchSteps, orderReference } from "@/lib/orders"
import { useOrderUpdates } from "./use-order-updates"
import styles from "./receipts.module.css"

function SuccessMark() {
  return (
    <svg
      className={styles.mark}
      viewBox="0 0 100 100"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      aria-hidden
    >
      <circle cx="50" cy="50" r="37" fill="currentColor" fillOpacity=".09" stroke="none" />
      <circle cx="50" cy="50" r="37" pathLength="1" strokeWidth="2" transform="rotate(-90 50 50)" />
      <path d="M34 50.5 45.5 62 67 39" strokeWidth="4" strokeLinejoin="round" pathLength="1" />
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d="M50 6v4" strokeWidth="1.6" transform={`rotate(${i * 30} 50 50)`} />
      ))}
    </svg>
  )
}

const steps = [ShoppingBag, Package, Truck, CircleCheck]

function Tracking({ order }: { order: Receipt }) {
  const current = dispatchSteps.findIndex((step) => step === (order.status ?? "Pagado"))
  const status = current === 0 ? "Recibido" : order.status
  return (
    <section className={styles.tracking} aria-label="Seguimiento simulado">
      <div className={styles.state} role="status" aria-atomic="true">
        <strong>{status}</strong>
        {order.tracking && (
          <span>
            Guía de prueba · <b>{order.tracking}</b>
          </span>
        )}
      </div>
      {current >= 0 && (
        <ol aria-label="Progreso del pedido">
          {dispatchSteps.map((name, index) => {
            const Icon = index < current ? Check : steps[index]
            return (
              <li key={name} aria-current={current === index ? "step" : undefined} data-done={index < current}>
                <span>
                  <Icon aria-hidden size={18} />
                </span>
                {index === 0 ? "Recibido" : name}
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}

function Ticket({ order, detail }: { order: Receipt; detail: boolean }) {
  const reference = orderReference(order.id, true)
  const [copied, setCopied] = useState("")
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(""), 2400)
    return () => clearTimeout(timer)
  }, [copied])
  const subtotal = order.items.reduce((sum, i) => sum + i.qty * i.price, 0)
  const count = order.items.reduce((sum, i) => sum + i.qty, 0)
  return (
    <article className={styles.ticket}>
      <header className={styles.meta}>
        <div>
          <span>Pedido</span> <strong>{reference}</strong>
          <button
            type="button"
            aria-label="Copiar número de pedido"
            title="Copiar número de pedido"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(reference)
                setCopied("Copiado")
              } catch {
                setCopied("Selecciona el número para copiarlo")
              }
            }}
          >
            {copied === "Copiado" ? <Check size={16} /> : <Copy size={16} />}
          </button>
          <small role="status">{copied}</small>
        </div>
        <time dateTime={order.created}>
          {new Date(order.created).toLocaleString("es-CO", {
            timeZone: "America/Bogota",
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "numeric",
            minute: "2-digit",
          })}
        </time>
      </header>
      <Tracking order={order} />
      <div className={styles.body}>
        <div className={styles.products}>
          <h2>
            Tu selección <span>({count})</span>
          </h2>
          {order.items.map((item, index) => {
            const src = demoLines.get(item.sku)?.image
            return (
              <div
                className={styles.line}
                key={item.sku}
                style={{ animationDelay: 300 + Math.min(index, 5) * 65 + "ms" }}
              >
                <div className={styles.photo}>
                  {src ? <Image src={src} alt="" width={160} height={192} unoptimized /> : <ShoppingBag />}
                </div>
                <div>
                  <h3>{item.name}</h3>
                  <p>
                    {item.color} · Talla {item.size}
                  </p>
                  <p>
                    {item.qty} × {money(item.price)}
                  </p>
                </div>
                <strong>{money(item.qty * item.price)}</strong>
              </div>
            )
          })}
        </div>
        <div className={styles.totals}>
          <h2>Resumen</h2>
          <dl>
            <div>
              <dt>Subtotal</dt>
              <dd>{money(subtotal)}</dd>
            </div>
            <div>
              <dt>Envío</dt>
              <dd>{money(order.shipping)}</dd>
            </div>
            {order.discount > 0 && (
              <div>
                <dt>Descuento</dt>
                <dd>− {money(order.discount)}</dd>
              </div>
            )}
            <div className={styles.total}>
              <dt>
                Total <small>COP</small>
              </dt>
              <dd>{money(order.total)}</dd>
            </div>
          </dl>
        </div>
      </div>
      <footer className={styles.foot}>
        <span>
          <i /> {order.id.startsWith("DEMO-") ? "Archivo local" : "Simulación académica"}
        </span>
        {detail ? (
          <button type="button" onClick={() => window.print()}>
            <Printer size={16} />
            Imprimir o guardar PDF
          </button>
        ) : (
          <Link href={"/checkout/confirmacion?pedido=" + encodeURIComponent(order.id)}>
            Ver comprobante <ArrowRight size={16} />
          </Link>
        )}
      </footer>
    </article>
  )
}

type HistoryPage = { orders: Receipt[]; total: number; guest: boolean; topic: string }

export function Receipts({ id }: { id?: string }) {
  const [archive, setArchive] = useState<Receipt[]>([])
  const [page, setPage] = useState<HistoryPage>()
  const [error, setError] = useState(false)
  const [limit, setLimit] = useState(20)
  const current = useRef<AbortController | null>(null)
  const legacy = id?.startsWith("DEMO-")
  const refresh = useCallback(async () => {
    if (legacy) return
    current.current?.abort()
    const request = new AbortController()
    current.current = request
    try {
      const query = id ? "id=" + encodeURIComponent(id) : "limit=" + limit
      const result = await fetch("/api/shop/order?" + query, { cache: "no-store", signal: request.signal })
      if (!result.ok) throw new Error()
      const data: HistoryPage = await result.json()
      if (request.signal.aborted) return
      setPage(data)
      setError(false)
    } catch {
      if (!request.signal.aborted) setError(true)
    }
  }, [id, legacy, limit])
  useEffect(() => {
    const readArchive = () => {
      try {
        setArchive(
          readReceipts().filter(
            (o) => o.id?.startsWith("DEMO-") && Array.isArray(o.items) && (!id || o.id === id),
          ),
        )
      } catch {
        setArchive([])
      }
    }
    readArchive()
    window.addEventListener("storage", readArchive)
    return () => window.removeEventListener("storage", readArchive)
  }, [id])
  useEffect(() => {
    void refresh()
    return () => current.current?.abort()
  }, [refresh])
  const live = useOrderUpdates(page?.topic, refresh)
  const shown = [...(page?.orders ?? []), ...archive]
  const success = Boolean(id && shown.length)
  return (
    <main className={`edition-shell ${styles.page}`}>
      <header className={styles.intro}>
        {success ? <SuccessMark /> : <History size={36} aria-hidden />}
        <h1>{success ? "¡Gracias por tu compra!" : id ? "Tu comprobante" : "Mis pedidos"}</h1>
        <p role="status">
          {!page && !legacy && !error
            ? "Consultando tus pedidos…"
            : shown.length
              ? "Simulación académica sin cobros ni envíos reales."
              : error
                ? ""
                : id
                  ? "No encontramos este pedido. Usa la cuenta o el navegador de la compra."
                  : "Aún no has simulado una compra."}
        </p>
        {page && !error && (
          <div className={styles.sync}>
            <span>
              {live ? <Radio size={16} /> : <RefreshCw size={14} />}
              {live ? "En directo" : "Actualización automática"}
            </span>
            {page.guest ? "Invitado · Conserva las cookies de este navegador." : "Vinculado a tu cuenta"}
          </div>
        )}
        {error && (
          <div role="alert" className={styles.sync}>
            No pudimos actualizar el seguimiento.
            <button type="button" onClick={() => void refresh()}>
              <RefreshCw size={15} />
              Reintentar
            </button>
          </div>
        )}
      </header>
      {shown.map((order) => (
        <Ticket key={order.id} order={order} detail={!!id} />
      ))}
      <nav className={styles.actions} aria-label="Acciones del pedido">
        {!id && page && page.total > page.orders.length && limit < 300 && (
          <button type="button" onClick={() => setLimit((v) => v + 20)}>
            Ver pedidos anteriores
          </button>
        )}
        {id && (
          <Link href="/cuenta/pedidos">
            <History size={17} />
            Mis pedidos
          </Link>
        )}
        <Link className={styles.primary} href="/productos">
          Volver al catálogo <ArrowRight size={18} />
        </Link>
        {!id && !!archive.length && (
          <button
            type="button"
            onClick={() => {
              if (
                window.confirm(
                  "¿Borrar los comprobantes antiguos de este navegador? Se conservarán los pedidos en la nube.",
                )
              ) {
                localStorage.removeItem(receiptsKey)
                setArchive([])
              }
            }}
          >
            <Trash2 size={16} />
            Borrar archivo local
          </button>
        )}
      </nav>
    </main>
  )
}
