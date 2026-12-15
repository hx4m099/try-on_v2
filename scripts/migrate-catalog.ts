import { loadEnvConfig } from "@next/env"
import { createClient } from "@supabase/supabase-js"
import { visibleCategories, visibleProducts } from "../lib/assortment"

async function migrate() {
  if (process.argv.includes("--release") && process.env.VERCEL_ENV !== "production") return
  loadEnvConfig(process.cwd())
  const host = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!host || !key) throw new Error("Falta la conexión de servidor a Supabase")
  const db = createClient(/^https?:/.test(host) ? host : "https://" + host, key)
  if (process.argv.includes("--release")) {
    const { data: marker, error } = await db.from("prendas").select("id").eq("sku", "SAS-GRA-101").maybeSingle()
    if (error || marker?.id !== "8f9b13bf-37a4-4a6b-82d4-ef9f1c0941fc") throw new Error("No se pudo verificar el catálogo de destino")
  }
  const { error: categoryError } = await db.from("categorias").upsert(
    visibleCategories.map(c => ({ id: c.id, nombre: c.name, estado: "activa" })),
    { onConflict: "nombre", ignoreDuplicates: true },
  )
  if (categoryError) throw categoryError
  const { data: categories, error } = await db.from("categorias").select("id,nombre").in("nombre", visibleCategories.map(c => c.name))
  if (error) throw error
  const rows = visibleProducts.filter(p=>!p.draft).map(p => ({
    id: p.id, sku: p.sku, nombre: p.name, categoria_id: categories.find(c => c.nombre === p.category)!.id,
    estado: "disponible", valor_unitario: p.price, metadata: { image_url: p.images[0], gallery: p.images },
  }))
  const { error: insertError } = await db.from("prendas").upsert(rows, { onConflict: "sku", ignoreDuplicates: true })
  if (insertError) throw insertError
  console.log("Catálogo sincronizado:", rows.length)
}
migrate().catch(error => { console.error(error.message); process.exitCode = 1 })
