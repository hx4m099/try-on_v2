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

Desde la ficha, **Probar polo de rayas** abre la cámara y carga el modelo texturizado. El seguimiento con MediaPipe se ejecuta en el navegador. El polo es la única prenda habilitada para la cámara.

Three.js proyecta la malla con una cámara de perspectiva y usa los puntos de imagen y la profundidad estimada por MediaPipe para orientar los huesos. Volúmenes invisibles de brazos y manos escriben en el búfer de profundidad para dejar ver el vídeo cuando pasan delante. La oclusión es aproximada; las extremidades ocultas, los cruces y los giros rápidos pueden degradar el seguimiento. No hay simulación de tela ni validación de talla.

El **Polo de rayas** del probador usa la geometría, las UV y la textura de “T-shirt” de Hyperrealitystudio. Adaptamos su escala y añadimos pesos para cadera, pecho y brazos. [Modelo original](https://sketchfab.com/3d-models/t-shirt-7c8a4dede482474fa5a74f24c6fc5e81) · [Licencia CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

### Probador con avatar en la portada

El vestidor de la portada carga una escena de la modelo por prenda. Las miniaturas, el selector y el enlace a la ficha usan la misma selección. La entrada hace un giro breve de cámara. Con movimiento reducido, la vista comienza de frente.

| Prenda | Fuente del catálogo | Experiencias disponibles |
| --- | --- | --- |
| Vestido midi granate, vestido corto jade | Colección digital del estudio | Avatar, imagen y ficha con precio |
| Polo de rayas | Colección digital del estudio | Avatar, cámara local, imagen y ficha con precio |
| Falda plisada, capa corta | Colección digital del estudio | Avatar, visor de la pieza aislada, imagen y ficha con precio |
| Guayabera Lima y Chaqueta Metro Shell | Productos de demostración del inventario de Supabase | Avatar de referencia cuando el SKU está disponible, imagen y ficha con el precio del inventario |

Los cinco productos digitales y la relación entre SKU y malla se mantienen en `lib/studio-collection.ts`. Las escenas vestidas están en `public/estudio/`. El catálogo muestra imágenes individuales de la prenda. Las fichas consultan por separado la compatibilidad con el avatar, la cámara y el visor de una pieza aislada.

Para incorporar un SKU al avatar, prepara en Blender una escena con la misma escala, orientación y pose que el cuerpo de referencia. Revisa bajo las mangas, en la cadera y en la espalda que la ropa interior quede cubierta. Exporta las mallas glTF, comprueba sus texturas desde el navegador y genera la imagen de catálogo con la misma geometría. Asocia el modelo y la imagen al SKU una vez comprobadas las tres vistas. La URL de un modelo aislado en inventario habilita el visor de producto.

La modelo y sus texturas proceden de Microsoft Rocketbox. Los vestidos, la capa, los ajustes de manga y las vistas de producto se prepararon en Blender. El mapa de normales del tejido es procedural. El diseño del polo conserva el crédito de Hyperrealitystudio indicado arriba. Las escenas vestidas mantienen una pose fija durante la órbita. Para animar esa pose o estimar tallas hacen falta prendas con pesos compatibles, patrones y medidas reales por talla. [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) · [Licencia MIT incluida](public/estudio/Rocketbox-LICENSE.txt)

[Pruebas de escritorio y móvil del vestidor](docs/qa-vestidor/informe.md) · [Comparación de frente, perfil y espalda](docs/qa-vestidor/siete-prendas.jpg)
