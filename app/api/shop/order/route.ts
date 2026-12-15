import { createHash } from "node:crypto"
import { getSupabaseAdminClient } from "@/lib/supabase/server"
import { getAuthenticatedUser } from "@/lib/auth/session"
import { z } from "zod"
const text = z.string().trim().min(2).max(160)
const schema = z.object({
  items: z
    .array(z.object({ sku: text, qty: z.number().int().min(1).max(99) }))
    .min(1)
    .max(60),
  code: z.string().trim().max(40).default(""),
  fast: z.boolean().default(false),
  contact: z
    .object({
      name: text,
      email: z.string().email().max(254),
      phone: z.string().regex(/^3\d{9}$/),
      department: text,
      city: text,
      address: text,
      consent: z.literal("on"),
    })
    .optional(),
})
const fail = (message: string, status = 400) =>
  Response.json({ message }, { status })
export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success)
    return fail(
      "Revisa los datos. El celular colombiano debe tener diez dígitos.",
    )
  const { items, code, fast, contact } = parsed.data
  const db = getSupabaseAdminClient()
  const user = await getAuthenticatedUser()
  const ip =
    req.headers.get("x-vercel-forwarded-for") ||
    req.headers.get("x-real-ip") ||
    "local"
  const { data: allowed, error: rateError } = await db.rpc("shop_rate", {
    k: createHash("sha256").update(ip).digest("hex"),
  })
  if (rateError) return fail("No se pudo consultar el inventario.", 503)
  if (!allowed)
    return fail("Espera un minuto antes de volver a intentarlo.", 429)
  const {
    WOMPI_PUBLIC_KEY: key,
    WOMPI_INTEGRITY_SECRET: secret,
    WOMPI_EVENTS_SECRET: events,
    NEXT_PUBLIC_SITE_URL: site,
  } = process.env
  if (
    contact &&
    (!key?.startsWith("pub_test_") ||
      !secret?.startsWith("test_integrity_") ||
      !events?.startsWith("test_events_") ||
      !site?.startsWith("https://"))
  )
    return fail("El pago de prueba todavía no está configurado.", 503)
  const { data: q, error } = await db.rpc("shop_quote", {
    lines: items,
    coupon: code,
    fast,
    buyer: user?.id ?? null,
    address: contact ? { ...contact, fast } : null,
  })
  if (error)
    return fail(
      error.message === "coupon"
        ? "Cupón vencido o inválido"
        : error.message === "stock"
          ? "Stock insuficiente. Revisa cantidades y tallas."
          : "Inventario no disponible",
      409,
    )
  if (!contact) return Response.json(q)
  const cents = String(q.total * 100)
  const expiry = new Date(Date.now() + 30 * 60000).toISOString()
  const signature = createHash("sha256")
    .update(q.id + cents + "COP" + expiry + secret)
    .digest("hex")
  const params = new URLSearchParams({
    "expiration-time": expiry,
    "public-key": key!,
    currency: "COP",
    "amount-in-cents": cents,
    reference: q.id,
    "signature:integrity": signature,
    "redirect-url": site + "/checkout/confirmacion?pedido=" + q.id,
  })
  return Response.json({ ...q, url: "https://checkout.wompi.co/p/?" + params })
}
