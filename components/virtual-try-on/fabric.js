import * as T from "three"

// Project CC0 fabric scans in bind space. Using the original position keeps
// the threads attached to the cloth as the skeleton bends the sleeves.
const materials = {
  Lana: ["poly_wool_herringbone", 1.55],
  "Algodón piedra": ["knitted_fleece", 1.1],
  Twill4: ["poly_wool_herringbone", .72],
  Twill5: ["knitted_fleece", .65],
}
const canvas = ["denim_fabric", .85]
export function finishFabric(material) {
  const profile = materials[material.name] ?? (material.name.startsWith("Twill") ? canvas : null)
  if (!profile || material.userData.weave) return
  const [name, repeats] = profile
  const map = new T.TextureLoader().load(`/probador/materiales/${name}.webp`, () => {
    if (material.userData.weave !== map) return
    map.wrapS = map.wrapT = T.RepeatWrapping
    material.onBeforeCompile = shader => {
      material.userData.patchCloth?.(shader)
      shader.uniforms.fabric = {value: map}
      shader.uniforms.repeats = {value: repeats}
      const varyings = "varying vec3 clothPos; varying vec3 clothWeight;\n"
      shader.vertexShader = varyings + shader.vertexShader.replace("#include <begin_vertex>", `
        #include <begin_vertex>
        clothPos = position;
        clothWeight = pow(abs(normal), vec3(4.));
      `)
      // Packed linear texture: red = luminance, green/blue = normal XY.
      shader.fragmentShader = varyings + "uniform sampler2D fabric; uniform float repeats;\n" +
        shader.fragmentShader.replace("#include <map_fragment>", `
          #include <map_fragment>
          vec3 w = clothWeight / max(.001, dot(clothWeight,vec3(1.)));
          vec3 p = clothPos * repeats;
          vec3 weave = texture2D(fabric,p.zy).rgb*w.x +
                       texture2D(fabric,p.xz).rgb*w.y +
                       texture2D(fabric,p.xy).rgb*w.z;
          diffuseColor.rgb *= .74 + .52 * weave.r;
        `).replace("#include <normal_fragment_maps>", `
          #include <normal_fragment_maps>
          vec2 slope = weave.gb - .5;
          vec3 thread = w.x*vec3(0.,slope.y,slope.x) + w.y*vec3(slope.x,0.,slope.y) + w.z*vec3(slope,0.);
          normal = normalize(normal + .53 * mat3(viewMatrix) * thread);
        `)
    }
    material.needsUpdate = true
  })
  material.userData.weave = map
  material.addEventListener("dispose", () => {
    delete material.userData.weave
    map.dispose()
  })
}
