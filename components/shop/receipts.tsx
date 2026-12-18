"use client"

import { useEffect, useState } from "react"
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
} from "lucide-react"
import { demoLines } from "@/lib/demo-shop"
import { money, type Quote } from "./cart"
import styles from "./receipts.module.css"

type Receipt = Quote & { id: string; created: string }
const key = "tryon:academic-receipts"

function read(): Receipt[] {
  const entries = JSON.parse(localStorage.getItem(key) ?? "[]")
  return Array.isArray(entries) ? entries : []
}

export function saveReceipt(order: Receipt) {
  localStorage.setItem(key, JSON.stringify([order, ...read()].slice(0, 30)))
}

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
      <circle
        cx="50"
        cy="50"
        r="37"
        fill="currentColor"
        fillOpacity=".09"
        stroke="none"
      />
      <circle
        cx="50"
        cy="50"
        r="37"
        pathLength="1"
        strokeWidth="2"
        transform="rotate(-90 50 50)"
      />
      <path
        d="M34 50.5 45.5 62 67 39"
        strokeWidth="4"
        strokeLinejoin="round"
        pathLength="1"
      />
      {Array.from({ length: 12 }, (_, i) => (
        <path
          key={i}
          d="M50 6v4"
          strokeWidth="1.6"
          transform={`rotate(${i * 30} 50 50)`}
        />
      ))}
    </svg>
  )
}

function Ticket({ order, detail }: { order: Receipt; detail: boolean }) {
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
          <span>Pedido</span> <strong>{order.id}</strong>
          <button
            type="button"
            aria-label="Copiar número de pedido"
            title="Copiar número de pedido"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(order.id)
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
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "numeric",
            minute: "2-digit",
          })}
        </time>
      </header>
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
                  {src ? (
                    <Image
                      src={src}
                      alt=""
                      width={160}
                      height={192}
                      unoptimized
                    />
                  ) : (
                    <ShoppingBag />
                  )}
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
          <i /> Simulación académica
        </span>
        {detail ? (
          <button type="button" onClick={() => window.print()}>
            <Printer size={16} />
            Imprimir o guardar PDF
          </button>
        ) : (
          <Link
            href={
              "/checkout/confirmacion?pedido=" + encodeURIComponent(order.id)
            }
          >
            Ver comprobante <ArrowRight size={16} />
          </Link>
        )}
      </footer>
    </article>
  )
}

export function Receipts({ id }: { id?: string }) {
  const [orders, set] = useState<Receipt[]>()
  useEffect(() => {
    try {
      set(read())
    } catch {
      set([])
    }
  }, [])
  const shown = id ? orders?.filter((o) => o.id === id) : orders
  const success = Boolean(id && shown?.length)
  return (
    <main className={`edition-shell ${styles.page}`}>
      <header className={styles.intro}>
        {success ? <SuccessMark /> : <History size={36} aria-hidden />}
        <h1>
          {success
            ? "¡Gracias por tu compra!"
            : id
              ? "Tu comprobante"
              : "Mis pedidos"}
        </h1>
        <p role="status">
          {!shown
            ? "Cargando comprobantes…"
            : !shown.length
              ? id
                ? "No encontramos este comprobante en este navegador."
                : "Aún no has simulado una compra."
              : success
                ? "Compra simulada con éxito. No se realizaron cobros ni envíos reales."
                : "Tus compras simuladas se guardan únicamente en este navegador."}
        </p>
      </header>
      {shown?.map((order) => (
        <Ticket key={order.id} order={order} detail={!!id} />
      ))}
      <nav className={styles.actions} aria-label="Acciones del pedido">
        {id && (
          <Link href="/cuenta/pedidos">
            <History size={17} />
            Mis pedidos
          </Link>
        )}
        <Link className={styles.primary} href="/productos">
          Volver al catálogo <ArrowRight size={18} />
        </Link>
        {!id && !!shown?.length && (
          <button
            type="button"
            onClick={() => {
              if (
                window.confirm(
                  "¿Borrar todos los comprobantes de prueba de este navegador?",
                )
              ) {
                localStorage.removeItem(key)
                set([])
              }
            }}
          >
            <Trash2 size={16} />
            Borrar historial
          </button>
        )}
      </nav>
    </main>
  )
}
