import { Bag } from "@/components/shop/cart"
export default function Page() {
  return (
    <main className="edition-shell edition-enter mx-auto max-w-3xl p-5 py-16">
      <div className="folio">Selección personal</div><h1 className="text-4xl font-semibold">Tu carrito</h1>
      <Bag />
    </main>
  )
}
