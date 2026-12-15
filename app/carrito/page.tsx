import { Bag } from "@/components/shop/cart"
export default function Page() {
  return (
    <main className="mx-auto max-w-2xl p-5 pt-28">
      <h1 className="text-4xl font-semibold">Tu carrito</h1>
      <Bag />
    </main>
  )
}
