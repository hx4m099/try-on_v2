# Compra académica

No hacen falta cuentas de pago, tarjeta, correo transaccional ni la migración 07 para presentar una compra. Aplica `DataBase/supabase/08_academic_orders.sql` en Supabase. El servidor usa la configuración habitual de Supabase y JWT. El navegador necesita `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` para recibir avisos de Realtime.

1. En el catálogo abre una prenda o un accesorio, selecciona talla y cantidad y pulsa Agregar al carrito.
2. Prueba el cupón TRYON10 para un 10 % de descuento. El límite simulado es de diez unidades por variante en cada compra.
3. En el checkout conserva los datos ficticios, elige envío, acepta las condiciones y pulsa Simular compra.
4. Abre /cuenta/pedidos en la misma cuenta, incluso desde otro dispositivo. Como invitado usa el navegador de la compra sin borrar su cookie de 180 días. Los comprobantes previos a esta versión quedan en el archivo local, sin subirlos automáticamente.
5. En otra sesión de administrador abre /dashboard y /pedidos. Busca el número DEMO, inicia la preparación, escribe una guía de prueba y confirma el envío o la entrega. El progreso cambia en la vista del cliente y en su comprobante.

Las compras se guardan en `shop_orders` con el marcador `contact.kind = tryon-academic-v1`, estado inicial interno Pagado y sin credenciales de pago. El servidor identifica al comprador por su sesión o por una cookie HttpOnly aleatoria, y comprueba su ámbito en cada lectura. No se habilita acceso directo a la tabla desde el cliente. Los cambios de la aplicación envían avisos vacíos de datos de pedido por Supabase Realtime. Cada vista consulta su API con autorización, también al recuperar el foco y periódicamente si se pierde un aviso. Se requieren permisos de administrador para despachar. No se debe cambiar JWT_SECRET sin prever la pérdida de acceso a comprobantes de invitados.

La API recalcula los importes de demostración en COP con lib/products.json. Ninguna compra simulada modifica las existencias, las ventas administrativas ni los pedidos reales. El comprobante no sirve como prueba de pago. Los datos de contacto y dirección del formulario no se transmiten. El carrito puede sincronizarse con la cuenta si ya existe shop_carts.

Las seis gafas y las seis gorras están publicadas en lib/products.json con un faceModel por producto. Las imágenes de estudio son renders de esos GLB, generados con blender -b -P scripts/blender/accessories.py. El seguimiento facial procesa el video localmente. Las compras de accesorios comparten el flujo simulado de las prendas.
