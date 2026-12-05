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


### Cámara con seguimiento local

Desde la ficha, **Probarme con la cámara** abre la cámara y carga el modelo texturizado. El seguimiento con MediaPipe se ejecuta en el navegador. El polo es la única prenda habilitada para la cámara.

Three.js proyecta la malla con una cámara de perspectiva y usa los puntos de imagen y la profundidad estimada por MediaPipe para orientar los huesos. Volúmenes invisibles de brazos y manos escriben en el búfer de profundidad para dejar ver el vídeo cuando pasan delante. La oclusión es aproximada; las extremidades ocultas, los cruces y los giros rápidos pueden degradar el seguimiento. No hay simulación de tela ni validación de talla.

El **Polo de rayas** del probador usa la geometría, las UV y la textura de “T-shirt” de Hyperrealitystudio. Adaptamos su escala y añadimos pesos para cadera, pecho y brazos. [Modelo original](https://sketchfab.com/3d-models/t-shirt-7c8a4dede482474fa5a74f24c6fc5e81) · [Licencia CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

### Catálogo y portada

La portada abre directamente el probador con cámara. El visitante también puede recorrer las imágenes del catálogo, consultar precios y abrir una ficha. El filtro **Con probador virtual** utiliza la misma compatibilidad que la ficha. Actualmente corresponde al polo de rayas.

Los productos de la colección digital se mantienen en `lib/studio-collection.ts`. Las prendas de inventario conservan sus datos en Supabase. La imagen editorial de la portada se generó para TRYON WEB. Las tarjetas usan las imágenes de cada prenda o una ilustración de categoría cuando falta la fotografía.
