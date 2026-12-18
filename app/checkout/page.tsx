"use client"
import { useCart, money } from "@/components/shop/cart"
import { demoQuote, makeReceipt } from "@/lib/demo-shop"
import { useState } from "react"
import { saveReceipt } from "@/components/shop/receipts"
import { useRouter } from "next/navigation"
import Link from "next/link"
const regions =
  "Amazonas|Antioquia|Arauca|Atlántico|Bogotá D.C.|Bolívar|Boyacá|Caldas|Caquetá|Casanare|Cauca|Cesar|Chocó|Córdoba|Cundinamarca|Guainía|Guaviare|Huila|La Guajira|Magdalena|Meta|Nariño|Norte de Santander|Putumayo|Quindío|Risaralda|San Andrés y Providencia|Santander|Sucre|Tolima|Valle del Cauca|Vaupés|Vichada".split(
    "|",
  )
export default function Checkout() {
  const router = useRouter()
  const { items, code, update, coupon } = useCart()
  const [fast, choose] = useState(false),
    [error, warn] = useState(""),
    [busy, wait] = useState(false)
  const { quote, error: quoteError } = items.length
    ? demoQuote({ items, code, fast })
    : {}
  return (
    <main className="shop edition-shell checkout edition-enter mx-auto max-w-5xl px-5 py-12">
      <Link href="/carrito">← Carrito</Link>
      <h1 className="text-4xl font-semibold my-6">Finalizar compra</h1>
      <form
        className="grid md:grid-cols-2 gap-10"
        onSubmit={(e) => {
          e.preventDefault()
          if (busy || !quote) return
          wait(true)
          try {
            const next = makeReceipt(quote)
            saveReceipt(next)
            update([])
            coupon("")
            router.replace("/checkout/confirmacion?pedido=" + next.id)
          } catch {
            warn(
              "No se pudo guardar el comprobante. Permite el almacenamiento en este navegador y vuelve a intentarlo.",
            )
            wait(false)
          }
        }}
      >
        <div className="grid gap-3">
          <h2 className="text-xl font-semibold">01　Contacto</h2>
          <p>
            Usa los datos ficticios de ejemplo. Este formulario no envía ni
            guarda tus datos personales.
          </p>
          <label>
            Nombre completo
            <input
              required
              minLength={2}
              name="name"
              defaultValue="Cliente de prueba"
              autoComplete="name"
            />
          </label>
          <label>
            Correo
            <input
              required
              type="email"
              name="email"
              defaultValue="prueba@example.com"
              autoComplete="email"
            />
          </label>
          <label>
            Celular colombiano
            <input
              name="phone"
              defaultValue="3000000000"
              required
              type="tel"
              pattern="3[0-9]{9}"
              placeholder="3XX XXX XXXX"
            />
          </label>
          <h2 className="text-xl font-semibold mt-4">
            02　Entrega en Colombia
          </h2>
          <label>
            Departamento
            <select name="department" required defaultValue="Bogotá D.C.">
              <option value="">Selecciona</option>
              {regions.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
          <label>
            Ciudad o municipio
            <input required minLength={2} name="city" defaultValue="Bogotá" />
          </label>
          <label>
            Dirección
            <input
              required
              minLength={2}
              name="address"
              defaultValue="Calle de ejemplo 123"
            />
          </label>
          <label>
            Envío
            <select onChange={(e) => choose(e.target.value === "1")}>
              <option value="0">Estándar</option>
              <option value="1">Exprés</option>
            </select>
          </label>
        </div>
        <aside className="grid gap-5 rounded-3xl border p-6 self-start">
          <h2 className="text-xl font-semibold">03　Tu selección</h2>
          {quote?.items.map((i) => (
            <p key={i.sku}>
              {i.qty} × {i.name} · {i.color} · {i.size}　
              {money(i.price * i.qty)}
            </p>
          ))}
          {quote && (
            <>
              <p>
                Envío {money(quote.shipping)} · Descuento{" "}
                {money(quote.discount)}
              </p>
              <strong className="text-2xl">
                Total {money(quote.total)} COP
              </strong>
            </>
          )}
          <p>Simulación académica sin tarjeta, cobros ni envíos reales.</p>
          <div>
            <input id="accept" type="checkbox" required name="consent" />{" "}
            <label htmlFor="accept" style={{ display: "inline" }}>
              Acepto los <Link href="/legal/terminos">términos</Link>, la{" "}
              <Link href="/legal/privacidad">política de datos</Link> y las{" "}
              <Link href="/legal/envios">
                condiciones de envío y devoluciones
              </Link>
              .
            </label>
          </div>
          <button className="primary" disabled={busy || !quote}>
            {busy ? "Preparando pedido…" : "Simular compra"}
          </button>
          <p role="alert">
            {quoteError ||
              error ||
              (!items.length ? "El carrito está vacío." : "")}
          </p>
        </aside>
      </form>
    </main>
  )
}
