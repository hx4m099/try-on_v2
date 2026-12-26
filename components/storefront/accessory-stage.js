// Only requested for a selected accessory. The same GLB is used on camera.
import * as T from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { finishFabric } from "@/components/virtual-try-on/fabric"

export function accessoryStage(canvas, url, ready, fail) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-1, 1, 1.2, -1.2, 0.01, 30)
  camera.position.set(0, 0, 6)
  const lamp = new T.DirectionalLight(0xfff9f2, 2.3)
  lamp.position.set(-3, 4, 4)
  const rim = new T.DirectionalLight(0xffe9cd, 2.1)
  rim.position.set(2, 3, -3)
  const pivot = new T.Group()
  scene.add(pivot, lamp, rim, new T.HemisphereLight(0xfffaf4, 0xddd0c5, 1.55))
  let disposed = false,
    loaded = false
  function draw() {
    if (loaded && !disposed) renderer.render(scene, camera)
  }
  const environment = new T.TextureLoader().load("/probador/materiales/estudio.webp", (texture) => {
    if (disposed) return
    texture.mapping = T.EquirectangularReflectionMapping
    scene.environment = texture
    draw()
  })
  environment.colorSpace = T.SRGBColorSpace
  function release(root) {
    root.traverse((node) => {
      if (!node.isMesh) return
      node.geometry.dispose()
      node.material.dispose()
    })
  }
  new GLTFLoader().load(
    url,
    ({ scene: model }) => {
      if (disposed) {
        release(model)
        return
      }
      const box = new T.Box3().setFromObject(model)
      const size = box.getSize(new T.Vector3())
      model.position.sub(box.getCenter(new T.Vector3()))
      const cap = size.y > size.x * 0.56
      pivot.scale.setScalar(2.05 / Math.hypot(size.x, size.z * 0.72))
      pivot.add(model)
      model.traverse((node) => {
        if (!node.isMesh) return
        const mat = node.material
        if (mat.name.startsWith("Twill")) finishFabric(mat)
        if (mat.name === "Smoke") {
          mat.metalness = 0.2
          mat.roughness = 0.12
          mat.envMapIntensity = 0.6
        }
      })
      loaded = true
      ready((angle) => {
        pivot.rotation.set(cap ? 0.09 : 0.19, (-angle * Math.PI) / 180, 0, "XYZ")
        draw()
      })
    },
    undefined,
    () => {
      if (!disposed) fail()
    },
  )
  return () => {
    disposed = true
    release(scene)
    environment.dispose()
    renderer.dispose()
  }
}
