# Compra académica

No hacen falta cuentas de pago, tarjeta, correo transaccional ni la migración 07 para presentar una compra. El proyecto sigue usando su configuración habitual de Supabase para autenticación e inventario.

1. En el catálogo abre una de las doce prendas publicadas, selecciona talla y cantidad y pulsa Agregar al carrito.
2. Prueba el cupón TRYON10 para un 10 % de descuento. El límite simulado es de diez unidades por variante en cada compra.
3. En el checkout conserva los datos ficticios, elige envío, acepta las condiciones y pulsa Simular compra.
4. Abre /cuenta/pedidos para consultar o borrar los últimos 30 comprobantes locales.

La API recalcula los importes de demostración en COP con lib/products.json. Ninguna compra simulada modifica las existencias, las ventas administrativas ni los pedidos reales. El comprobante no sirve como prueba de pago. Los datos de contacto y dirección del formulario no se transmiten. El carrito puede sincronizarse con la cuenta si ya existe shop_carts.

Los prototipos de accesorios se habilitan en desarrollo o con NEXT_PUBLIC_ACCESSORY_PREVIEW=1 al compilar. No se venden. Los modelos propios se regeneran con blender -b -P scripts/blender/accessories.py.
