"use client"
import Image from "next/image"
import { useEffect, useState } from "react"
import {demoStock,demoShipping} from "@/lib/demo-shop"
import { byKey } from "@/lib/assortment"
import { useCart } from "./cart"
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  DialogTitle,
} from "@/components/ui/dialog"

export type Variant = {
  sku: string
  size: string
  color: string
  stock: number | null
  hex?: string
}
export function Options({
  sku,
  description,
  compact = false,
}: {
  sku: string
  description?: string | null
  compact?: boolean
}) {
  const item = byKey(sku)
  const textile = item?.material && ({
    "Paño de lana": "poly_wool_herringbone",
    "Felpa de algodón": "knitted_fleece",
    "Lona de algodón": "denim_fabric",
    "Lana": item.slug === "lana" ? "knitted_fleece" : "poly_wool_herringbone",
  } as Record<string, string>)[item.material]
  const cart = useCart(),
    [qty, count] = useState(1)
  const [rows, setRows] = useState<Variant[]>([])
  const [shipping, setShipping] = useState("")
  const [color, setColor] = useState("")
  const [size, setSize] = useState("")
  const [msg, setMsg] = useState("")
  useEffect(() => {
    if(item?.variants && !item.draft){
      setRows(item.variants.map(v=>({...v,stock:demoStock})))
      setShipping("Envío simulado en Colombia. Estándar $"+demoShipping.standard.toLocaleString("es-CO")+" · Exprés $"+demoShipping.express.toLocaleString("es-CO")+". La compra no genera despachos ni devoluciones reales.")
      return
    }
    let alive = true
    fetch("/api/shop?sku=" + encodeURIComponent(sku))
      .then((r) => r.json())
      .then((data) => {
        if (!alive) return
        setRows(data.variants ?? [])
        setShipping(data.shipping ?? "")
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [sku,item])
  const variants: Variant[] = rows.length ? rows : (item?.variants ?? [])
  const colors = [...new Set(variants.map((v) => v.color))]
  const tone = color || (colors.length === 1 ? colors[0] : "")
  const options = variants.filter((v) => v.color === tone)
  const selected = options.find((v) => v.size === size)
  const stock =
    selected?.stock ??
    (options.some((v) => v.stock == null)
      ? null
      : options.reduce((n, v) => n + (v.stock ?? 0), 0))
  return (
    <section className="shop grid gap-4 mb-6">
      {!compact && <small>Demostración académica · Stock simulado</small>}
      {!compact && <p>{description || item?.description}</p>}
      {!item?.draft && !!item?.variants?.length && (
        <>
          <div className="flex items-center gap-3 flex-wrap">
            Color{" "}
            {colors.map((c) => (
              <button
                type="button"
                aria-pressed={tone === c}
                key={c}
                onClick={() => {
                  setColor(c)
                  setSize("")
                }}
              >
                <span
                  className="inline-block size-4 rounded-full border align-middle mr-2"
                  style={{
                    background:
                      variants.find((v) => v.color === c)?.hex || item?.swatch,
                  }}
                />
                {c}
              </button>
            ))}
          </div>
          <div className="flex gap-2 flex-wrap items-center">
            {options.map((v) => (
              <button
                key={v.sku}
                disabled={v.stock === 0}
                aria-pressed={size === v.size}
                onClick={() => setSize(v.size)}
              >
                {v.size}
              </button>
            ))}
            {options.length > 1 && (
              <Dialog>
                <DialogTrigger>Guía de tallas</DialogTrigger>
                <DialogContent>
                  <DialogTitle>Contorno de pecho · cm</DialogTitle>
                  <p>
                    Medidas orientativas del cuerpo. Mide alrededor de la parte
                    más ancha del pecho.
                  </p>
                  <p>S · 86–91　 M · 92–97　 L · 98–103　 XL · 104–109</p>
                </DialogContent>
              </Dialog>
            )}
          </div>
          <small aria-live="polite">
            {!tone
              ? "Elige color"
              : stock === null
                ? "Stock por confirmar"
                : !stock
                  ? "Agotado"
                  : stock < 5
                    ? "Pocas unidades"
                    : "En stock"}{" "}
            {selected && " · " + selected.sku}
          </small>
          {options.some((v) => v.stock === 0) && (
            <details>
              <summary>Avísame cuando llegue</summary>
              <form
                className="grid gap-2"
                onSubmit={async (e) => {
                  e.preventDefault()
                  const data = Object.fromEntries(new FormData(e.currentTarget))
                  const res = await fetch("/api/shop", {
                    method: "POST",
                    body: JSON.stringify(data),
                  })
                  setMsg(
                    res.ok ? "Solicitud registrada" : "No se pudo registrar",
                  )
                }}
              >
                <select name="variant" aria-label="Talla agotada">
                  {options
                    .filter((v) => v.stock === 0)
                    .map((v) => (
                      <option key={v.sku} value={v.sku}>
                        {v.size}
                      </option>
                    ))}
                </select>
                <input
                  type="email"
                  required
                  name="email"
                  aria-label="Correo para aviso"
                  placeholder="Correo electrónico"
                />
                <button>Avisarme por correo</button>
              </form>
            </details>
          )}
        </>
      )}
      {!item?.draft && !!item?.variants?.length && (
        <>
          <label>
            Cantidad
            <input
              type="number"
              min={1}
              max={99}
              value={qty}
              onChange={(e) => count(Number(e.target.value))}
            />
          </label>
          {(compact ? [false] : [false, true]).map((direct) => (
            <button
              key={String(direct)}
              className={!direct ? "primary" : ""}
              disabled={
                !selected ||
                !Number.isInteger(qty) ||
                qty < 1 ||
                qty > Math.min(selected.stock ?? 0, 99)
              }
              onClick={() => {
                if (selected) {
                  cart.add({ sku: selected.sku, qty }, direct, compact)
                  setMsg("Producto agregado")
                }
              }}
            >
              {direct ? "Comprar ahora" : "Agregar al carrito"}
            </button>
          ))}
        </>
      )}
      {msg && <p role="status">{msg}</p>}
      {!compact && (
        <div className="divide-y border-y">
          {[
            ["Corte", item?.fit],
            ["Material orientativo", item?.material],
            ["Cuidados", item?.care],
            [
              "Envíos y devoluciones",
              shipping ||
                "Confirma el plazo y el costo antes del pago. Puedes solicitar el retracto dentro de los cinco días hábiles siguientes a la entrega, cuando aplique.",
            ],
          ].map(
            ([label, value]) =>
              value && (
                <details className="py-3" key={label}>
                  <summary>{label}</summary>
                  <p className="pt-2">{value}</p>
                  {label === "Material orientativo" && textile && item?.tryon && (
                    <figure className="mt-3">
                      <Image src={`/probador/materiales/${textile}-detalle.webp`} alt="" width={768} height={320} />
                      <figcaption className="mt-2 text-sm text-muted-foreground">
                        Referencia de textura del probador · Poly Haven. El tejido y el color de la pieza pueden variar.
                      </figcaption>
                    </figure>
                  )}
                </details>
              ),
          )}
        </div>
      )}
    </section>
  )
}
