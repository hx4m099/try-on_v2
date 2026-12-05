# Verificación independiente de TRYON WEB

Revisé la aplicación Next.js compilada en Chromium 156 para Linux, con escritorio de 1280 × 900 y un móvil táctil emulado de 390 × 844. Seleccioné las siete prendas en la página de inicio, abrí cada ficha y capturé frente, perfil y espalda. El selector, la miniatura activa, la ficha y el archivo vestido coincidieron en los siete casos. El movimiento de entrada comprobado es un giro breve del encuadre. El cuerpo mantiene una pose fija.

[Hoja de contacto de las siete prendas](siete-prendas.jpg) · [Inicio de escritorio](inicio-escritorio.jpg) · [Catálogo móvil](catalogo-movil.jpg) · [Vista de perfil en móvil](movil-capa-perfil.jpg)

## Prendas

| Producto | Precio mostrado, COP | Comprobación visual |
| --- | ---: | --- |
| Vestido midi granate | 219.900 | Vestido continuo de manga media, con falda hasta media pantorrilla. En la captura final desaparecieron las cuñas oscuras que atravesaban ambas caderas. |
| Vestido corto jade | 179.900 | Vestido verde de manga más corta y bajo sobre la rodilla. Revisé la cadera también de perfil. |
| Polo de rayas | 89.900 | Cuello, mangas, delantero y espalda diferenciados. La franja blanca posterior queda limpia del vaquero y el brazo sale de la abertura. La manga queda holgada y deja ver el interior desde un lateral. |
| Falda plisada | 129.900 | Pliegues y cintura distinguibles al girar. La combinación conserva la blusa y el vaquero visibles por debajo de la falda. |
| Capa corta | 169.900 | Cae desde ambos hombros, deja libres los brazos y termina sobre la cintura. La blusa interior se ve rosa bajo la capa. |
| Chaqueta Metro Shell | 560.000 | Manga continua hasta la muñeca. En la última revisión desaparecieron los escalones de los codos, los salientes de las axilas y las franjas de piel que se veían en el antebrazo. |
| Guayabera Lima | 210.000 | Color lima, cuello, bolsillos y mangas cortas distinguibles en el mismo cuerpo. |

Los cinco primeros son productos de la colección digital. Los dos últimos corresponden a filas presentes en la respuesta pública de inventario e identificadas como demostración en la interfaz. La comparación comprueba la correspondencia con las representaciones digitales del catálogo. Para evaluar la fidelidad a una prenda física harían falta fotografías de referencia, medidas y patrones del fabricante.

## Pruebas en navegador

| Caso y pasos | Resultado |
| --- | --- |
| Alternar selecciones entre miniaturas y desplegable. Comprobar el nombre, categoría, producto activo, URL del modelo y encabezado de la ficha. Hacer tres cambios rápidos. | Aprobado en los siete. El último cambio se mantiene al terminar las cargas. |
| Pulsar Frente, Perfil y Espalda en cada prenda. Comparar capturas y leer la órbita efectiva del visor. | Aprobado a 0°, 90° y 180°. El cuerpo y la ropa permanecen alineados durante el giro. |
| Arrastrar, acercar, alejar, girar y pausar. | Aprobado. El arrastre cambió ambas coordenadas de la cámara. El zoom cambió la distancia y el campo visual. El ángulo de la plataforma dejó de variar al pausar. |
| Entrar con movimiento normal, seguir el enlace al probador en vivo y repetir con movimiento reducido. | Aprobado. Se observó la transición de −24° a 0° y el revelado de la sección al desplazar la página. Con movimiento reducido se abrió de frente. La tecla Intro activó la vista de perfil. No hay pasos ni saludo animado de la mano. |
| Cambiar de prenda y girarla con controles táctiles a 390 × 844. Abrir catálogo y ficha. | Aprobado. La página no desbordó el ancho disponible. |
| Aplicar “Con probador virtual” en el catálogo. Abrir enlace profundo desde la ficha del inventario y probar un identificador incompatible. | Aprobado. Aparecieron siete tarjetas con imagen, precio y ficha. El enlace válido seleccionó la prenda y el inválido mostró el aviso de disponibilidad. Blazer Graphite indica que carece de modelo compatible. |
| Demorar la descarga, bloquear el archivo, probar Reintentar y desactivar WebGL2. | Aprobado. Durante la espera hubo póster, progreso y enlace a ficha. Pasados 20 segundos apareció la alternativa. Al recuperar la red, Reintentar cargó el modelo. Al deshabilitar WebGL2 quedaron el póster y los enlaces sin la excepción de JavaScript detectada en la primera revisión. |
| Devolver inventario vacío y filtrar por un texto sin coincidencias. | Aprobado. Se conservaron las cinco prendas digitales, y la búsqueda vacía mostró el mensaje de ausencia de productos. |
| Acceder como visitante, cliente y administrador. Abrir Configuración desde el menú y esperar. Probar formularios de acceso y registro. | Aprobado con datos de prueba. Visitante y cliente quedaron fuera de Dashboard. El administrador entró y Configuración permaneció abierta. Login mostró el error del servicio simulado y Registro validó los campos obligatorios. |
| Abrir la cámara desde la ficha del polo. Detener, reiniciar y cerrar. Simular permiso denegado. | Aprobado con una cámara sintética de Chromium a 640 × 480. El vídeo avanzó, la pista pasó a estado finalizado al detenerla y el permiso denegado mostró instrucciones. El patrón de esta cámara carece de cuerpo humano. No se verificó la exactitud de la talla ni el ajuste sobre una persona física. |
| Abrir “Explorar en 3D” desde el estudio y cerrar el visor. | Aprobado. Cargó la falda aislada y desmontó su visor al cerrarlo. |

