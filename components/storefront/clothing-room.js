"use client"

import { useEffect, useRef, useState } from "react"
import * as THREE from "three"
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js"
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js"

export default function ClothingRoom({ products, onInspect }) {
  const host = useRef(null)
  const [unavailable, setUnavailable] = useState(false)
  useEffect(() => {
    const node = host.current
    if (!node || !products.length) return
    let renderer
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false }) }
    catch { setUnavailable(true); return }

    let disposed = false
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.outputColorSpace = THREE.SRGBColorSpace
    node.appendChild(renderer.domElement)
    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0xe7eae6)
    const studio = new RoomEnvironment()
    const pmrem = new THREE.PMREMGenerator(renderer)
    const env = pmrem.fromScene(studio, .04)
    scene.environment = env.texture
    const camera = new THREE.PerspectiveCamera(33, 1, .1, 70)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enablePan = false
    controls.enableZoom = false
    controls.minAzimuthAngle = -.22
    controls.maxAzimuthAngle = .22
    controls.minPolarAngle = 1.36
    controls.maxPolarAngle = 1.55
    controls.target.set(0, 1.28, 0)
    const render = () => { if (!disposed) renderer.render(scene, camera) }
    controls.addEventListener("change", render)
    const resize = new ResizeObserver(() => {
      if (!node.clientWidth || !node.clientHeight) return
      renderer.setSize(node.clientWidth, node.clientHeight)
      camera.aspect = node.clientWidth / node.clientHeight
      camera.position.set(.35, 1.7, Math.max(4.7, (products.length * 1.55 + .8) / (.55 * camera.aspect)))
      camera.updateProjectionMatrix()
      controls.update()
      render()
    })
    resize.observe(node)
    scene.add(new THREE.HemisphereLight(0xffffff, 0xd0cac1, 2))
    const key = new THREE.DirectionalLight(0xfff8e9, 2.5)
    key.position.set(-3, 6, 4)
    scene.add(key)
    const steel = new THREE.MeshStandardMaterial({ color: 0x262b29, metalness: .72, roughness: .36 })
    const stone = new THREE.MeshStandardMaterial({ color: 0xd2d4cc, roughness: .87 })
    function box(w,h,d,x,y,z,material) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), material)
      mesh.position.set(x,y,z)
      scene.add(mesh)
    }
    const stamp = document.createElement("canvas")
    stamp.width = 128
    stamp.height = 128
    const brush = stamp.getContext("2d")
    const fade = brush.createRadialGradient(64,64,0,64,64,64)
    fade.addColorStop(0,"rgba(32,32,25,.24)")
    fade.addColorStop(1,"rgba(32,32,25,0)")
    brush.fillStyle = fade
    brush.fillRect(0,0,128,128)
    const shadowMap = new THREE.CanvasTexture(stamp)
    const shadowMaterial = new THREE.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false})
    const width = products.length * 1.55 + .22
    box(50,.1,50,0,-.06,0,stone)
    box(50,14,.12,0,6,-3,new THREE.MeshStandardMaterial({color:0xe8e9e6}))
    box(width+.35,.13,.92,0,.065,0,stone)
    box(width,.035,.035,0,2.7,0,steel)
    for (const x of [-width/2,width/2]) box(.035,2.58,.035,x,1.41,0,steel)
    const ray = new THREE.Raycaster()
    const picks = []
    const loader = new THREE.TextureLoader()
    const textures = [shadowMap]
    products.forEach((product,i) => {
      const x = (i-(products.length-1)/2)*1.55
      const texture = loader.load(product.photos[0], () => {
        if (disposed) return
        const image = texture.image
        const ratio = image.width / image.height
        const height=Math.min(1.92,1.38/ratio)
        const plane = new THREE.Mesh(new THREE.PlaneGeometry(height*ratio,height),
          new THREE.MeshBasicMaterial({map:texture,transparent:true,alphaTest:.15,side:THREE.DoubleSide,toneMapped:false}))
        plane.position.set(x,2.52-height/2,.04)
        plane.userData.product = product
        scene.add(plane)
        picks.push(plane)
        box(.014,.19,.015,x,2.61,.03,steel)
        const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.3,.72),shadowMaterial)
        shadow.position.set(x,.133,.02)
        shadow.rotation.x = -Math.PI/2
        scene.add(shadow)
        render()
      }, undefined, () => { if (!disposed) setUnavailable(true) })
      texture.colorSpace = THREE.SRGBColorSpace
      texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
      textures.push(texture)
    })
    let start
    const down = e => { start = [e.clientX,e.clientY] }
    const hit = e => {
      const b = node.getBoundingClientRect()
      ray.setFromCamera(new THREE.Vector2(2*(e.clientX-b.left)/b.width-1,1-2*(e.clientY-b.top)/b.height),camera)
      return ray.intersectObjects(picks)[0]?.object
    }
    const move = e => { node.style.cursor = hit(e) ? "pointer" : "grab" }
    const up = e => {
      if (start && Math.hypot(start[0]-e.clientX,start[1]-e.clientY)<6) {
        const garment=hit(e)
        if (garment) onInspect(garment.userData.product)
      }
      start=null
    }
    node.addEventListener("pointerdown",down)
    node.addEventListener("pointermove",move)
    node.addEventListener("pointerup",up)
    return () => {
      disposed=true
      resize.disconnect()
      node.removeEventListener("pointerdown",down)
      node.removeEventListener("pointermove",move)
      node.removeEventListener("pointerup",up)
      controls.dispose()
      const materials = new Set()
      scene.traverse(mesh => { if(mesh.isMesh) { mesh.geometry.dispose();materials.add(mesh.material) } })
      materials.forEach(m => m.dispose())
      textures.forEach(t => t.dispose())
      studio.dispose()
      env.dispose()
      pmrem.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [products,onInspect])
  return <div className="rack-display">
    {!products.length ? <p>Las imágenes de esta categoría están pendientes.</p> :
      unavailable ? <p>La vista espacial no está disponible en este dispositivo. Puedes ampliar las fotografías aquí.</p> :
      <div className="rack-canvas" ref={host} aria-hidden="true"/>}
    <ul aria-label="Prendas del perchero">{products.map(p => <li key={p.id}><button onClick={() => onInspect(p)}>{p.name}</button></li>)}</ul>
  </div>
}
