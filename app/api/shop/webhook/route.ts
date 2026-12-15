import { createHash, timingSafeEqual } from "node:crypto"
import { getSupabaseAdminClient } from "@/lib/supabase/server"
export async function POST(req: Request) {
  const event = await req.json().catch(() => null)
  const secret = process.env.WOMPI_EVENTS_SECRET
  const deny = () => new Response(null, { status: 400 })
  const tx = event?.data?.transaction
  if (
    !secret?.startsWith("test_events_") ||
    event?.environment !== "test" ||
    event.event !== "transaction.updated" ||
    !tx ||
    !Array.isArray(event.signature?.properties) ||
    !Number.isInteger(event.timestamp)
  )
    return deny()
  const keys: string[] = event.signature.properties
  if (
    ![
      "transaction.id",
      "transaction.status",
      "transaction.amount_in_cents",
    ].every((k) => keys.includes(k)) ||
    keys.some((k) => !/^transaction\.\w+$/.test(k))
  )
    return deny()
  const hash = createHash("sha256")
    .update(
      keys.map((k) => tx[k.slice(12)]).join("") + event.timestamp + secret,
    )
    .digest()
  const received = Buffer.from(String(event.signature.checksum), "hex")
  if (received.length !== hash.length || !timingSafeEqual(received, hash))
    return deny()
  if (!["APPROVED", "DECLINED", "ERROR", "VOIDED"].includes(tx.status))
    return new Response(null, { status: 204 })
  // Reference and currency may not be among the signed properties.
  const verified = await fetch(
    "https://sandbox.wompi.co/v1/transactions/" + encodeURIComponent(tx.id),
    { cache: "no-store" },
  )
  if (!verified.ok) return new Response(null, { status: 503 })
  const { data: t } = await verified.json()
  if (
    !t ||
    t.id !== tx.id ||
    t.status !== tx.status ||
    t.amount_in_cents !== tx.amount_in_cents ||
    t.currency !== "COP"
  )
    return deny()
  const db = getSupabaseAdminClient()
  const { error } = await db.rpc("shop_settle", {
    oid: t.reference,
    tx: t.id,
    cents: t.amount_in_cents,
    approved: t.status === "APPROVED",
  })
  if (error) return new Response(null, { status: 409 })
  const { RESEND_API_KEY, SHOP_FROM, SHOP_EMAIL } = process.env
  if (RESEND_API_KEY && SHOP_FROM && SHOP_EMAIL && t.status === "APPROVED") {
    const { data: o } = await db
      .from("shop_orders")
      .select("contact,total")
      .eq("id", t.reference)
      .single()
    if (!o) return new Response(null, { status: 503 })
    for (const [i, to] of [o.contact.email, SHOP_EMAIL].entries()) {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + RESEND_API_KEY,
          "Content-Type": "application/json",
          "Idempotency-Key": t.id + "-" + i,
        },
        body: JSON.stringify({
          from: SHOP_FROM,
          to: [to],
          subject: "TryOn · Pago de prueba confirmado",
          text:
            "Pedido " +
            t.reference +
            " por " +
            o.total +
            " COP. Operación de prueba sin cobro real.",
        }),
      })
      if (!res.ok) return new Response(null, { status: 503 })
    }
  }
  return new Response(null, { status: 204 })
}
