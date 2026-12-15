import { Manage } from "@/components/shop/manage"
export default function Page() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-28">
      <h1 className="text-4xl">Mis pedidos</h1>
      <Manage mode="mine" />
    </main>
  )
}
