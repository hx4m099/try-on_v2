import { visibleProducts } from "@/lib/assortment"
import { notFound } from "next/navigation"
import { LiveFitting } from "@/components/virtual-try-on/live-fitting"

export default async function Calibration({searchParams}:{searchParams:Promise<{calibrar?:string}>}){
  if(process.env.NODE_ENV!=="development" || (await searchParams).calibrar!=="1")notFound()
  return <main className="mx-auto grid max-w-lg gap-4 py-32">
    {visibleProducts.map(product => typeof product.tryon === "object" && (
      <LiveFitting key={product.slug} src={product.tryon.model} name={product.name} label={`Calibrar · ${product.name}`}/>
    ))}
  </main>
}
