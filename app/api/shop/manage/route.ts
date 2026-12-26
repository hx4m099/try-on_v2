import { ensureAdmin, getAuthenticatedUser } from "@/lib/auth/session"
import { getSupabaseAdminClient } from "@/lib/supabase/server"
import { orderStates, priorStatus, validDispatch, type Order } from "@/lib/orders"
import { z } from "zod"
const fail = (message: string, status = 400) => Response.json({ message }, { status })
export async function GET(req: Request) {
  const user = await getAuthenticatedUser()
  if (!user) return fail("Inicia sesión para consultar tus pedidos.", 401)
  const db = getSupabaseAdminClient()
  const params = new URL(req.url).searchParams
  const admin = params.has("admin")
  if (admin && user.role !== "admin") return fail("Acceso restringido", 403)
  const view = admin ? params.get("view") : null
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
  if (view === "orders") {
    const offset = Number(params.get("offset") ?? 0)
    if (!Number.isSafeInteger(offset) || offset < 0) return fail("Página de pedidos inválida.")
    const result = await db
      .from("shop_orders")
      .select("id,status,created,total,contact,tracking,items,shipping,discount", { count: "exact" })
      .order("created", { ascending: false })
      .order("id", { ascending: false })
      .range(offset, offset + 79)
    if (result.error) return fail("No pudimos consultar los pedidos de la tienda.", 503)

    const orders = result.data.map((row) => ({ ...row, source: "shop" })) as Order[]
    const skus = [...new Set(orders.flatMap((order) => order.items.map((item) => item.sku)))]
    const locations: Record<string, string> = {}
    let missingLocations = false
    // Limitar el tamaño de la URL de PostgREST y no descargar el inventario completo.
    for (let start = 0; start < skus.length; start += 50) {
      const { data, error } = await db
        .from("shop_variants")
        .select("sku,inventario_items(ubicacion)")
        .in("sku", skus.slice(start, start + 50))
      if (error) {
        missingLocations = true
        break
      }
      for (const row of data) {
        const linked = row.inventario_items as { ubicacion: string } | { ubicacion: string }[] | null
        const location = Array.isArray(linked) ? linked[0]?.ubicacion : linked?.ubicacion
        if (location) locations[row.sku] = location
      }
    }
    return Response.json(
      { orders, locations, missingLocations, total: result.count ?? orders.length },
      { headers: { "Cache-Control": "private, no-store" } },
    )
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
    status: z.enum(["En preparación", "Enviado", "Entregado"]),
    from: z.enum(orderStates).optional(),
    previousTracking: z.string().nullable().optional(),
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
    const from = d.from ?? priorStatus[d.status]
    if (!validDispatch(from, d.status, d.tracking)) return fail("Revisa el estado y la guía.")
    let query = db
      .from("shop_orders")
      .update({ status: d.status, tracking: d.tracking })
      .eq("id", d.id)
      .eq("status", from)
    // Evita que dos gestores sobrescriban una guía editada en paralelo.
    if (d.previousTracking === null) query = query.is("tracking", null)
    else if (d.previousTracking !== undefined) query = query.eq("tracking", d.previousTracking)
    const { data, error } = await query.select("id,status,tracking").maybeSingle()
    if (error) return fail("No pudimos guardar el pedido. Vuelve a intentarlo.", 503)
    if (!data) return fail("Otro usuario cambió este pedido. Actualiza la lista antes de continuar.", 409)
    return Response.json({ ok: true, order: data })
  }
  return Response.json({ ok: true })
}
