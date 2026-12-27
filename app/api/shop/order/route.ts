import { randomBytes, randomUUID } from "node:crypto"
import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { demoQuote } from "@/lib/demo-shop"
import { getAuthenticatedUser } from "@/lib/auth/session"
import { createSimulation, listOrders, orderScope, ordersTopic } from "@/lib/services/orders.server"

const schema = z.object({
  items: z
    .array(
      z.object({
        sku: z.string().min(1).max(120),
        qty: z.number().int().positive().max(99),
      }),
    )
    .min(1)
    .max(60),
  code: z.string().trim().toUpperCase().max(40).default(""),
  fast: z.boolean().default(false),
  confirm: z.boolean().default(false),
  requestId: z.string().uuid().optional(),
})
const headers = { "Cache-Control": "private, no-store" }
const guestCookie = "tryon-orders"
const fail = (message: string, status = 400) => NextResponse.json({ message }, { status, headers })

async function customer(req: NextRequest) {
  const user = await getAuthenticatedUser()
  const token = req.cookies.get(guestCookie)?.value
  const guest = token && /^[\da-f]{64}$/.test(token) ? token : randomBytes(32).toString("hex")
  const buyer = orderScope(user?.id ?? null, guest)
  function reply(body: unknown) {
    const response = NextResponse.json(body, { headers })
    if (!user && guest !== token)
      response.cookies.set(guestCookie, guest, {
        httpOnly: true,
        secure: req.nextUrl.protocol === "https:",
        sameSite: "lax",
        maxAge: 60 * 60 * 24 * 180,
        path: "/api/shop/order",
      })
    return response
  }
  return { buyer, reply }
}

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams
  const id = params.get("id") ?? undefined
  const limit = Number(params.get("limit") ?? 30)
  if ((id && !z.string().uuid().safeParse(id).success) || !Number.isInteger(limit) || limit < 1 || limit > 300)
    return fail("Consulta no válida.")
  try {
    const { buyer, reply } = await customer(req)
    const result = await listOrders({ buyer, id, limit: id ? 1 : limit })
    return reply({ ...result, topic: ordersTopic(buyer.scope), guest: !buyer.owner })
  } catch {
    return fail("No se pudo consultar tu historial. Vuelve a intentarlo.", 503)
  }
}

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return fail("Revisa el carrito.")
  const result = demoQuote(parsed.data)
  if (!result.quote) return fail(result.error, result.status)
  if (!parsed.data.confirm) return NextResponse.json(result.quote, { headers })
  if (
    !req.headers.get("content-type")?.includes("application/json") ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    return fail("Solicitud no válida.", 403)
  try {
    const { buyer, reply } = await customer(req)
    const id = parsed.data.requestId ?? randomUUID()
    const created = await createSimulation(id, buyer, result.quote)
    if (!created) return fail("Este intento corresponde a otro pedido. Revisa tu historial.", 409)
    return reply({ id, ...result.quote })
  } catch {
    return fail("No pudimos confirmar el pedido. Conservamos tu carrito para que vuelvas a intentarlo.", 503)
  }
}
