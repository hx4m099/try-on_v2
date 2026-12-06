/** Run explicitly against the configured Supabase project with npm run migrate:studio. */
import { loadEnvConfig } from "@next/env"
import { createClient } from "@supabase/supabase-js"
import { studioCollection } from "../lib/studio-collection"
import { poloGlb } from "../lib/wearable"

let phase = "configuracion"

async function migrate() {
  const release = process.argv.includes("--published-catalog")
  if (release && process.env.VERCEL_ENV !== "production") return
  loadEnvConfig(process.cwd())
  const rawUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL)?.trim()
  const url = rawUrl && (/^https?:\/\//i.test(rawUrl) ? rawUrl : "https://" + rawUrl)
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error("Falta la conexión de servidor a Supabase.")
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  if (release) {
    phase = "verificación del catálogo publicado"
    const expected = new Map([
      ["8f9b13bf-37a4-4a6b-82d4-ef9f1c0941fc", "SAS-GRA-101"],
      ["6820529e-b3b8-4cd0-b6de-c5b756bb41cc", "HYB-MTR-350"],
    ])
    const { data, error } = await db.from("prendas").select("id,sku").in("id", [...expected.keys()])
    if (error) throw error
    if (data.length !== expected.size || !data.every(row => row.sku === expected.get(row.id))) {
      throw new Error("El catálogo de destino difiere del catálogo publicado.")
    }
  }
  phase = "categorias"
  const names = [...new Set(studioCollection.map(item => item.category))]
  const { error: categoryError } = await db.from("categorias").upsert(
    names.map(nombre => ({ nombre, estado: "activa" })), { onConflict: "nombre", ignoreDuplicates: true },
  )
  if (categoryError) throw categoryError
  const { data: categories, error } = await db.from("categorias").select("id, nombre").in("nombre", names)
  if (error) throw error
  phase = "prendas"
  const rows = studioCollection.map(item => {
    const category = categories.find(c => c.nombre === item.category)
    if (!category) throw new Error("Falta la categoría " + item.category)
    return {
      estado: "disponible", destacado: false, sku: "STUDIO-" + item.id, nombre: item.nombre, color: item.color, categoria_id: category.id,
      valor_unitario: item.price, metadata: {
        studio_slug: item.id, image_url: item.image, ...(item.wearableGlb ? { wearable_glb: item.wearableGlb } : {}),
      },
    }
  })
  const { error: insertError } = await db.from("prendas").upsert(rows, { onConflict: "sku", ignoreDuplicates: true })
  if (insertError) throw insertError
  // Only convert the known legacy polo. Compare metadata before writing to preserve concurrent edits.
  phase = "compatibilidad"
  const { data: legacy, error: readError } = await db.from("prendas").select("id,metadata").eq("metadata->>wearable_id", "polo")
  if (readError) throw readError
  for (const row of legacy) {
    if ("wearable_glb" in row.metadata) continue
    const metadata = { ...row.metadata, wearable_glb: poloGlb }
    delete metadata.wearable_id
    const { error: updateError } = await db.from("prendas").update({ metadata })
      .eq("id", row.id).eq("metadata", JSON.stringify(row.metadata))
    if (updateError) throw updateError
  }
  console.log("Colección de estudio migrada.")
}

migrate().catch(error => {
  console.error("Error de migración:", phase, error.message)
  process.exitCode = 1
})
