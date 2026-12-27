import { notFound } from "next/navigation"
const docs: Record<string, string[]> = {
  terminos: [
    "Términos y condiciones",
    "TryOn opera en modo de prueba. No se generan cobros ni entregas reales. Los precios se expresan en pesos colombianos. La compra simulada no reserva existencias. El probador muestra un ajuste aproximado y no garantiza la talla.",
    "Antes de operar comercialmente deben completarse razón social, NIT, domicilio, canales de atención y procedimiento de garantías. Los derechos legales del consumidor prevalecen.",
  ],
  privacidad: [
    "Privacidad y tratamiento de datos",
    "El video y las fotos del probador se procesan localmente. El formulario académico no envía datos de contacto ni direcciones. Guardamos los artículos, importes, fecha, estado y guía de prueba en Supabase. Vinculamos cada pedido a tu cuenta o a un identificador de invitado mediante una cookie de 180 días. Si eliminas la cookie perderás el acceso a los pedidos de invitado. Los comprobantes antiguos siguen en tu navegador. El carrito de invitado se guarda en el navegador.",
    "Puedes consultar, actualizar, corregir y solicitar la supresión de tus datos o revocar la autorización cuando corresponda. Pendientes de revisión el responsable, plazos de conservación, transferencias y canal de consultas y reclamos.",
  ],
  envios: [
    "Envíos, devoluciones y retracto",
    "El costo del envío nacional se informa antes del pago. Los tiempos estimados se cuentan en días hábiles desde la confirmación. En pruebas no se despachan productos.",
    "Para ventas a distancia, cuando proceda, puedes ejercer el retracto dentro de cinco días hábiles desde la entrega. Devuelve el producto en las mismas condiciones y asume el transporte de devolución cuando corresponda. Esto no limita las garantías por defectos. Deben definirse el canal, la dirección de devolución y los plazos de reembolso aplicables.",
  ],
}
export default async function Page({
  params,
}: {
  params: Promise<{ doc: string }>
}) {
  const parts = docs[(await params).doc]
  if (!Array.isArray(parts)) notFound()
  return (
    <main className="mx-auto max-w-2xl py-28 px-6 grid gap-6">
      <strong>Borrador pendiente de revisión jurídica</strong>
      <h1 className="text-4xl">{parts[0]}</h1>
      {parts.slice(1).map((p) => (
        <p key={p}>{p}</p>
      ))}
    </main>
  )
}
