"use client"

import { useEffect, useRef, useState } from "react"
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js"
import * as T from "three"
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"

export default function OrbitGarment({ src }) {
  const host = useRef(null)
  const orbit = useRef(null)
  const [status, setStatus] = useState("Cargando la prenda…")
  useEffect(() => {
    const node = host.current
    let renderer
    try { renderer = new T.WebGLRenderer({ alpha: true, antialias: true }) }
    catch { setStatus("Este dispositivo no permite la vista 360°. Puedes ver la galería."); return }
    node.appendChild(renderer.domElement)
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75))
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(32, 1, .01, 100)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enablePan = false
    const draw = () => renderer.render(scene, camera)
    controls.addEventListener("change", draw)
    scene.add(new T.HemisphereLight(0xffffff, 0xaab4c0, 2.3))
    const key = new T.DirectionalLight(0xfff6e8, 2)
    key.position.set(2, 3, 4); scene.add(key)
    let disposed = false
    let stop = () => {}
    function release(root) {
      root.traverse(mesh => {
        if (!mesh.isMesh) return
        mesh.geometry.dispose()
        for (const mat of [].concat(mesh.material)) {
          for (const tex of Object.values(mat)) if (tex?.isTexture) tex.dispose()
          mat.dispose()
        }
        mesh.skeleton?.dispose()
      })
    }
    const observer = new ResizeObserver(() => {
      renderer.setSize(node.clientWidth, node.clientHeight)
      camera.aspect = node.clientWidth / Math.max(1, node.clientHeight)
      camera.updateProjectionMatrix(); draw()
    })
    observer.observe(node)
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(src, ({ scene: model }) => {
      if (disposed) { release(model); return }
      scene.add(model)
      const sphere = new T.Box3().setFromObject(model).getBoundingSphere(new T.Sphere())
      controls.target.copy(sphere.center)
      camera.position.copy(sphere.center).z += sphere.radius * 4.5
      controls.minDistance = sphere.radius * 2; controls.maxDistance = sphere.radius * 8
      orbit.current = direction => {
        const delta = camera.position.clone().sub(controls.target).applyAxisAngle(new T.Vector3(0,1,0), direction * Math.PI / 4)
        camera.position.copy(controls.target).add(delta); controls.update()
      }
      controls.autoRotateSpeed = .7
      const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
      const animate = () => {
        controls.autoRotate = !motion.matches && !document.hidden
        renderer.setAnimationLoop(controls.autoRotate ? () => controls.update() : null)
      }
      animate()
      motion.addEventListener("change", animate)
      document.addEventListener("visibilitychange", animate)
      stop = () => {
        motion.removeEventListener("change", animate)
        document.removeEventListener("visibilitychange", animate)
        renderer.setAnimationLoop(null)
      }
      controls.update(); draw(); setStatus("")
    }, undefined, () => { if (!disposed) setStatus("No se pudo cargar la vista 360°.") })
    return () => { disposed = true; stop(); orbit.current = null; observer.disconnect(); controls.dispose(); release(scene); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove() }
  }, [src])
  return <><div tabIndex={0} onKeyDown={e => { if (["ArrowLeft", "ArrowRight"].includes(e.key)) { e.preventDefault(); orbit.current?.(e.key === "ArrowRight" ? 1 : -1) } }} ref={host} className="h-[55svh] overflow-hidden rounded-xl bg-muted" aria-label="Vista de la prenda. Arrastra para girar."/>
    {status && <p role="status">{status}</p>}</>
}
