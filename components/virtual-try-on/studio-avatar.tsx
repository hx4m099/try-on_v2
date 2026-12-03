"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"

export function StudioAvatar() {
  const host = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState("Preparando estudio 3D…")
  const [paused, setPaused] = useState(false)
  const pause = useRef(false)

  useEffect(() => { pause.current = paused }, [paused])
  useEffect(() => {
    let cancelled = false
    let dispose = () => {}
    async function mount() {
      const T = await import("three")
      const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js")
      if (cancelled || !host.current) return
      const container = host.current
      const renderer = new T.WebGLRenderer({ alpha: true, antialias: true })
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
      renderer.setClearColor(0, 0)
      renderer.outputColorSpace = T.SRGBColorSpace
      container.append(renderer.domElement)
      const scene = new T.Scene()
      const camera = new T.PerspectiveCamera(32, 1, .01, 20)
      camera.position.set(0, .35, 3.8)
      camera.lookAt(0, .22, 0)
      scene.add(new T.HemisphereLight(0xfff5e6, 0x665c75, 3))
      const light = new T.DirectionalLight(0xffe2d0, 4)
      light.position.set(-2, 3, 3);scene.add(light)
      const rim = new T.DirectionalLight(0xb18bff, 3)
      rim.position.set(2, 1, -2);scene.add(rim)
      const avatar = new T.Group()
      scene.add(avatar)
      const skin = new T.MeshStandardMaterial({ color: 0xc6aba0, roughness: .4, metalness: .25 })
      const pants = new T.MeshStandardMaterial({ color: 0x30282e, roughness: .75 })
      const add = (geometry: InstanceType<typeof T.BufferGeometry>, material: InstanceType<typeof T.Material>, x:number,y:number,z:number, sx=1,sy=1,sz=1) => {
        const mesh = new T.Mesh(geometry, material)
        mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);avatar.add(mesh)
        return mesh
      }
      add(new T.SphereGeometry(1,32,24),skin,0,.79,0,.1,.14,.095)
      add(new T.CylinderGeometry(.045,.06,.12,24),skin,0,.63,0)
      add(new T.SphereGeometry(1,24,20),skin,0,.29,0,.16,.26,.09)
      for (const side of [-1,1]) {
        const arm=add(new T.CapsuleGeometry(.044,.39,8,20),skin,side*.26,.28,0)
        arm.rotation.z=side*.12
        add(new T.SphereGeometry(.047,20,16),skin,side*.29,.025,0,1,1.45,.7)
        add(new T.CapsuleGeometry(.076,.55,8,20),pants,side*.087,-.43,0)
        add(new T.SphereGeometry(1,24,16),pants,side*.087,-.79,.04,.08,.06,.14)
      }
      const ring = new T.Mesh(new T.TorusGeometry(.43,.002,8,96),new T.MeshBasicMaterial({color:0xa35e7d}))
      ring.rotation.x=Math.PI/2;ring.position.y=-.86;scene.add(ring)
      let frame=0,angle=0
      let visible=true
      const reduced=matchMedia("(prefers-reduced-motion: reduce)")
      const resize = new ResizeObserver(() => {
        const {width,height}=container.getBoundingClientRect()
        renderer.setSize(width,height);camera.aspect=width/height;camera.updateProjectionMatrix()
      })
      resize.observe(container)
      const visibility = new IntersectionObserver(entries=>{visible=entries[0].isIntersecting})
      visibility.observe(container)
      const pointer=(event:PointerEvent)=>{if(event.pointerType==="mouse")angle=(event.offsetX/container.clientWidth-.5)*.8}
      container.addEventListener("pointermove",pointer)
      const start=performance.now()
      const render=()=>{
        frame=requestAnimationFrame(render)
        if(!visible || document.hidden)return
        if(!pause.current && !reduced.matches){
          const t=(performance.now()-start)/1000
          avatar.rotation.y=T.MathUtils.lerp(avatar.rotation.y,angle+Math.sin(t*.55)*.18,.05)
          avatar.position.y=Math.sin(t*1.1)*.008
          ring.rotation.z=t*.15
        }
        renderer.render(scene,camera)
      }
      dispose=()=>{
        cancelAnimationFrame(frame);resize.disconnect();visibility.disconnect()
        container.removeEventListener("pointermove",pointer)
        scene.traverse(node=>{
          if(node instanceof T.Mesh){node.geometry.dispose();const materials=Array.isArray(node.material)?node.material:[node.material];materials.forEach(m=>{if("map" in m)(m.map as InstanceType<typeof T.Texture>|null)?.dispose();m.dispose()})}
        })
        renderer.dispose();renderer.domElement.remove()
      }
      try {
        const gltf=await new GLTFLoader().loadAsync("/probador/ropa/polo.glb")
        if(cancelled){gltf.scene.traverse(node=>{if(node instanceof T.Mesh){node.geometry.dispose()}});return}
        gltf.scene.traverse(node=>{
          if(node instanceof T.Mesh){node.frustumCulled=false;const materials=Array.isArray(node.material)?node.material:[node.material];materials.forEach(m=>{m.side=T.DoubleSide})}
        })
        avatar.add(gltf.scene)
        setStatus("")
        render()
      }catch{if(!cancelled)setStatus("El estudio 3D no está disponible. Puedes acceder al probador.")}
    }
    mount().catch(()=>{if(!cancelled)setStatus("El estudio 3D no está disponible en este dispositivo.")})
    return ()=>{cancelled=true;dispose()}
  }, [])

  return <div className="avatar-studio">
    <div ref={host} className="avatar-canvas" role="img" aria-label="Figura humana estilizada vestida con una prenda 3D, en una escena animada de estudio"/>
    {status && <p className="avatar-status" role="status">{status}</p>}
    <div className="avatar-controls"><button type="button" onClick={()=>setPaused(!paused)}>{paused?"Animar figura":"Pausar animación"}</button><Link href="/productos/polo-rayas">Probar con mi cámara ↗</Link></div>
  </div>
}
