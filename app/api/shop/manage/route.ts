import { ensureAdmin, getAuthenticatedUser } from "@/lib/auth/session"
import { getSupabaseAdminClient } from "@/lib/supabase/server"
import { z } from "zod"
const fail = (message: string, status = 400) => Response.json({ message }, { status })
export async function GET(req: Request) {
  const user = await getAuthenticatedUser()
  if (!user) return fail("Inicia sesión para consultar tus pedidos.", 401)
  const db = getSupabaseAdminClient()
  const admin = new URL(req.url).searchParams.has("admin")
  if (admin && user.role !== "admin") return fail("Acceso restringido", 403)
  const view = admin ? new URL(req.url).searchParams.get("view") : null
  // Las vistas de gestión no necesitan descargar los contactos ni las direcciones de pedidos.
  if (view === "settings") {
    const settings = await db.from("shop_settings").select("standard,express,shipping").single()
    if (settings.error) return fail("Tarifas no disponibles", 503)
    return Response.json({ orders: [], settings: settings.data })
  }
  if (view === "stock") {
    const [variants, products] = await Promise.all([
      db.from("shop_variants").select("*"),
      db
        .from("prendas")
        .select("sku,nombre,inventario_items(id,ubicacion,cantidad)")
        .eq("estado", "disponible"),
    ])
    if (variants.error || products.error) return fail("Variantes no disponibles", 503)
    return Response.json({ orders: [], variants: variants.data, products: products.data })
  }
  if (view === "dashboard") {
    const [orders, variants] = await Promise.all([
      db.from("shop_orders").select("id,status,created,total,items").order("created", { ascending: false }),
      db.from("shop_variants").select("sku,stock,reserved"),
    ])
    if (orders.error || variants.error) return fail("Pedidos o variantes no disponibles", 503)
    return Response.json({ orders: orders.data, variants: variants.data })
  }
  const query = db
    .from("shop_orders")
    .select("id,status,created,total,contact,tracking,items")
    .order("created", { ascending: false })
  const orders = await (admin ? query : query.eq("owner", user.id))
  if (orders.error) return fail("Pedidos no disponibles", 503)
  if (!admin) return Response.json({ orders: orders.data })
  const [variants, settings, products] = await Promise.all([
    db.from("shop_variants").select("*,inventario_items(ubicacion)"),
    db.from("shop_settings").select().single(),
    db.from("prendas").select("sku,nombre,inventario_items(id,ubicacion,cantidad)").eq("estado", "disponible"),
  ])
  return Response.json({
    orders: orders.data,
    variants: variants.data,
    settings: settings.data,
    products: products.data,
  })
}
const text = z.string().trim().min(1).max(120)
const units = z.coerce.number().int().min(0).max(10000000)
const schema = z.union([
  z.object({
    shipping: z.string().min(10).max(700),
    standard: units,
    express: units,
  }),
  z.object({
    product: text,
    sku: text,
    color: text,
    size: text,
    hex: z.string().regex(/^#[a-f0-9]{6}$/i),
    inventory: z.string().uuid(),
    stock: units,
  }),
  z.object({
    id: z.string().uuid(),
    status: text,
    tracking: z.string().trim().max(120),
  }),
])
export async function POST(req: Request) {
  const { user, response } = await ensureAdmin()
  if (!user) return response
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return fail("Revisa los campos obligatorios.")
  const d = parsed.data,
    db = getSupabaseAdminClient()
  if ("shipping" in d) {
    const { error } = await db.from("shop_settings").update(d).eq("id", 1)
    if (error) return fail("No se pudo guardar la tarifa.")
  } else if ("sku" in d) {
    const { data: existing } = await db
      .from("shop_variants")
      .select("sku,product,size,color")
      .eq("sku", d.sku)
      .maybeSingle()
    if (existing && (existing.product !== d.product || existing.size !== d.size || existing.color !== d.color))
      return fail("Ese SKU pertenece a otra variante.")
    const { error } = existing
      ? await db
          .from("shop_variants")
          .update({ inventory: d.inventory, stock: d.stock, hex: d.hex })
          .eq("sku", d.sku)
      : await db.from("shop_variants").insert(d)
    if (error) return fail("Verifica la bodega, las reservas y el stock físico disponible.")
    if (d.stock > 0 && process.env.RESEND_API_KEY && process.env.SHOP_FROM) {
      const { data: variant } = await db.from("shop_variants").select("reserved").eq("sku", d.sku).single()
      if (variant && variant.reserved < d.stock) {
        const { data: alerts } = await db.from("shop_alerts").select("email").eq("variant", d.sku).limit(20)
        for (const { email } of alerts ?? []) {
          const sent = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              Authorization: "Bearer " + process.env.RESEND_API_KEY,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              from: process.env.SHOP_FROM,
              to: [email],
              subject: "TryOn · Vuelve a estar disponible",
              text:
                "Ya puedes consultar la variante " +
                d.sku +
                " en " +
                process.env.NEXT_PUBLIC_SITE_URL +
                "/productos/" +
                encodeURIComponent(d.product),
            }),
          }).catch(() => null)
          if (sent?.ok) await db.from("shop_alerts").delete().eq("variant", d.sku).eq("email", email)
        }
      }
    }
  } else {
    const prior: Record<string, string> = {
      "En preparación": "Pagado",
      Enviado: "En preparación",
      Entregado: "Enviado",
    }
    if (!Object.hasOwn(prior, d.status) || (d.status === "Enviado" && !d.tracking))
      return fail("Revisa el estado y la guía.")
    const { error } = await db
      .from("shop_orders")
      .update({ status: d.status, tracking: d.tracking })
      .eq("id", d.id)
      .eq("status", prior[d.status])
      .select("id")
      .single()
    if (error) return fail("Transición no permitida. Actualiza el pedido.")
  }
  return Response.json({ ok: true })
}
