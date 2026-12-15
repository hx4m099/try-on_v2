"use client"
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { usePathname, useRouter } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { ShoppingBag } from "lucide-react"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { visibleProducts } from "@/lib/assortment"
export type Line = { sku: string; qty: number }
export const money = (n: number) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(n)
export type Quote = {
  items: {
    sku: string
    name: string
    price: number
    qty: number
    color: string
    size: string
    image: string
  }[]
  shipping: number
  discount: number
  total: number
}
export async function orderRequest(payload: object) {
  const r = await fetch("/api/shop/order", {
    method: "POST",
    body: JSON.stringify(payload),
  })
  const d = await r.json()
  if (!r.ok) throw Error(d.message || "No se pudo consultar el inventario")
  return d
}
const ctx = createContext<ReturnType<typeof useStore> | null>(null)
export function useCart() {
  return useContext(ctx)!
}
const key = "tryon:bag"
function read(k: string): Line[] {
  try {
    return JSON.parse(localStorage.getItem(k) || "[]")
  } catch {
    return []
  }
}
function merge(a: Line[], b: Line[]) {
  const map = new Map<string, number>()
  for (const { sku, qty } of [...a, ...b])
    map.set(sku, Math.min(99, (map.get(sku) || 0) + qty))
  return Array.from(map, ([sku, qty]) => ({ sku, qty }))
}
function useStore() {
  const path = usePathname(),
    router = useRouter()
  const [items, set] = useState<Line[]>([]),
    [open, show] = useState(false),
    [code, coupon] = useState(""),
    [message, say] = useState("")
  const owner = useRef(""),
    queue = useRef(Promise.resolve())
  function update(next: Line[]) {
    set(next)
    const id = owner.current
    if (!id) {
      localStorage.setItem(key, JSON.stringify(next))
      return
    }
    queue.current = queue.current
      .then(async () => {
        const res = await fetch("/api/shop/cart", {
          method: "PUT",
          body: JSON.stringify({ owner: id, items: next }),
        })
        if (!res.ok) throw Error()
      })
      .catch(() => say("No se pudo sincronizar el carrito."))
  }
  useEffect(() => {
    let live = true
    show(false)
    queue.current
      .then(() => fetch("/api/shop/cart"))
      .then(async (r) => {
        if (!r.ok) {if(live){owner.current=""; set(read(key))}return}
        const d = await r.json()
        if (!live || owner.current === d.owner) return
        owner.current = d.owner || ""
        const local = read(key)
        if (!d.owner) {
          set(local)
          return
        }
        const merged = merge(d.items, local)
        set(merged)
        if (local.length) {
          const saved = await fetch("/api/shop/cart", {
            method: "PUT",
            body: JSON.stringify({ owner: d.owner, items: merged }),
          })
          if (saved.ok) localStorage.removeItem(key)
          else throw Error()
        }
      })
      .catch(() => say("No se pudo sincronizar el carrito."))
    return () => {
      live = false
    }
  }, [path])
  function add(line: Line, direct = false, stay = false) {
    update(merge(items, [line]))
    say("Producto agregado")
    if (direct) {
      router.push("/checkout")
      return
    }
    if (stay) return
    const src = document.querySelector("main img")?.getBoundingClientRect(),
      dest = document.querySelector("#bag")?.getBoundingClientRect()
    if (
      src &&
      dest &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      const im = document
        .querySelector("main img")!
        .cloneNode() as HTMLImageElement
      im.removeAttribute("style")
      im.style.cssText =
        "position:fixed;pointer-events:none;z-index:120;object-fit:contain;left:" +
        src.x +
        "px;top:" +
        src.y +
        "px;width:90px;height:90px"
      document.body.append(im)
      im.animate(
        [
          { transform: "none" },
          {
            transform:
              "translate(" +
              (dest.x - src.x) +
              "px," +
              (dest.y - src.y) +
              "px) scale(.12)",
            opacity: 0.1,
          },
        ],
        { duration: 480, easing: "ease-out" },
      ).onfinish = () => im.remove()
    }
    show(true)
  }
  return { items, update, open, show, add, code, coupon, message }
}
export function CartProvider({ children }: { children: ReactNode }) {
  const store = useStore()
  return (
    <ctx.Provider value={store}>
      {children}
      <Sheet open={store.open} onOpenChange={store.show}>
        <SheetContent className="overflow-y-auto p-6">
          <SheetTitle>Tu carrito</SheetTitle>
          <p role="status">{store.message}</p>
          <Bag />
          <Link href="/carrito" onClick={() => store.show(false)}>
            Ver carrito completo →
          </Link>
        </SheetContent>
      </Sheet>
    </ctx.Provider>
  )
}
export function CartIcon() {
  const { show, items } = useCart(),
    n = items.reduce((a, l) => a + l.qty, 0)
  return (
    <button
      id="bag"
      aria-label={"Carrito, " + n + " artículos"}
      className="flex gap-1 items-center cursor-pointer"
      onClick={() => show(true)}
    >
      <ShoppingBag size={20} />
      <span
        key={n}
        className="motion-safe:animate-in motion-safe:zoom-in text-xs"
      >
        {n}
      </span>
    </button>
  )
}
export function Bag() {
  const { items, update, code, coupon } = useCart()
  const [saved, save] = useState<Line[]>([]),
    [quote, setQuote] = useState<Quote>(),
    [error, warn] = useState("")
  useEffect(() => save(read(key + ":saved")), [])
  function bookmark(lines: Line[]) {
    save(lines)
    localStorage.setItem(key + ":saved", JSON.stringify(lines))
  }
  useEffect(() => {
    let live = true
    setQuote(undefined)
    warn("")
    if (items.length)
      orderRequest({ items, code })
        .then((q) => {
          if (live) setQuote(q)
        })
        .catch((e) => {
          if (live) warn(e.message)
        })
    return () => {
      live = false
    }
  }, [items, code])
  return (
    <div className="shop grid gap-5 py-6">
      {!items.length && (
        <p>
          Tu carrito está vacío.{" "}
          <Link href="/productos">Explora el catálogo</Link>
        </p>
      )}
      {items.map((l) => {
        const p = visibleProducts.find((p) =>
            p.variants?.some((v) => v.sku === l.sku),
          ),
          v = p?.variants?.find((v) => v.sku === l.sku)
        const row = quote?.items.find((q) => q.sku === l.sku)
        const change = (qty: number) =>
          update(
            items
              .map((i) => (i === l ? { ...l, qty } : i))
              .filter((i) => i.qty),
          )
        const img = row?.image || p?.images[0]
        return (
          <article className="flex gap-3 border-b pb-4" key={l.sku}>
            {img && (
              <Image
                width={160}
                height={200}
                unoptimized
                src={img}
                alt=""
                className="w-1/4 max-w-32 object-contain bg-[#f2efe9] rounded-xl"
              />
            )}
            <div className="grid gap-2 min-w-0">
              <strong className="break-words">
                {row?.name || p?.name || l.sku}
              </strong>
              <small>
                {row?.color || v?.color} · {row?.size || v?.size} ·{" "}
                {money((row?.price ?? p?.price ?? 0) * l.qty)}
              </small>
              <div className="flex items-center gap-3">
                <button
                  aria-label="Reducir cantidad"
                  disabled={l.qty === 1}
                  onClick={() => change(l.qty - 1)}
                >
                  −
                </button>
                {l.qty}
                <button
                  aria-label="Aumentar cantidad"
                  disabled={l.qty >= 99}
                  onClick={() => change(l.qty + 1)}
                >
                  +
                </button>
              </div>
              <div className="flex gap-1 flex-wrap text-xs">
                <button onClick={() => change(0)}>Quitar</button>
                <button
                  onClick={() => {
                    bookmark(merge(saved, [l]))
                    change(0)
                  }}
                >
                  Guardar
                </button>
              </div>
            </div>
          </article>
        )
      })}
      {!!items.length && (
        <>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              coupon(
                String(new FormData(e.currentTarget).get("code"))
                  .trim()
                  .toUpperCase(),
              )
            }}
          >
            <input
              className="min-w-0"
              name="code"
              aria-label="Cupón"
              placeholder="Cupón TRYON10"
              defaultValue={code}
            />
            <button>Aplicar</button>
          </form>
          {error && <p role="alert">{error}</p>}
          {quote && (
            <>
              <p>
                Subtotal {money(quote.total - quote.shipping + quote.discount)}{" "}
                · Descuento {money(quote.discount)}
              </p>
              <p>Envío estimado {money(quote.shipping)}</p>
              <strong>Total {money(quote.total)}</strong>
              <Link className="action primary text-center" href="/checkout">
                Continuar al pago
              </Link>
            </>
          )}
        </>
      )}
      {!!saved.length && <h2>Guardados en este dispositivo</h2>}
      {saved.map((l) => (
        <button
          key={l.sku}
          onClick={() => {
            update(merge(items, [l]))
            bookmark(saved.filter((s) => s !== l))
          }}
        >
          Recuperar {l.sku}
        </button>
      ))}
      <h2 className="text-xl font-semibold">Completa el look</h2>
      {visibleProducts
        .filter(
          (p) =>
            !p.draft &&
            !p.variants?.some((v) => items.some((l) => l.sku === v.sku)),
        )
        .slice(0, 2)
        .map((p) => (
          <Link key={p.id} href={"/productos/" + p.slug}>
            {p.name} →
          </Link>
        ))}
    </div>
  )
}
