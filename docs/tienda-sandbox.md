# TryOn · Pruebas de comercio

## Preparar un entorno aislado

1. Usar una copia de pruebas de Supabase con las tablas vigentes y las variables de servidor documentadas en README. No pasar la clave de servicio al navegador. Revisar y aplicar una sola vez `DataBase/supabase/07_shop.sql` desde SQL Editor. La migración requiere los roles de Supabase y suma restricciones de inventario.
2. Ejecutar `pnpm migrate:catalog` y después `pnpm exec tsx scripts/seed-shop.ts` con las variables de ese mismo proyecto. El segundo comando importa las variantes con cero unidades, respeta las ya creadas y rellena solo campos nulos. Revisar composiciones, descripciones, precios y medidas con el proveedor.
3. En Inventario, registrar las existencias físicas por bodega. En «Stock por variante» elegir producto, variante y bodega. Asignar unidades incluyendo las reservadas. Se admite una bodega por SKU de variante. Si hay que reducir el total físico, reducir primero la asignación. La suma asignada no puede superar el total físico. La ficha se bloquea si falta información.
4. En Configuración revisar tiempos y costos. Para probar cupones, crear en shop_codes un registro con código en mayúsculas, porcentaje de 1 a 100 y vencimiento futuro. No hay descuentos predeterminados.
5. Wompi Colombia en pruebas. Configurar en Vercel WOMPI_PUBLIC_KEY (pub_test_), WOMPI_INTEGRITY_SECRET (test_integrity_), WOMPI_EVENTS_SECRET (test_events_) y NEXT_PUBLIC_SITE_URL (origen HTTPS sin barra final). En el panel de eventos de prueba registrar el origen seguido de /api/shop/webhook. El endpoint debe ser accesible desde Wompi. No acepta claves productivas. La redirección no confirma pagos. El servidor valida la firma y vuelve a consultar la transacción del sandbox.
6. En Resend verificar dominio. Definir RESEND_API_KEY, SHOP_FROM y SHOP_EMAIL. Se envía confirmación de pago al cliente y a la tienda. Al editar una variante con stock se intentan enviar hasta 20 avisos pendientes. Antes de operar a escala implementar cola y reintentos.
7. Revisar los borradores en /legal/terminos, /legal/privacidad y /legal/envios con asesoría jurídica. Completar razón social, contacto, garantías y políticas. Probar con datos ficticios y sin tarjetas reales.

## Catálogo y cámara

La base de datos es la autoridad de precios, inventario y pedidos. lib/products.json aporta las fichas iniciales, muestras, anclajes y borradores. La portada aún usa los activos editoriales del archivo. Al crear productos desde Inventario usar un SKU estable. El bucket products debe admitir modelos autocontenidos de tipo model/gltf-binary hasta 3 MB. El campo de probador para ropa requiere un esqueleto compatible.

El modo desarrollo o NEXT_PUBLIC_ACCESSORY_PREVIEW=1 al compilar permite evaluar los 12 prototipos de accesorios. No los vende. Los archivos se regeneran desde la raíz con blender -b -P scripts/blender/accessories.py. Son diseños de prueba propios con dos renders WebP de 1600 × 1600 por modelo, sin fotografías comerciales. Los datos del rostro se procesan localmente. La tarea oficial se obtuvo en https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task . El modo de foto sigue limitado a prendas del torso.

Faltan fotos de las 16 referencias nuevas y los colores adicionales de gafas. Sin GLB apto para probar están los suéteres trenzado, canalé, cuello alto, clásico, polo, cárdigan, punto grueso y lana fina, las chaquetas denim, acolchada y de campo y los buzos esencial, con cremallera y deportivo.

## Verificación y límites

- Ejecutar pnpm exec tsc --noEmit, pnpm lint y pnpm build. Para la prueba SQL instalar @electric-sql/pglite 0.6.3 en un directorio temporal, copiar scripts/test-shop.mjs allí y ejecutar el archivo con Node desde la raíz del repo. No usa Supabase real.
- Verificar reserva, rechazo, aprobación, repetición del webhook, correo, recuperación del carrito y permisos con una cuenta de pruebas. Los pedidos pendientes abandonados requieren conciliación manual. El checkout expira en 30 minutos, pero no se libera una reserva basándose solo en el reloj. Confirmar con Wompi antes de cualquier liberación. Los reembolsos no están automatizados.
- La interfaz de gestión permite preparación, envío con guía y entrega. El cambio a pagado solo lo realiza la confirmación verificada. El historial de cuenta no incluye compras anteriores como invitado.
