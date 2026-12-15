import { getSupabaseAdminClient } from "@/lib/supabase/server"
import { z } from "zod"
export async function GET(req: Request) {
  const db = getSupabaseAdminClient()
  const sku = new URL(req.url).searchParams.get("sku")
  const [variants, config] = await Promise.all([
    db
      .from("shop_variants")
      .select("sku,color,size,hex,stock,reserved")
      .eq("product", sku),
    db
      .from("shop_settings")
      .select("shipping,standard,express")
      .eq("id", 1)
      .single(),
  ])
  return Response.json({
    variants: variants.data?.map(({ reserved, ...v }) => ({
      ...v,
      stock: v.stock - reserved,
    })),
    shipping: config.data
      ? [
          config.data.shipping,
          "Estándar $" + config.data.standard.toLocaleString("es-CO"),
          "Exprés $" + config.data.express.toLocaleString("es-CO") + " COP",
        ].join(" · ")
      : undefined,
  })
}
export async function POST(req: Request) {
  const result = z
    .object({
      variant: z.string().max(120),
      email: z.string().email().max(254),
    })
    .safeParse(await req.json().catch(() => null))
  if (!result.success) return new Response(null, { status: 400 })
  const db = getSupabaseAdminClient()
  const { data: v } = await db
    .from("shop_variants")
    .select("stock,reserved")
    .eq("sku", result.data.variant)
    .single()
  if (!v || v.stock !== v.reserved) return new Response(null, { status: 409 })
  const { error } = await db.from("shop_alerts").upsert(result.data)
  return new Response(null, { status: error ? 503 : 204 })
}
