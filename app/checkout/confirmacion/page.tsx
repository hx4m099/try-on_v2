import { Receipts } from "@/components/shop/receipts"

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ pedido?: string }>
}) {
  const { pedido } = await searchParams
  return <Receipts id={pedido || "desconocido"} />
}