## Ejecución, datos y límites

- Playwright operó un Chromium real con WebGL2 por software. Se utilizaron compilaciones locales de producción en los puertos 3120, 3122 y 3124. La corrección final de polo, capa y chaqueta se revisó en el 3124 con un contexto de navegador limpio. Los archivos JSON de esta carpeta registran los resultados de cada caso y los eventos de consola/red.
- El catálogo se alimentó de una copia de las respuestas públicas GET de productos, categorías y fichas de try-on-v2.vercel.app, interceptadas en el navegador local. Para verificar roles, una segunda instancia de la misma compilación validó cookies JWT de prueba firmadas con un secreto efímero y un servidor de datos local vacío. Las respuestas de perfil y preferencias de la interfaz también fueron locales. Queda pendiente una prueba de acceso real con una cuenta autorizada en producción. No se crearon cuentas ni se modificaron datos externos.
- La compilación generó las 42 páginas estáticas. La ejecución independiente de TypeScript terminó correctamente y ESLint registró 0 errores y 26 advertencias. El repositorio no declara un script de pruebas automatizadas en package.json.
- En los recorridos finales de selección y giro no se registraron respuestas HTTP de error ni excepciones de página. Las pruebas de fallo provocaron deliberadamente un error de descarga del modelo y un 401 del formulario de acceso. La biblioteca de cámara también registró el mensaje de inicialización de TensorFlow Lite.
- El avatar tiene texturas de rostro y ropa, pero la pose es fija y varias telas tienen poca variación en el pliegue. No se verificaron una caída física, un saludo articulado ni tallaje corporal exacto. Tampoco se midió el rendimiento en un teléfono físico ni se probó Safari. Las imágenes y precios acreditan cómo se muestran en la versión comprobada.

## Evidencia y reproducción

Abrir el inicio, escoger la prenda y usar sucesivamente Frente, Perfil y Espalda. Los archivos `1-Frente.jpg` a `7-Espalda.jpg` siguen el orden de la tabla. La carpeta `antes` conserva la primera pasada con los defectos devueltos a implementación. Para reproducir el fallo de red, bloquear la petición del glTF en el navegador, recargar, retirar el bloqueo y pulsar Reintentar.

[Carga lenta](carga-lenta.jpg) · [Descarga fallida con reintento](error-modelo.jpg) · [Configuración con sesión de prueba](configuracion-admin.jpg) · [Resultados de los siete looks](looks-resultados.json) · [Controles del catálogo](catalogo-resultados.json) · [Resultados de fallos](fallos-resultados.json) · [Última inspección visual](visuales-resultados.json)
