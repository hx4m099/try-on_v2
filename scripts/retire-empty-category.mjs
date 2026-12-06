import { createClient } from "@supabase/supabase-js"

if (process.env.VERCEL_ENV === "production") {
  const raw = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL).trim()
  const url = new URL(raw.includes("://") ? raw : "https://" + raw)

  const db = createClient(url.href, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })
  const id = "1e57d089-f75e-4cc6-ad54-fd7c23298381"
  const { data: category, error: lookup } = await db.from("categorias").select("id").eq("id", id).maybeSingle()
  if (lookup || !category) throw Error("No se encontró la categoría del catálogo publicado.")
  const { data, error } = await db.from("prendas").select("id").eq("categoria_id", id).limit(1)
  if (error || data.length !== 0) throw Error("No se ha podido confirmar que la categoría esté vacía.")
  const result = await db.from("categorias").delete().eq("id", id)
  if (result.error) throw Error("No se ha podido retirar la categoría.")
}
