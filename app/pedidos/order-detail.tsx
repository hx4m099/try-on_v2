"use client"

import { useState } from "react"
import {
  ArrowRight,
  Check,
  CheckCheck,
  CircleCheck,
  Copy,
  LoaderCircle,
  MapPin,
  Package,
  Printer,
  ReceiptText,
  Truck,
} from "lucide-react"
import { money } from "@/components/shop/cart"
import { PiecePhoto } from "@/components/operations/piece-photo"
import { dispatchSteps, nextStatus, type Order, type DispatchStatus } from "@/lib/orders"
import { demoLines } from "@/lib/demo-shop"
import { dateLabel, shortId, timeLabel } from "./order-format"

type DetailProps = {
  order: Order
  locations: Record<string, string>
  busy: boolean
  saving: boolean
  update: (order: Order, status: DispatchStatus, tracking: string) => Promise<void>
}

const actions = {
  "En preparación": "Iniciar preparación",
  Enviado: "Confirmar envío",
  Entregado: "Confirmar entrega",
}

export function ItemPhoto({ item }: { item: Order["items"][number] }) {
  return (
    <span className="work-thumb">
      <PiecePhoto image={demoLines.get(item.sku)?.image || item.image} sku={item.sku} />
    </span>
  )
}

function Progress({ order }: { order: Order }) {
  const step = dispatchSteps.findIndex((state) => state === order.status)
  if (step < 0) return <p className="order-closed">{order.status}</p>
  return (
    <ol className="dispatch-steps" aria-label="Estado del pedido">
      {dispatchSteps.map((state, i) => {
        const Icon = [ReceiptText, Package, Truck, CircleCheck][i]
        return (
          <li key={state} data-complete={i <= step} aria-current={i === step ? "step" : undefined}>
            <span>{i < step ? <Check size={16} /> : <Icon size={16} />}</span>
            {i === 0 && order.source === "demo" ? "Simulado" : state}
          </li>
        )
      })}
    </ol>
  )
}

function Dispatch({ order, busy, saving, update }: Omit<DetailProps, "locations">) {
  const [guide, setGuide] = useState(order.tracking ?? "")
  const [error, setError] = useState("")
  const next = nextStatus(order.status)
  const current = order.status
  const editable = current === "En preparación" || current === "Enviado"
  if (!next) return null
  const tracking = guide.trim()
  const changed = tracking !== (order.tracking || "")
  async function submit(status: DispatchStatus) {
    setError("")
    try {
      await update(order, status, tracking)
    } catch (cause) {
      setError(
        cause instanceof TypeError
          ? "Comprueba tu conexión y actualiza la lista antes de reintentar."
          : cause instanceof Error
            ? cause.message
            : "No se pudieron guardar los cambios.",
      )
    }
  }
  return (
    <div className="dispatch-edit">
      {editable && (
        <label>
          {order.source === "demo" ? "Guía de prueba" : "Transportadora y guía"}
          <input
            aria-invalid={!!error}
            required
            maxLength={120}
            disabled={saving}
            value={guide}
            placeholder={
              order.source === "demo" ? "Escribe un código de prueba" : "Nombre y número de seguimiento"
            }
            onChange={(e) => {
              setGuide(e.target.value)
              setError("")
            }}
          />
        </label>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="dispatch-buttons">
        {editable && changed && (
          <button
            className="work-button work-secondary"
            disabled={busy || !tracking}
            onClick={() => submit(current)}
          >
            Guardar guía
          </button>
        )}
        <button className="work-button" disabled={busy || (editable && !tracking)} onClick={() => submit(next)}>
          {saving ? (
            <>
              <LoaderCircle size={16} className="order-spin" />
              Guardando…
            </>
          ) : (
            <>
              {actions[next]} <ArrowRight size={16} />
            </>
          )}
        </button>
      </div>
    </div>
  )
}

export function OrderDetail({ order, locations, busy, saving, update }: DetailProps) {
  const [copied, setCopied] = useState("")
  const contact = order.contact
  const demo = order.source === "demo"
  const subtotal = order.items.reduce((sum, item) => sum + item.price * item.qty, 0)
  const address = [contact?.address, contact?.city, contact?.department].filter(Boolean).join(", ")
  return (
    <article className="order-detail" aria-label={"Detalle del pedido " + shortId(order)}>
      <header>
        <div>
          <p className="work-kicker">{demo ? "Simulación académica" : "Detalle del pedido"}</p>
          <div className="order-code">
            <h2>{shortId(order)}</h2>
            <button
              title="Copiar número completo"
              aria-label="Copiar número completo"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(order.id)
                  setCopied("Copiado")
                } catch {
                  setCopied(order.id)
                }
              }}
            >
              {copied === "Copiado" ? <CheckCheck size={16} /> : <Copy size={15} />}
            </button>
          </div>
          <time dateTime={order.created}>
            {dateLabel(order)} · {timeLabel(order)}
          </time>
          <small role="status">{copied}</small>
          <div className="order-print-id">
            <p>TryOn · {order.id}</p>
            <strong>Estado · {demo && order.status === "Pagado" ? "Por preparar" : order.status}</strong>
          </div>
        </div>
        <button
          className="order-print"
          onClick={() => window.print()}
          aria-label="Imprimir resumen"
          title="Imprimir resumen"
        >
          <Printer size={17} />
          <span>Imprimir</span>
        </button>
      </header>
      <Progress order={order} />
      <Dispatch
        key={order.status + ":" + order.tracking}
        order={order}
        update={update}
        busy={busy}
        saving={saving}
      />
      <div className="order-lines">
        {order.items.map((item) => {
          const location = !demo && locations[item.sku]
          return (
            <div className="order-line" key={item.sku}>
              <ItemPhoto item={item} />
              <div>
                <strong>{item.name}</strong>
                <p>
                  {item.color} · {item.size} · {item.qty} {item.qty === 1 ? "unidad" : "unidades"}
                </p>
                <small>{item.sku}</small>
                {location && (
                  <p className="order-location">
                    <MapPin size={13} aria-label="Bodega" />
                    {location}
                  </p>
                )}
              </div>
              <b>{money(item.qty * item.price)}</b>
            </div>
          )
        })}
      </div>
      <dl className="order-totals">
        <div>
          <dt>Subtotal</dt>
          <dd>{money(subtotal)}</dd>
        </div>
        {order.discount > 0 && (
          <div>
            <dt>Descuento</dt>
            <dd>−{money(order.discount)}</dd>
          </div>
        )}
        <div>
          <dt>Envío</dt>
          <dd>{money(order.shipping)}</dd>
        </div>
        <div>
          <dt>
            Total <small>COP</small>
          </dt>
          <dd>{money(order.total)}</dd>
        </div>
      </dl>
      {demo ? (
        <p className="order-local">
          {order.id.startsWith("DEMO-") ? "Archivo local." : "Pedido de prueba."} Sin cobro ni envío real.
        </p>
      ) : (
        contact && (
          <div className="order-recipient">
            <p className="work-kicker">Entrega</p>
            {contact.name && <strong>{contact.name}</strong>}
            {address && <p>{address}</p>}
            <p>{[contact.phone, contact.email].filter(Boolean).join(" · ")}</p>
          </div>
        )
      )}
      {order.tracking && (
        <p className="order-tracking" data-editing={!!nextStatus(order.status)}>
          Guía · {order.tracking}
        </p>
      )}
    </article>
  )
}
