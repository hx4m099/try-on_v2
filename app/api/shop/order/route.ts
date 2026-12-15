import { z } from "zod"
import { demoLines, demoShipping, demoStock } from "@/lib/demo-shop"

const schema = z.object({
  items: z.array(z.object({
    sku: z.string().min(1).max(120), qty: z.number().int().positive().max(99),
  })).min(1).max(60),
  code: z.string().trim().toUpperCase().max(40).default(""),
  fast: z.boolean().default(false),
  confirm: z.boolean().default(false),
})

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return Response.json({message:"Revisa el carrito."},{status:400})
  const {items,code,fast,confirm} = parsed.data
  if(code && code!=="TRYON10")return Response.json({message:"Cupón inválido. Prueba TRYON10."},{status:400})
  const counts = new Map<string,number>()
  for(const {sku,qty} of items)counts.set(sku,(counts.get(sku)??0)+qty)
  const lines=[]
  let subtotal=0
  for(const [sku,qty] of counts){
    const line=demoLines.get(sku)
    if(!line || qty>demoStock)return Response.json({message:"Revisa el producto y la cantidad. Máximo "+demoStock+" unidades de prueba por variante."},{status:409})
    lines.push({...line,qty})
    subtotal+=line.price*qty
  }
  const shipping=fast?demoShipping.express:demoShipping.standard
  const discount=code?Math.round(subtotal/10):0
  return Response.json({
    items:lines,shipping,discount,total:subtotal+shipping-discount,
    ...(confirm?{id:"DEMO-"+crypto.randomUUID().slice(0,8).toUpperCase(),created:new Date().toISOString()}:{}),
  })
}
