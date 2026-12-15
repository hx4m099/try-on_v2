import { getSupabaseAdminClient } from "@/lib/supabase/server"
import Link from "next/link"
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ pedido: string }>
}) {
  const { pedido } = await searchParams
  const { data } = await getSupabaseAdminClient()
    .from("shop_orders")
    .select("id,status")
    .eq("id", pedido)
    .maybeSingle()
  return (
    <main className="shop max-w-xl mx-auto py-28 px-6 grid gap-5">
      <h1 className="text-3xl">Estado del pedido</h1>
      {data ? (
        <>
          <p>{data.id}</p>
          <strong>{data.status}</strong>
          <a href={"?pedido=" + data.id}>Actualizar estado</a>
        </>
      ) : (
        <p>Pedido no encontrado.</p>
      )}
      <Link href="/cuenta/pedidos">Mis pedidos</Link>
    </main>
  )
}
