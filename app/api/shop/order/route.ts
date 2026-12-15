import { z } from "zod"
import { demoQuote, makeReceipt } from "@/lib/demo-shop"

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
})

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success)
    return Response.json({ message: "Revisa el carrito." }, { status: 400 })
  const result = demoQuote(parsed.data)
  if (!result.quote)
    return Response.json({ message: result.error }, { status: result.status })
  return Response.json(
    parsed.data.confirm ? makeReceipt(result.quote) : result.quote,
  )
}
