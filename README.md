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

Desde la ficha, **Probarme con la cámara** abre la cámara y carga el modelo texturizado. El seguimiento con MediaPipe se ejecuta en el navegador. El polo es la única prenda habilitada para la cámara.

Three.js proyecta la malla con una cámara de perspectiva y usa los puntos de imagen y la profundidad estimada por MediaPipe para orientar los huesos. Volúmenes invisibles de brazos y manos escriben en el búfer de profundidad para dejar ver el vídeo cuando pasan delante. La oclusión es aproximada; las extremidades ocultas, los cruces y los giros rápidos pueden degradar el seguimiento. No hay simulación de tela ni validación de talla.

El **Polo de rayas** del probador usa la geometría, las UV y la textura de “T-shirt” de Hyperrealitystudio. Adaptamos su escala y añadimos pesos para cadera, pecho y brazos. [Modelo original](https://sketchfab.com/3d-models/t-shirt-7c8a4dede482474fa5a74f24c6fc5e81) · [Licencia CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

### Catálogo y portada

La portada enlaza al catálogo completo y al filtro de prendas con cámara. Cada ficha muestra su propio precio, galería y, cuando corresponde, el probador. Las fotos editoriales de la portada ilustran el servicio. Los precios y prendas a la venta proceden del catálogo.

#### Migrar la colección al inventario

Con la conexión de servidor del proyecto, ejecuta `pnpm migrate:studio`, o ejecuta `DataBase/supabase/06_catalogo_probador.sql` en SQL Editor. Ambos métodos importan los cinco productos existentes con SKU estable y precio en COP. Se pueden repetir sin sobrescribir precios o fotos editados. El stock se registra por bodega en Inventario. Las rutas históricas de las fichas apuntan a sus productos importados.

#### Preparar más prendas en Blender

Usa el GLB de referencia en `public/probador/ropa/polo.glb`. El perfil actual está calibrado para prendas de torso con manga corta. Trabaja en metros, exporta Y arriba con el frente hacia +Z y conserva los ejes, el origen en la cadera y las matrices de reposo del archivo de referencia. El pecho queda a 0,48 m de altura. Transfiere los pesos al rig de referencia y revisa el cuello, la sisa y el perfil del cuerpo al levantar los brazos. Exporta un GLB con piel, normales, UV y texturas embebidas.

En **Inventario → Editar producto → Prenda para el probador con cámara**, guarda la ruta local o URL HTTPS pública del GLB (con CORS si es otro dominio). El formulario guarda `metadata.wearable_glb`. El motor comprueba los huesos `hip`, `chest`, `Larm` y `Rarm`. Verifica el ajuste con una persona antes de publicar la prenda. Una falda o prenda larga necesita su propia calibración y pesos. Los IDs históricos de Lens no contienen geometría que se pueda convertir.

#### Cambiar imágenes y movimiento

En `lib/product-media.json`, configura `products` por SKU. Usa fotos de la misma prenda en orden de portada, espalda y detalle. La ficha acepta también `metadata.image_url` y `metadata.gallery` en Supabase. Las miniaturas y el cambio al pasar el puntero aparecen cuando hay varias fotos. Para la portada usa `hero.image`, `hero.alt` y, si dispones de un giro fotografiado, una lista ordenada de 24–36 URLs en `hero.frames`. Con una sola foto se aplica un movimiento editorial suave.

Los tiempos de entrada están en `components/storefront/variants.ts`, el desplazamiento en `components/storefront/site-motion.tsx` y el movimiento de la foto en `app/globals.css`. El ajuste «reducir movimiento» del dispositivo desactiva el giro, la flotación y el desplazamiento suavizado.

Fotos editoriales: [chaqueta de cuero en Unsplash](https://images.unsplash.com/photo-1551028719-00167b16eac5) · [licencia Unsplash](https://unsplash.com/license) · [ejemplo de encuadre en Pexels](https://www.pexels.com/photo/6311613/) · [licencia Pexels](https://www.pexels.com/license/)

### Estudio de giro de la portada

La portada presenta el polo de rayas y la sección de desplazamiento presenta el vestido midi granate. Sus 36 vistas WebP por prenda proceden de escenas del proyecto renderizadas en Blender con la geometría corporal oculta al renderizar. La licencia del cuerpo está en `public/estudio/Rocketbox-LICENSE.txt`. Sustituye las secuencias en `public/editorial/polo` y `public/editorial/vino`, o cambia las rutas en `lib/product-media.json` (hero y featured). Para cambiar la malla del probador edita el GLB vestible en Inventario. Las imágenes editoriales y la malla de cámara son recursos independientes.
Cada giro conserva 36 vistas transparentes de 1600 × 1920 px, con una variante de 640 × 768 en la subcarpeta `compact`. Para repetir el encuadre en Blender, conserva la pose, deja visibles únicamente las mallas de tejido y gira la cámara ortográfica alrededor del centro de la prenda en pasos de diez grados.
