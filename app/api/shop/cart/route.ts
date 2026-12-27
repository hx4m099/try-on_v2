import { getAuthenticatedUser } from "@/lib/auth/session"
import { getSupabaseAdminClient } from "@/lib/supabase/server"
import { missingTable } from "@/lib/services/orders.server"
import { z } from "zod"
const lines = z
  .array(
    z.object({
      sku: z.string().min(1).max(120),
      qty: z.number().int().min(1).max(99),
    }),
  )
  .max(60)
export async function GET() {
  const user = await getAuthenticatedUser()
  if (!user) return Response.json({ guest: true })
  const { data, error } = await getSupabaseAdminClient()
    .from("shop_carts")
    .select("items")
    .eq("owner", user.id)
    .maybeSingle()
  // Los proyectos académicos sin 07_shop conservan el carrito en este dispositivo.
  if (missingTable(error)) return Response.json({ guest:true })
  return Response.json(
    { items: data?.items ?? [], owner: user.id },
    { status: error ? 503 : 200 },
  )
}
export async function PUT(req: Request) {
  const user = await getAuthenticatedUser()
  const body = await req.json().catch(() => null)
  const result = lines.safeParse(body?.items)
  if (!user || user.id !== body?.owner || !result.success)
    return new Response(null, { status: 400 })
  const { error } = await getSupabaseAdminClient()
    .from("shop_carts")
    .upsert({ owner: user.id, items: result.data })
  return new Response(null, { status: error ? 503 : 204 })
}
