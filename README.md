# TryOn

<p align="center">
  <img src="public/logo.png" width="150" alt="Logo"/>
</p>

---

Sistema de gestión de inventario con probador virtual


Previsualizacion del Frontend
```bash
git clone https://github.com/hx4m099/try-on_v2.git
cd try-on_v2
npm install
npm run dev
```

## Arquitectura

- **Aplicación Next.js 16**: concentra la interfaz y la API utilizando `app/` routes. El código de negocio (autenticación, CRUD, validaciones) vive en `lib/` y se comparte entre componentes y rutas del backend serverless.
- **Supabase**: almacén de datos, autenticación primaria y funciones de recuperación de contraseña. Se conecta mediante el cliente admin (`SUPABASE_SERVICE_ROLE_KEY`).

### Endpoints principales

| Método | Ruta | Descripción |
| --- | --- | --- |
| `POST` | `/api/auth/login` | Autenticación + cookie de sesión |
| `POST` | `/api/auth/register` | Alta de usuarios + perfil en Supabase |
| `POST` | `/api/auth/forgot-password` | Envía link de restablecimiento |
| `POST` | `/api/auth/reset-password` | Actualiza contraseña usando token de Supabase |
| `POST` | `/api/auth/logout` | Limpia la sesión |
| `GET` | `/api/categories` | Listado de categorías |
| `GET` | `/api/products` | Lista productos con stock y categoría |
| `POST` | `/api/products` | Crea producto + stock inicial (solo admin) |
| `PUT` | `/api/products/:id` | Actualiza producto (solo admin) |
| `DELETE` | `/api/products/:id` | Elimina producto (solo admin) |
| `PUT` | `/api/products/:id/stock` | Upsert de inventario por ubicación |
| `DELETE` | `/api/products/:id/stock/:stockId` | Borra registro de inventario |

## Configuración rápida

### Variables de entorno

Dentro de `.env.example` encontrarás las claves necesarias. Crea un archivo `.env.local` en la raíz y completa:

```bash
cp .env.example .env.local
```

- `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`: claves públicas del proyecto Supabase.
- `SUPABASE_SERVICE_ROLE_KEY`: clave de servicio (solo uso en el servidor Next.js).
- `JWT_SECRET`: secreto para firmar el token de sesión del panel.
- `NEXT_PUBLIC_SITE_URL`: URL base usada para componer el enlace de recuperación de contraseña (ej. `http://localhost:3000`).
- `NEXT_PUBLIC_API_BASE_URL`: opcional; deja vacío si la API corre en el mismo dominio.

### Ejecutar el proyecto

```bash
npm install
npm run dev
```

## Contributors
<table>
  <tr>
    <td align="center">
      <img src="https://avatars.githubusercontent.com/u/70029149?v=4" width="100"/><br />
      <a href="https://github.com/pagalvan">Pablo Galván</a><br />
    </td>
    <td align="center">
      <img src="https://avatars.githubusercontent.com/u/202590753?v=4" width="100"/><br />
      <a href="https://github.com/AnyeCOsp23">Anyelin Ospino</a><br />
    </td>
    <td align="center">
      <img src="https://avatars.githubusercontent.com/u/199418886?v=4" width="100"/><br />
      <a href="https://github.com/hx4m099">Hector Lopez</a><br />
    </td>

  </tr>
</table>


### Cámara con seguimiento local

Desde la ficha, **Probarme con la cámara** abre la cámara y carga el modelo texturizado. El seguimiento con MediaPipe se ejecuta en el navegador. La ficha de cada producto indica si admite esta función.

Para las prendas de torso, Three.js usa la pose y la profundidad estimada para orientar los huesos. El blazer y el buzo incluyen una simulación aproximada de la tela. El probador no valida la talla.

Al elegir gafas o gorra se carga [MediaPipe Hand Landmarker, versión 1](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task) desde `public/pose/hand.task` (7,8 MB). Los 21 puntos de cada mano detectada forman una máscara invisible en el búfer de profundidad. El probador deja ver el vídeo en la palma y los dedos, también al capturar una foto. El cálculo se realiza en el dispositivo. Si el detector falla, el seguimiento facial sigue activo.

