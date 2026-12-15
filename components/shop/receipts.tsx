"use client"
import {useState,useEffect} from "react"
import Link from "next/link"
import {money,type Quote} from "./cart"

type Receipt=Quote & {id:string;created:string}
const key="tryon:academic-receipts"
function read():Receipt[]{
 const entries=JSON.parse(localStorage.getItem(key)??"[]")
 return Array.isArray(entries)?entries:[]
}
export function saveReceipt(order:Receipt){
 localStorage.setItem(key,JSON.stringify([order,...read()].slice(0,30)))
}
export function Receipts({id}:{id?:string}){
 const [orders,set]=useState<Receipt[]>()
 useEffect(()=>{try{set(read())}catch{set([])}},[])
 if(!orders)return <p>Cargando comprobantes…</p>
 const shown=id?orders.filter(o=>o.id===id):orders
 return <section className="shop grid gap-5 mt-5">
 <p>Simulación académica · Sin cobros ni envíos reales. Los comprobantes se guardan solo en este navegador.</p>
 {!shown.length&&<p>{id?"No se encontró ese comprobante.":"Aún no has simulado una compra."}</p>}
 {shown.map(order=><article key={order.id} className="grid gap-4 p-6 rounded-2xl border">
 <h2 className="text-2xl font-semibold">Compra simulada con éxito</h2>
 <p>{order.id} · {new Date(order.created).toLocaleString("es-CO")}</p>
 {order.items.map(i=><p key={i.sku}>{i.qty} × {i.name} · {i.color} · {i.size} · {money(i.qty*i.price)}</p>)}
 <p>Envío {money(order.shipping)} · Descuento {money(order.discount)}</p>
 <strong>Total simulado {money(order.total)} COP</strong>
 </article>)}
 {id?<Link href="/cuenta/pedidos">Mis pedidos</Link>:!!orders.length&&<button onClick={()=>{localStorage.removeItem(key);set([])}}>Borrar historial de prueba</button>}
 <Link href="/productos">Volver al catálogo →</Link>
 </section>
}
