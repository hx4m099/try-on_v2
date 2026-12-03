<p align="center">
  <img src="https://github.com/pagalvan/TryOnWeb/blob/main/public/logo.png" width="150" alt="Logo"/>
</p>

---

Sistema de gestión de inventario con probador virtual


Previsualizacion del Frontend
```bash
git clone https://github.com/pagalvan/TryOnWeb.git
cd TryOnWeb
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


### Prendas de Blender en el estudio 3D

La portada incluye dos muestras editables en `design/`, con sus exportaciones GLB y vistas previas WebP en `public/prendas/`. Las fotografías, medidas, colores y modelos de los productos del catálogo se administran por separado.

1. Abre la prenda en Blender. Trabaja en metros, aplica escala y rotación y conserva la silueta y los pliegues grandes en la geometría. Para prendas comerciales, prepara UV, color base en sRGB, rugosidad y normales en espacio lineal. Usa transparencia solo donde lo exija el tejido.
2. Selecciona solo las mallas de la prenda y exporta glTF 2.0 en formato GLB, con modificadores aplicados, materiales y texturas integrados. Comprueba orientación, costuras y tamaño después de reimportar. Las muestras usan materiales PBR y pesan menos de 1 MB por GLB.
3. Guarda el archivo en `public/prendas/` o en almacenamiento HTTPS que permita CORS desde el sitio. En inventario, pega la ruta o URL en **Modelo de la prenda (.glb)**. La API guarda `metadata.model_url` en el producto. El catálogo identifica los productos con modelo y la ficha descarga el visor y el GLB al pulsar **Explorar en 3D**.
4. En el visor, arrastra para girar, pellizca para acercar o usa los botones. Con teclado, enfoca el modelo y usa las flechas para girar. La ficha conserva las fotos como alternativa y la prueba fotográfica con IA.

El estudio permite inspeccionar la prenda. Para estimar cómo viste a una persona hacen falta un cuerpo calibrado, patrones y medidas reales por talla, rigging y propiedades del tejido para validar la deformación y las colisiones.

### Cámara con seguimiento local

Desde la ficha, **Probarme con la cámara** carga MediaPipe Tasks Vision 0.10.22-rc.20250304 y Pose Landmarker Lite (float16) desde el propio sitio. El vídeo permanece en memoria. La selección utiliza los productos de la API existente. Los seis SKU de demostración tienen siluetas aproximadas. Para otra prenda se puede definir en metadata un tryon_style (blazer, jacket, shirt, top, jogger o glasses) y un tryon_color hexadecimal.

El dibujo sigue puntos corporales en el plano de la cámara. Se pierde si los anclajes dejan de ser visibles. No calcula medidas ni simula tela u oclusión. Los GLB de falda y capa tienen dos mallas con materiales y carecen de esqueleto y pesos. Para vestir esas mallas se necesita calibrar los anclajes, la escala y la orientación sobre un cuerpo de referencia y preparar pesos y oclusión. Continúan disponibles para inspección en el visor secundario.

Cuando el catálogo enlaza exactamente uno de los dos GLB incluidos, el probador utiliza su render con transparencia: la falda sigue las caderas y la capa sigue los hombros. Esta proyección conserva la silueta frontal. El visor 3D sigue mostrando la malla completa.
