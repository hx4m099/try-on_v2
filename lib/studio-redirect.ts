import { byKey } from "./assortment"
import { notFound } from "next/navigation"
import { redirect } from "next/navigation"
import { getSupabaseAdminClient } from "@/lib/supabase/server"

// Preserve bookmarks when a studio product has been imported into inventory.
export async function redirectMigratedProduct(slug: string) {
  if (!byKey(slug)) notFound()
  const { data } = await getSupabaseAdminClient()
    .from("prendas").select("id").eq("sku", "STUDIO-" + slug)
    .abortSignal(AbortSignal.timeout(3000)).maybeSingle()
  if (data?.id) redirect("/productos/" + data.id)
}