El [segmentador de cabello de MediaPipe](https://storage.googleapis.com/mediapipe-models/image_segmenter/hair_segmenter/float32/1/hair_segmenter.tflite) se sirve desde `public/pose/hair.tflite`. Al probar accesorios, `public/probador/hair-worker.js` analiza un recorte de la cabeza de 320 × 320 píxeles en el dispositivo. El contraste local ayuda a precisar los bordes del flequillo. Una superficie invisible sigue el giro de la cabeza y deja ver el pelo por delante de los cristales, la montura y las patillas, hasta el borde inferior de la gorra. El contorno también permite estimar la amplitud de la copa. Los mechones muy finos pueden perderse con poca luz o movimientos rápidos. Mira de frente unos instantes para calibrar el ajuste antes de girarte. Las orejas se estiman a partir de las sienes. Si el navegador no admite este procesamiento, se conserva el ajuste base con seguimiento facial. No se calcula la profundidad de cada mechón.

La cámara monocular no mide la distancia absoluta entre mano y cara. El probador trata las manos visibles de tamaño suficiente que se superponen a los accesorios como si estuvieran delante. Puede haber errores con movimientos rápidos, dedos ocultos o manos detrás de la cabeza. Si la mano tapa los ojos, el probador intenta mantener la última pose facial durante un máximo de 180 ms.

El **Polo de rayas** del probador usa la geometría, las UV y la textura de “T-shirt” de Hyperrealitystudio. Adaptamos su escala y añadimos pesos para cadera, pecho y brazos. [Modelo original](https://sketchfab.com/3d-models/t-shirt-7c8a4dede482474fa5a74f24c6fc5e81) · [Licencia CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

### Catálogo y portada

La portada enlaza al catálogo completo y al filtro de prendas con cámara. Cada ficha muestra su propio precio, galería y, cuando corresponde, el probador. La portada presenta el blazer negro cruzado del catálogo. Los precios y prendas a la venta proceden del catálogo.

#### Migrar la colección histórica al inventario

Con la conexión de servidor del proyecto, ejecuta `pnpm migrate:studio`, o ejecuta `DataBase/supabase/06_catalogo_probador.sql` en SQL Editor. Ambos métodos importan los cinco productos existentes con SKU estable y precio en COP. Se pueden repetir sin sobrescribir precios o fotos editados. El stock se registra por bodega en Inventario. Las rutas históricas de las fichas apuntan a sus productos importados.

#### Preparar más prendas en Blender

Usa el GLB de referencia en `public/probador/ropa/polo.glb`. El perfil actual está calibrado para prendas de torso con manga corta. Trabaja en metros, exporta Y arriba con el frente hacia +Z y conserva los ejes, el origen en la cadera y las matrices de reposo del archivo de referencia. El pecho queda a 0,48 m de altura. Transfiere los pesos al rig de referencia y revisa el cuello, la sisa y el perfil del cuerpo al levantar los brazos. Exporta un GLB con piel, normales, UV y texturas embebidas.

En **Inventario → Editar producto → Prenda para el probador con cámara**, guarda la ruta local o URL HTTPS pública del GLB (con CORS si es otro dominio). El formulario guarda `metadata.wearable_glb`. El motor comprueba los huesos `hip`, `chest`, `Larm` y `Rarm`. Verifica el ajuste con una persona antes de publicar la prenda. Una falda o prenda larga necesita su propia calibración y pesos. Los IDs históricos de Lens no contienen geometría que se pueda convertir.

#### Cambiar imágenes y movimiento

La galería de la colección se configura en `lib/products.json`. Para productos anteriores, la ficha también acepta `metadata.image_url` y `metadata.gallery` del inventario.

Los tiempos de entrada están en `components/storefront/variants.ts`, el desplazamiento en `components/storefront/site-motion.tsx` y el movimiento de la foto en `app/globals.css`. El ajuste «reducir movimiento» del dispositivo desactiva el giro, la flotación y el desplazamiento suavizado.


### Créditos de los recursos de temporadas anteriores

Los modelos de camiseta se usan bajo CC BY 4.0. Adaptaciones: encuadre, iluminación, render orbital en Blender, transparencia y compresión WebP. [Mens Baggy T-shirt, Arkify 3D](https://sketchfab.com/3d-models/ef5004219aad4e8f933b6cb39ad48745) · [Tshirt, ajith98adithya](https://sketchfab.com/3d-models/8c838d3ea1e8494396438b5f5dc78ad8) · [Licencia](https://creativecommons.org/licenses/by/4.0/)

Las fotografías del perchero anterior están en `public/editorial/perchero`. Para cambiar una, sustituye el WebP transparente y su miniatura `-mini`. Se recortaron los fondos de cuatro fotografías de Pexels. [Blanca](https://www.pexels.com/photo/12025472/) · [Terracota](https://www.pexels.com/photo/8148577/) · [Negra](https://www.pexels.com/photo/8532616/) · [Rosa](https://www.pexels.com/photo/9558761/) · [Licencia de las fotografías](https://www.pexels.com/license/)

### Colección del catálogo

En `lib/products.json`, cada categoría tiene la propiedad `visible`. Cada prenda tiene SKU, slug, precio en COP y galería. La propiedad `rack` la incluye en el perchero. `rackImage` permite ajustar el recorte al gancho. `spin` apunta a una secuencia de 36 vistas WebP numeradas del 00 al 35, con versiones móviles en `compact/`. La compatibilidad con la cámara se configura por separado en el inventario mediante `metadata.wearable_glb`.

Con las variables de servidor del proyecto configuradas, `pnpm migrate:catalog` registra las categorías y los productos publicados que faltan. Conserva registros existentes, existencias y movimientos. Inventario sigue gestionando precios, disponibilidad y activos AR.

Las imágenes individuales de diez prendas son imágenes generadas para esta colección. Su segunda vista es un detalle. El blazer y el buzo piedra tienen vistas frontal, posterior y giro completo renderizados en Blender a partir de *Jacket*, de Aumkar.Rane, y *Hoodie*, de Alexander Kurmanin. Se adaptaron la lana negra y los botones cobre del blazer, el forro interior antracita, el frente liso de algodón gris piedra del buzo, la iluminación y el encuadre. [Blazer original](https://sketchfab.com/3d-models/22d1f6c446d145d0ad63250238069904) · [Buzo original](https://sketchfab.com/3d-models/d51e89bfa33646ba8771ddf972dc1af2) · [Licencia CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

Para volver a renderizar el blazer con Blender 4.3, descarga el GLB original enlazado arriba y ejecuta `blender -b -P scripts/blender/render_blazer.py -- Jacket.glb public/editorial/blazer`. Genera también las copias WebP de 640 × 768 en `public/editorial/blazer/compact/` para el móvil. El recorte transparente del perchero está en `public/catalogo/blazer-cruzado/perchero.webp`.

El buzo se vuelve a renderizar con `blender -b -P scripts/blender/render_hoodie.py -- Hoodie.glb public/editorial/drape`. Cada giro completo tiene 36 vistas. El perchero utiliza 18 recortes transparentes en la carpeta `giro/` de cada una de estas dos prendas.

## Comercio en pruebas

[Compra académica sin pasarela de pago](docs/tienda-sandbox.md).
