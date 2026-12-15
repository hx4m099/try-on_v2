# Prendas de cámara

Inventario de la colección activa. De los doce productos, el blazer y el buzo piedra tienen modelo para cámara. Las vistas WebP del catálogo no se usan en el render de cámara.

| Modelo | Tamaño | Triángulos | Rig y mangas | Materiales e imágenes |
|---|---:|---:|---|---|
| [Jacket de Aumkar.Rane](https://sketchfab.com/3d-models/22d1f6c446d145d0ad63250238069904), fuente local /tmp/tee-blazer.glb | 9.094.660 B | 180.460 | Sin rig, paneles de mangas separados | 28 materiales, 2 imágenes |
| /probador/ropa/blazer.glb | 419.108 B | 46.878 | Cadera, pecho, brazos y antebrazos. Los puños siguen las muñecas | Lana y cobre PBR sin mapas |
| [Hoodie de Alexander Kurmanin](https://sketchfab.com/3d-models/d51e89bfa33646ba8771ddf972dc1af2), fuente local /tmp/tee-campus.glb | 10.135.752 B | 151.900 | Sin rig, piezas distribuidas entre varias mallas sin dos mangas aisladas listas para animar | 3 materiales, 3 imágenes |
| /probador/ropa/piedra.glb | 324.964 B | 34.245 | Cadera, pecho, brazos y antebrazos con pesos por conectividad | Algodón PBR sin mapas |
| /probador/ropa/polo.glb, muestra fuera del catálogo activo | 2.110.088 B | 54.381 | Cadera, pecho y dos brazos, mangas con pesos | 1 material y 1 imagen |

Los archivos temporales originales se obtuvieron de los modelos enlazados y no se distribuyen en el proyecto. Ambos bajo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Faltan modelos de suéter trenzado, canalé, cuello alto y clásico, chaqueta denim, acolchada y de campo, buzo esencial, con cremallera y deportivo. Se marcan los diez con tryon false.

Para regenerar el blazer, instala en un entorno de herramientas @gltf-transform/core, @gltf-transform/functions y @gltf-transform/extensions 4.5.1 y meshoptimizer 1.3.0. Ejecuta desde ese entorno una copia de scripts/rig-blazer.mjs con Node y dos argumentos, la ruta del GLB original y la de salida. Los pesos dependen de los nombres de paneles de esta versión.

Para el buzo ejecuta `blender -b -P scripts/blender/hoodie_fit.py -- original.glb limpio.glb` y pasa al mismo script Node los argumentos `limpio.glb public/probador/ropa/piedra.glb hoodie`. El corte de las sisas está calibrado para esta malla.

En desarrollo abre /probador?calibrar=1. Ajusta escala, altura, profundidad y giro. Descarga products.json y revisa el bloque tryon antes de reemplazar lib/products.json. Los anclajes usan metros en la pose de reposo con origen en la cadera. Las tallas indican holgura visual. La oclusión se aproxima con volúmenes de profundidad y el forro interior de la sisa es una aproximación geométrica.
