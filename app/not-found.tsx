import Link from "next/link"

export default function NotFound() {
  return <main className="edition-shell edition-enter mx-auto max-w-4xl px-6 py-28">
    <div className="folio">TryOn &nbsp; / &nbsp; 404</div>
    <h1>Esta página ya no está aquí.</h1>
    <Link className="inline-block mt-10 border-b py-3" href="/productos">Explorar la colección ↗</Link>
  </main>
}
