# Tejidos y reflejos de TryOn

Fuentes de [Poly Haven, CC0](https://polyhaven.com/license). Las muestras del apartado «Material orientativo» son referencias del acabado digital, no fotografías de las unidades del inventario.

- [Poly Wool Herringbone](https://polyhaven.com/a/poly_wool_herringbone) para el blazer y la boina.
- [Knitted Fleece](https://polyhaven.com/a/knitted_fleece) para el buzo y el gorro de punto.
- [Denim Fabric 03](https://polyhaven.com/a/denim_fabric_03) como referencia de trama de algodón para las gorras.
- [Studio Small 08](https://polyhaven.com/a/studio_small_08) para reflejos, reducido a 1024 × 512.

En `public/probador/materiales`, los archivos de detalle son recortes del mapa difuso. Para el shader, se empaqueta a 512 × 512 la luminancia del difuso con contraste normalizado en rojo y las componentes X e Y de la normal OpenGL en verde y azul. Se proyectan en tres planos en la pose de reposo. La cámara solo aporta una estimación de intensidad y dirección de luz, nunca la imagen de reflexión.

Para regenerar los modelos originales modificados desde la raíz con Blender 4.3:

```sh
ONLY=aviador,beisbol,snapback,trucker blender -b -P scripts/blender/accessories.py
```

El ajuste es visual. El oclusor de cabeza no segmenta el pelo y el rig del torso no simula el peso de la tela.
