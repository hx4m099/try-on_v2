import { createFringe } from "./fringe"
import { HairFit, prepareCrown, seatHat } from "./hair-fit"
import { HandOccluder } from "./hand-occluder"
import { LensReflection } from "./lens-reflection"
import { HeadLight } from "./head-light"
import { HeadFit } from "./head-fit"
import { finishFabric } from "./fabric"
import * as T from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js"

// Soften the lenses against the live image and add more tint at the brow.
function finishMaterial(node, reflection) {
  if (!node.isMesh) return
  const material = node.material
  node.castShadow = material.name !== "Smoke"
  node.receiveShadow = true
  if (material.name === "Smoke") {
    reflection.attach(material)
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
    this.hands = new HandOccluder()
    this.scene.add(this.hands)
    this.head = new T.Group()
    this.fit = new HeadFit()
    this.hair = new HairFit()
    this.fringe = createFringe(this.hair, this.renderer.getContext().getContextAttributes()?.antialias)
    this.head.add(this.fringe)
    this.lighting = new HeadLight()
    this.reflection = new LensReflection()
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = T.PCFShadowMap
    this.shadow = new T.ShadowMaterial({ opacity: .16, depthWrite: false })
    // Depth only. Separate the brow and skull so the far arm of the
    // glasses disappears without cutting through the near lens.
    const occlude = (x, y, z, rx, ry, rz, receive = true) => {
      const mask = new T.Mesh(
        new T.SphereGeometry(1, 32, 24),
        new T.MeshBasicMaterial({ colorWrite: false }),
      )
      mask.scale.set(rx, ry, rz)
      mask.position.set(x, y, z)
      mask.renderOrder = -1
      this.head.add(mask)
      if (!receive) return mask
      // Only the nearest visible skin surface receives the projected shadow.
      const receiver = new T.Mesh(mask.geometry, this.shadow)
      receiver.receiveShadow = true
      receiver.renderOrder = -2
      mask.add(receiver)
    }
    occlude(0, -.025, -.073, .068, .095, .067)
    occlude(0, .002, -.097, .071, .096, .088)
    this.ears = [-1, 1].map(side =>
      occlude(side * .071, -.02, -.116, .013, .033, .033, false)
    )
    this.fill = new T.HemisphereLight(0xffffff, 0xcfc9bf, 2)
    this.scene.add(this.head, this.fill)
    const light = new T.DirectionalLight(0xffffff, 3)
    light.position.set(1, 2, 3)
    this.keyLight = light
    light.castShadow = true
    light.shadow.mapSize.set(256, 256)
    light.shadow.bias = -.0006
    light.shadow.radius = 2.4
    this.scene.add(light, light.target)
    const rim = new T.DirectionalLight(0xfff4dc, 1.15)
    rim.position.set(-2,1,-2)
    this.rim = rim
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
        if (slot === "hat") prepareCrown(scene)
        // Paint the cap first, then the depth-only fringe, then the glasses.
        // This keeps the solid visor intact even where it dips below the band.
        scene.traverse(node => {
          finishMaterial(node, this.reflection)
          if (node.isMesh && slot === "glasses") node.renderOrder = 2
        })
        part.object = scene
        this.head.add(scene)
      },
      undefined,
      () => {
        part.failed = true
      },
    )
  }
  draw(result, glasses, hat, w, h, frame, hands) {
    this.load("glasses", glasses)
    this.load("hat", hat)
    const pts = result.faceLandmarks[0],
      matrix = result.facialTransformationMatrixes[0]
    const active = Object.values(this.parts).filter((p) => p.url)
    const now = performance.now()
    const loaded = active.every(p => p.object)
    // A palm over the eyes can briefly hide facial landmarks. Hold the last
    // pose only during nearby hand contact, never a previous video frame.
    if (
      (!pts || !matrix) && loaded && this.ready && now - this.lastPose < 180 &&
      w === this.fit.width && h === this.fit.height
    ) {
      this.hands.update(hands, w, h, this.fit, this.camera)
      if (this.hands.visible) {
        this.renderer.render(this.scene, this.camera)
        return "Seguimiento activo"
      }
    }
    if (!pts || !matrix || !loaded) {
      this.reflection.clear()
      this.hands.visible = false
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
    if (!this.ready) {
      this.fit = new HeadFit()
      this.hair.reset()
    }
    const pose = this.fit.update(pts, matrix.data, w, h, now)
    if (!pose) {
      this.reflection.clear()
      this.hands.visible = false
      this.renderer.clear()
      this.ready = false
      return "Encuadra tu rostro"
    }
    this.head.quaternion.copy(pose.rotation)
    this.head.position.copy(pose.position)
    this.head.scale.setScalar(pose.scale)
    this.parts.glasses?.object?.position.copy(pose.glasses)
    this.ears.forEach((ear, i) => ear.position.copy(pose.ears[i]))
    this.bridge = pts[168]
    this.lastPose = now
    this.hands.update(hands, w, h, pose, this.camera)
    this.hair.update(frame, pose, now, this.hands.visible)
    const hatModel = this.parts.hat?.object
    if (hatModel) seatHat(hatModel, pose.hat, this.hair.width, this.hair.height)
    this.fringe.visible = this.hair.active.value
    this.fringe.material.uniforms.band.value = hatModel ? hatModel.position.y + .003 : .055
    this.lighting.update(this, now)
    if (glasses) this.reflection.update(frame, pts, now)
    else this.reflection.clear()
    const {x = 0, y = 0} = this.lighting.current ?? {}
    const light = this.keyLight
    const extent = pose.scale * .25
    light.target.position.copy(pose.position)
    light.position.set(1.65*x, .85+1.45*y, 1.55).normalize()
      .multiplyScalar(extent*2).add(pose.position)
    // Keep shadow texel density constant as the face moves closer.
    Object.assign(light.shadow.camera, {
      left: -extent, right: extent, bottom: -extent, top: extent,
      near: extent*.5, far: extent*3.5,
    })
    light.shadow.normalBias = extent*.005
    light.shadow.camera.updateProjectionMatrix()
    this.ready = true
    this.renderer.render(this.scene, this.camera)
    return "Seguimiento activo"
  }
  dispose() {
    this.dead = true
    this.reflection.clear()
    this.hands.dispose()
    this.hair.dispose()
    this.keyLight.shadow.dispose()
    dispose(this.head)
    this.panorama?.dispose()
    this.studio.dispose()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
  }
}
