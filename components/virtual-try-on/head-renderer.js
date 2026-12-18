import { finishFabric } from "./fabric"
import * as T from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js"

// Soften the lenses against the live image and add more tint at the brow.
function finishMaterial(node) {
  if (!node.isMesh) return
  const material = node.material
  if (material.name === "Smoke") {
    material.side = T.DoubleSide
    material.transparent = true
    material.depthWrite = false
    material.forceSinglePass = true
    material.metalness = .13
    material.roughness = .09
    material.envMapIntensity = .78
    const positions = node.geometry.attributes.position
    const tint = new Float32Array(positions.count * 4)
    for(let i=0;i<positions.count;i++){
      const opacity = T.MathUtils.clamp(.79+positions.getY(i)*7,.57,.95)
      tint.set([1,1,1,opacity],4*i)
    }
    node.geometry.setAttribute("color",new T.BufferAttribute(tint,4))
    material.vertexColors=true
  } else if (material.name.startsWith("Twill")) {
    finishFabric(material)
    material.roughness=.91
    material.envMapIntensity=.24
  } else if (material.name==="Copper") {
    material.envMapIntensity=1.65
  }
}

const loader = new GLTFLoader()
function dispose(root) {
  root?.traverse((o) => {
    if (o.isMesh) {
      o.geometry.dispose()
      o.material.map?.dispose()
      o.material.dispose()
    }
  })
}
export class HeadRenderer {
  constructor(canvas) {
    this.renderer = new T.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
    })
    this.scene = new T.Scene()
    const room = new RoomEnvironment()
    const pmrem = new T.PMREMGenerator(this.renderer)
    this.studio = pmrem.fromScene(room, .03, .1, 100, {size:64})
    this.scene.environment=this.studio.texture
    // Keep the generated room as fallback if the photographic environment fails.
    new T.TextureLoader().load("/probador/materiales/estudio.webp", texture => {
      if (this.dead) { texture.dispose(); return }
      texture.mapping = T.EquirectangularReflectionMapping
      texture.colorSpace = T.SRGBColorSpace
      this.panorama = this.scene.environment = texture
    })
    pmrem.dispose()
    room.dispose()
    this.camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 4000)
    this.camera.position.z = 2000
    this.head = new T.Group()
    const mask = new T.Mesh(
      new T.SphereGeometry(1, 32, 24),
      new T.MeshBasicMaterial({ colorWrite: false }),
    )
    mask.scale.set(0.068, 0.1, 0.082)
    mask.position.set(0, 0.006, -0.093)
    mask.renderOrder = -1
    this.head.add(mask)
    this.scene.add(this.head, new T.HemisphereLight(0xffffff, 0xcfc9bf, 2))
    const light = new T.DirectionalLight(0xffffff, 3)
    light.position.set(1, 2, 3)
    this.keyLight = light
    this.scene.add(light)
    const rim = new T.DirectionalLight(0xfff4dc, 1.15)
    rim.position.set(-2,1,-2)
    this.scene.add(rim)
    this.parts = {}
  }
  load(slot, url) {
    if (this.parts[slot]?.url === url) return
    const old = this.parts[slot]?.object
    if (old) {
      this.head.remove(old)
      dispose(old)
    }
    const part = (this.parts[slot] = { url })
    if (!url) return
    loader.load(
      url,
      ({ scene }) => {
        if (this.dead || this.parts[slot] !== part) {
          dispose(scene)
          return
        }
        scene.traverse(finishMaterial)
        part.object = scene
        if (slot === "hat") {
          scene.position.set(0, 0.059, -0.091)
          scene.scale.y = 0.89
        }
        this.head.add(scene)
      },
      undefined,
      () => {
        part.failed = true
      },
    )
  }
  draw(result, glasses, hat, w, h) {
    this.load("glasses", glasses)
    this.load("hat", hat)
    const pts = result.faceLandmarks[0],
      matrix = result.facialTransformationMatrixes[0]
    const active = Object.values(this.parts).filter((p) => p.url)
    if (!pts || !matrix || !active.every((p) => p.object)) {
      this.renderer.clear()
      this.ready = false
      return active.some((p) => p.failed)
        ? "Error al cargar el accesorio"
        : !pts
          ? "Encuadra tu rostro"
          : "Cargando accesorio…"
    }
    if (
      this.renderer.domElement.width !== w ||
      this.renderer.domElement.height !== h
    ) {
      this.renderer.setSize(w, h, false)
      Object.assign(this.camera, {
        left: -w / 2,
        right: w / 2,
        top: h / 2,
        bottom: -h / 2,
      })
      this.camera.updateProjectionMatrix()
    }
    const q = new T.Quaternion()
      .setFromRotationMatrix(new T.Matrix4().fromArray(matrix.data))
      .normalize()
    const point = (i) =>
      new T.Vector3((pts[i].x - 0.5) * w, (0.5 - pts[i].y) * h, -pts[i].z * w)
    const bridge = point(168)
    bridge.z = 0
    const scale = point(234).distanceTo(point(454)) / 0.143
    const t = this.ready ? 0.46 : 1
    this.head.quaternion.slerp(q, t)
    this.head.position.lerp(bridge, t)
    this.head.scale.lerp(new T.Vector3().setScalar(scale), t)
    this.ready = true
    this.renderer.render(this.scene, this.camera)
    return "Seguimiento activo"
  }
  dispose() {
    this.dead = true
    dispose(this.head)
    this.panorama?.dispose()
    this.studio.dispose()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
  }
}
