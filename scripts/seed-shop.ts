import { loadEnvConfig } from "@next/env"
import { createClient } from "@supabase/supabase-js"
import { visibleProducts } from "../lib/assortment"
async function run() {
  loadEnvConfig(process.cwd())
  const db = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  )
  for (const p of visibleProducts.filter((p) => !p.draft)) {
    const { error } = await db.from("shop_variants").upsert(
      (p.variants ?? []).map((v) => ({
        ...v,
        stock: 0,
        product: p.sku,
        hex: p.swatch,
      })),
      { onConflict: "sku", ignoreDuplicates: true },
    )
    if (error) throw error
    for (const [key, value] of Object.entries({
      descripcion: p.description,
      fit: p.fit,
      talla: p.variants?.map((v) => v.size).join(","),
      color: p.tone + ":" + p.swatch,
    })) {
      const { error } = await db
        .from("prendas")
        .update({ [key]: value })
        .eq("sku", p.sku)
        .is(key, null)
      if (error) throw error
    }
  }
}
run().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
