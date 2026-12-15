import { notFound } from "next/navigation"
import { LiveFitting } from "@/components/virtual-try-on/live-fitting"

export default async function Calibration({searchParams}:{searchParams:Promise<{calibrar?:string}>}){
  if(process.env.NODE_ENV!=="development" || (await searchParams).calibrar!=="1")notFound()
  return <main className="mx-auto max-w-lg py-32"><LiveFitting src="/probador/ropa/blazer.glb" name="Blazer negro cruzado" label="Calibrar blazer"/></main>
}
