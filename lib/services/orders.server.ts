import "server-only"
import { createHmac } from "node:crypto"
import { getSupabaseAdminClient } from "@/lib/supabase/server"
import { serverEnv } from "@/lib/env.server"
import type { Quote } from "@/components/shop/cart"
import { matchesRetry, type DispatchStatus, type Order, type OrderStatus } from "@/lib/orders"

const kind = "tryon-academic-v1"
const fields = "id,status,created,total,contact,tracking,items,shipping,discount"
type Scope = { owner: string | null; scope: string }
type Filter = { owner?: string; buyer?: Scope; id?: string; offset?: number; limit: number }

export function orderScope(owner: string | null, guest: string): Scope {
  return {
    owner,
    scope: owner
      ? "account-" + owner
      : "guest-" +
        createHmac("sha256", serverEnv.jwtSecret)
          .update("guest:" + guest)
          .digest("hex"),
  }
}

export function ordersTopic(scope = "admin") {
  return (
    "orders-" +
    createHmac("sha256", serverEnv.jwtSecret)
      .update("notify:" + scope)
      .digest("hex")
  )
}

// Nunca se publican filas, identificadores ni guías. Cada pantalla vuelve a consultar su API autorizada.
export async function notifyOrders(scope?: string) {
  const topics = [ordersTopic()]
  if (scope) topics.push(ordersTopic(scope))
  try {
    const key = serverEnv.supabaseAnonKey!
    const response = await fetch(serverEnv.supabaseUrl + "/realtime/v1/api/broadcast", {
      method: "POST",
      signal: AbortSignal.timeout(1800),
      headers: {
        "Content-Type": "application/json",
        apikey: key,
        ...(key.startsWith("eyJ") ? { Authorization: "Bearer " + key } : {}),
      },
      body: JSON.stringify({
        messages: topics.map((topic) => ({
          topic,
          event: "changed",
          payload: { refresh: true },
          private: false,
        })),
      }),
    })
    if (!response.ok) console.warn("Aviso de pedidos no disponible", response.status)
  } catch {
    // Los clientes vuelven a sincronizarse periódicamente aunque falle el aviso.
    console.warn("No se pudo emitir el aviso de pedidos")
  }
}

export function missingTable(error: { code: string } | null) {
  return error?.code === "PGRST205" || error?.code === "42P01"
}
function failure(error: { code: string }): never {
  console.error("No se pudo acceder a pedidos", error.code)
  throw new Error("No pudimos consultar los pedidos.")
}

export async function listOrders({ owner, buyer, id, offset = 0, limit }: Filter) {
  const db = getSupabaseAdminClient()
  let query = db.from("shop_orders").select(fields, { count: "exact" })
  if (owner) query = query.eq("owner", owner)
  if (buyer) {
    query = query.eq("contact->>kind", kind).eq("contact->>scope", buyer.scope)
    query = buyer.owner ? query.eq("owner", buyer.owner) : query.is("owner", null)
  }
  if (id) query = query.eq("id", id)
  const result = await query
    .order("created", { ascending: false })
    .order("id", { ascending: false })
    .range(offset, offset + limit - 1)
  if (result.error) failure(result.error)
  const orders = result.data.map(({ contact, ...row }) => ({
    ...row,
    source: contact?.kind === kind ? "demo" : "shop",
    contact: contact?.kind === kind ? null : contact,
  })) as Order[]
  return { orders, total: result.count ?? orders.length }
}

export async function createSimulation(id: string, buyer: Scope, quote: Quote) {
  const db = getSupabaseAdminClient()
  const status = { status: "Pagado", tracking: null }
  const contact = { kind, scope: buyer.scope }
  // El estado inicial permite el despacho simulado. Nunca se llama a shop_settle ni se reservan unidades.
  const result = await db.from("shop_orders").insert({ id, owner: buyer.owner, contact, ...quote, ...status })
  const { error } = result
  if (error && error.code !== "23505") return failure(error)
  if (error) {
    // Un reintento solo recupera el mismo carrito y únicamente para su propietario.
    const [existing] = (await listOrders({ buyer, id, limit: 1 })).orders
    return matchesRetry(existing, quote)
  }
  await notifyOrders(buyer.scope)
  return true
}

type Dispatch = { id: string; status: DispatchStatus; tracking: string; previousTracking?: string | null }
export async function saveDispatch(d: Dispatch, from: OrderStatus) {
  const db = getSupabaseAdminClient()
  const patch = { status: d.status, tracking: d.tracking }
  let query = db.from("shop_orders").update(patch).eq("id", d.id).eq("status", from)
  if (d.previousTracking === null) query = query.is("tracking", null)
  else if (d.previousTracking !== undefined) query = query.eq("tracking", d.previousTracking)
  const result = await query.select("id,contact").maybeSingle()
  if (result.error) failure(result.error)
  if (!result.data) return null
  await notifyOrders(result.data.contact?.kind === kind ? result.data.contact.scope : undefined)
  return { id: d.id, ...patch }
}
