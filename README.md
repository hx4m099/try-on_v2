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


### Preparación de prendas para el probador

La ficha en `/productos/[id]` obtiene la fotografía, la galería, los colores, las tallas y los Lens del catálogo. Camera Kit carga el Lens publicado cuando se activa la cámara. El cuerpo es el de la persona en el vídeo. La selección de talla sirve como referencia de catálogo. Para revisar el tejido sin cámara, abre una fotografía y usa **Ampliar foto**.

1. En Blender, parte de patrones y medidas reales por talla. Comprueba largos, holguras y silueta sobre un cuerpo de referencia en metros. Aplica rotación y escala antes del rigging. Conserva el original de alta resolución.
2. Prepara una malla ligera con UV sin estiramientos y normales coherentes. Representa el volumen principal y los pliegues grandes con geometría. Hornea costuras y trama en un mapa normal. Usa color base en sRGB y normal y rugosidad como datos lineales. Reserva la transparencia para los tejidos que la necesiten.
3. Exporta una copia GLB con materiales PBR, texturas y, cuando corresponda, esqueleto y pesos. Comprueba orientación, escala y deformaciones tras reimportar. Empieza con texturas de 1K y mide el peso y el tiempo de carga en móvil. Verifica la compatibilidad del importador de Lens Studio antes de activar compresión de malla o texturas.
4. En Lens Studio, vincula la prenda al seguimiento corporal, calibra oclusión e iluminación y prueba brazos cruzados, perfil, movimiento y distintas distancias. Publica el Lens en el grupo de Camera Kit y asocia su identificador a la prenda y al color en inventario.
5. Para validar ajuste y caída hacen falta tablas de medidas por prenda y cuerpo, pesos de rigging revisados y pruebas físicas del tejido (elasticidad, espesor y flexión). Conserva fotos de referencia y compara en dispositivos reales antes de describir un ajuste como verificado.
