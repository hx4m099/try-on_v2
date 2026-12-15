import { Receipts } from "@/components/shop/receipts"
export default async function Page({searchParams}:{searchParams:Promise<{pedido?:string}>}){
 const {pedido}=await searchParams
 return <main className="max-w-2xl mx-auto px-6 py-24"><h1 className="text-4xl">Tu comprobante</h1><Receipts id={pedido||"desconocido"}/></main>
}
