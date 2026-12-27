import { createClient, SupabaseClient } from "@supabase/supabase-js"

import { serverEnv } from "@/lib/env.server"

let supabaseInstance: SupabaseClient | null = null

// Las operaciones de autenticación cambian la sesión del cliente de Supabase.
// Usan instancias propias para no cambiar la identidad de las consultas administrativas.
export const newSupabaseServerClient = () =>
  createClient(serverEnv.supabaseUrl, serverEnv.supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })

export const getSupabaseAdminClient = () => {
  supabaseInstance ??= newSupabaseServerClient()
  return supabaseInstance
}

// Only the public, read-only collection can be previewed without credentials.
export const previewCatalog =
  process.env.NODE_ENV === "development" && !process.env.NEXT_PUBLIC_SUPABASE_URL && !process.env.SUPABASE_URL
