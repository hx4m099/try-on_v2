/** Run explicitly against the configured Supabase project with npm run migrate:studio. */
import { writeFileSync } from "node:fs"
import { loadEnvConfig } from "@next/env"
import { createClient } from "@supabase/supabase-js"
import { studioCollection } from "../lib/studio-collection"
import { poloGlb } from "../lib/wearable"

const release = process.argv.includes("--production-release")
let phase = "configuracion"

async function migrate() {
  if (release && process.env.VERCEL_ENV !== "production") return
  if (!release) loadEnvConfig(process.cwd())
  const rawUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL)?.trim()
  const url = rawUrl && (/^https?:\/\//i.test(rawUrl) ? rawUrl : "https://" + rawUrl)
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error("Falta la conexión de servidor a Supabase.")
  phase = "destino"
  if (release && new URL(url).hostname !== "fryzwmuutfibesaobtbc.supabase.co") {
    throw new Error("El destino no coincide con el proyecto de Supabase de TRYON.")
  }
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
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
  if (!release) { process.exitCode = 1; return }
  // The catalog has a pre-import fallback. Keep it accessible if the import needs attention.
  const code = /^[A-Z0-9]{3,10}$/.test(error.code ?? "") ? error.code : null
  writeFileSync("public/estado-importacion.json", JSON.stringify({ phase, code }))
})
