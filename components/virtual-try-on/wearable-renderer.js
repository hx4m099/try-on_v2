import { finishFabric } from "./fabric"
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js"
import * as T from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"

import { visibleProducts } from "@/lib/assortment"
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js"
const vec = (x,y,z) => new T.Vector3(x,y,z)
const mid = (a,b) => a.clone().lerp(b,.5)
const basis = (right,up) => {
  const x=right.clone().normalize(), z=x.clone().cross(up).normalize()
  return new T.Matrix4().makeBasis(x,z.clone().cross(x),z)
}
// Raise the sleeve cap over the deltoid. Taper to zero at the collar,
 // cuff and chest, so their existing rig and texture coordinates stay aligned.
function fitShoulderSeams(geometry) {
  const positions=geometry.attributes.position
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i), y=positions.getY(i), side=Math.abs(x)
    const cap=T.MathUtils.smoothstep(side,.095,.185)
      *(1-T.MathUtils.smoothstep(side,.225,.31))
      *T.MathUtils.smoothstep(y,.33,.47)
    positions.setXY(i,x+Math.sign(x)*.018*cap,y+.029*cap)
  }
  positions.needsUpdate=true
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
}
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const requiredBones = ["hip", "chest", "Larm", "Rarm"]

export class WearableRenderer {
  constructor(canvas) {
    this.renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
    this.renderer.shadowMap.enabled=true
    this.renderer.shadowMap.type=T.PCFSoftShadowMap
    this.scene=new T.Scene()
    const pmrem=new T.PMREMGenerator(this.renderer)
    const room=new RoomEnvironment()
    this.environment=pmrem.fromScene(room, .04, .1, 10, {size:64})
    this.scene.environment=this.environment.texture
    this.scene.environmentIntensity=.4
    room.dispose()
    pmrem.dispose()
    this.camera=new T.PerspectiveCamera(62,1,.04,16)
    this.scene.add(new T.HemisphereLight(0xfff8ec,0xa1aec5,1.75))
    this.sun=new T.DirectionalLight(0xfff3de,2.1)
    this.sun.castShadow=true
    Object.assign(this.sun.shadow.camera,{left:-1,right:1,top:1,bottom:-1,near:.1,far:6})
    this.sun.shadow.bias=-.001
    this.scene.add(this.sun,this.sun.target)
    // Inner sleeve lining bridges the open armhole on the split tailoring panels.
    this.linings=[0,1].map(()=>{
      const lining=new T.Mesh(new T.SphereGeometry(1,24,16),
        new T.MeshStandardMaterial({color:0x222020,roughness:.95}))
      lining.visible=false
      this.scene.add(lining)
      return lining
    })
    this.maskMaterial=new T.MeshBasicMaterial({colorWrite:false})
    this.maskGeometry=new T.SphereGeometry(1,16,12)
    this.masks=Array.from({length:9},()=>{
      const mesh=new T.Mesh(this.maskGeometry,this.maskMaterial)
      mesh.renderOrder=-1;this.scene.add(mesh);return mesh
    })
  }
  select(key){
    if(this.key===key)return
    this.key=key
    this.config=visibleProducts.find(p=>p.tryon?.model===key)?.tryon
    this.clearGarment()
    this.error=false
    loader.load(key,({scene})=>{
      if(this.key!==key || this.disposed){this.disposeMesh(scene);return}
      const joints = new Set()
      scene.traverse(node => {
        if (node.isSkinnedMesh) node.skeleton.bones.forEach(bone => joints.add(bone.name))
      })
      if (!requiredBones.every(name => joints.has(name))) {
        this.disposeMesh(scene)
        this.error = "La prenda necesita el rig de torso de TRYON."
        return
      }
      this.renderer.domElement.animate([{opacity:0},{opacity:1}],{duration:240});this.root=scene;this.scene.add(scene);this.bones={}
      scene.traverse(node=>{
        if(node.isBone)this.bones[node.name]=node
        if(node.isSkinnedMesh){
          if(key==='/probador/ropa/polo.glb')fitShoulderSeams(node.geometry)
          node.frustumCulled=false;node.castShadow=true;node.receiveShadow=true
          node.material.side=T.DoubleSide
          finishFabric(node.material)
          if(node.material.metalness<.5)this.linings.forEach(part=>part.material.color.copy(node.material.color))
          if(node.material.name.startsWith('Trim'))node.material.color.multiplyScalar(.62)
        }
      })
    },undefined,()=>{if(this.key===key)this.error="No se pudo cargar la prenda. Comprueba el archivo y su acceso."})
  }
  disposeMesh(root){root.traverse(n=>{if(n.isMesh){n.material.map?.dispose();n.geometry.dispose();n.material.dispose();n.skeleton?.dispose()}})}
  clearGarment(){if(this.root){this.scene.remove(this.root);this.disposeMesh(this.root);this.root=null}}
  clear(){this.renderer.clear();this.filtered=null;this.distance=null}
  draw(points,world,src,width,height,fit){
    this.select(src)
    if(!this.root){this.clear();return this.error || 'Cargando prenda…'}
    if(this.lowQuality){width=Math.round(width*.7);height=Math.round(height*.7)}
    if(this.renderer.domElement.width!==width || this.renderer.domElement.height!==height){
      this.renderer.setSize(width,height,false);this.camera.aspect=width/height;this.camera.updateProjectionMatrix()
    }
    fit = this.fit ?? this.config?.fit
    const image=points.map(p=>vec((p.x-.5)*width,(.5-p.y)*height,0))
    const real=world.map(p=>vec(p.x,-p.y,-p.z))
    const hip=mid(real[23],real[24])
    const focal=height/(2*Math.tan(T.MathUtils.degToRad(31)))
    // Fit camera distance to all four torso anchors under perspective. For each
    // pair, the unknown camera translation in X and Y cancels on subtraction.
    let numerator=0, denominator=0
    for(const [a,b] of [[11,12],[23,24],[11,23],[12,24],[11,24],[12,23]]){
      const weight=Math.min(points[a].visibility,points[b].visibility)
      for(const axis of ['x','y']){
        const delta=image[a][axis]-image[b][axis]
        const target=focal*(real[a][axis]-real[b][axis])
          +image[a][axis]*(real[a].z-hip.z)-image[b][axis]*(real[b].z-hip.z)
        numerator+=weight*delta*target
        denominator+=weight*delta*delta
      }
    }
    const estimate=T.MathUtils.clamp(numerator/Math.max(1,denominator),.35,8)
    this.distance=this.distance==null?estimate:T.MathUtils.lerp(this.distance,estimate,.55)
    const p=image.map((v,i)=>{
      const depth=Math.max(.15,this.distance-real[i].z+hip.z)
      const target=vec(v.x*depth/focal,v.y*depth/focal,-depth)
      const previous=this.filtered?.[i]
      if(!previous)return target
      const movement=previous.distanceTo(target)
      return previous.clone().lerp(target,T.MathUtils.clamp(.55+movement*4,.55,.96))
    })
    // On a profile view the far joint often projects onto the near one.
    // Anchor its metric offset to the visible joint instead of trusting that pixel.
    for(const [left,right] of [[11,12],[23,24]]){
      const near=points[left].visibility>=points[right].visibility?left:right
      const far=near===left?right:left
      const confidence=T.MathUtils.smoothstep(points[far].visibility,.30,.78)
      const inferred=p[near].clone().add(real[far].clone().sub(real[near]))
      p[far].lerp(inferred,1-confidence)
    }
    this.filtered=p.map(v=>v.clone())
    const waist=mid(p[23],p[24]), shoulder=mid(p[11],p[12]),up=shoulder.clone().sub(waist)
    const shoulderAxis=p[11].clone().sub(p[12]),hipAxis=p[23].clone().sub(p[24])
    const rotation=basis(shoulderAxis,up)
    const apply=(name,origin,rest,orient,scale)=>{
      const bone=this.bones[name]
      if(!bone)return
      const matrix=new T.Matrix4().makeTranslation(...origin.toArray()).multiply(orient).scale(scale)
      matrix.multiply(new T.Matrix4().makeTranslation(-rest.x,-rest.y,-rest.z))
      const prev=bone.quaternion.clone(), scaleBefore=bone.scale.clone()
      matrix.decompose(bone.position,bone.quaternion,bone.scale)
      if(bone.userData.ready){
        bone.quaternion.slerp(prev,.22)
        bone.scale.lerp(scaleBefore,.22)
      }
      bone.userData.ready=true
    }
    const shoulderWidth=shoulderAxis.length()
    const anchors=this.config?.anchors
    const ease=(fit?.scale??1)*(this.ease??1)
    const span=anchors ? anchors.leftShoulder[0]-anchors.rightShoulder[0] : .365
    const size=vec(shoulderWidth*ease/span,up.length()/(anchors?.leftShoulder[1]??.48),shoulderWidth*ease/.4)
    if(fit){
      rotation.multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(...fit.rotation)))
      const shift=vec(0,fit.offsetY,fit.offsetZ).applyMatrix4(rotation)
      for(const joint of [shoulder,waist,p[11],p[12],p[13],p[14],p[15],p[16]])joint.add(shift)
    }
    const hipSize=size.clone()
    hipSize.x=T.MathUtils.clamp(hipAxis.length()/.255,size.x*.85,size.x*1.22)
    apply('hip',waist,vec(0,0,0),basis(hipAxis,up),hipSize)
    apply('chest',shoulder,vec(0,.48,0),rotation,size)
    apply('head',mid(p[2],p[5]),vec(0,0,0),basis(p[2].clone().sub(p[5]),up),vec(1,1,1).multiplyScalar(p[2].distanceTo(p[5])/.068))
    const mask=(index,a,b,radius)=>{
      const mesh=this.masks[index],axis=b.clone().sub(a)
      mesh.position.copy(mid(a,b));mesh.scale.set(radius,axis.length()/2+radius*.35,radius)
      mesh.quaternion.setFromUnitVectors(vec(0,1,0),axis.normalize())
    }
    for(const [side,s,i] of [['L',1,0],['R',-1,1]]){
      const shoulderJoint=p[11+i], elbowJoint=p[13+i]
      const armRest=anchors ? vec(...(i?anchors.rightShoulder:anchors.leftShoulder)) : vec(s*.20,.48,0)
      const hoodie=this.key==='/probador/ropa/piedra.glb'
      const elbowRest=hoodie ? vec(s*.245,.174,-.035) : anchors ? vec(s*.224,.174,0) : vec(s*.32,.26,0)
      const restDirection=elbowRest.clone().sub(armRest)
      const armDirection=elbowJoint.clone().sub(shoulderJoint)
      const torsoQ=new T.Quaternion().setFromRotationMatrix(rotation)
      const localDirection=armDirection.clone().applyQuaternion(torsoQ.clone().invert())
      const swing=new T.Quaternion().setFromUnitVectors(restDirection.clone().normalize(),localDirection.normalize())
      // A hidden elbow should not twist the sleeve across the torso.
      swing.slerp(new T.Quaternion(),1-T.MathUtils.smoothstep(points[13+i].visibility,.18,.65))
      const sleeveFrame=new T.Matrix4().makeRotationFromQuaternion(torsoQ.multiply(swing))
      if(anchors){
        const segment=(name,start,end,rest,tip)=>{
          const axis=tip.clone().sub(rest)
          const direction=end.clone().sub(start)
          const q=new T.Quaternion().setFromRotationMatrix(rotation)
          const local=direction.clone().applyQuaternion(q.clone().invert())
          q.multiply(new T.Quaternion().setFromUnitVectors(axis.clone().normalize(),local.normalize()))
          apply(name,start,rest,new T.Matrix4().makeRotationFromQuaternion(q),
            vec(size.x,T.MathUtils.clamp(direction.length()/axis.length(),.45,1.65),size.z))
        }
        segment(side+'arm',shoulderJoint,elbowJoint,armRest,elbowRest)
        segment(side+'forearm',elbowJoint,p[15+i],elbowRest,hoodie ? vec(s*.27,-.11,0) : vec(s*.24,-.155,0))
      }else apply(side+'arm',shoulderJoint,armRest,sleeveFrame,size)
      const lining=this.linings[i]
      lining.visible=Boolean(anchors)
      if(anchors){
        const axis=armDirection.clone().normalize()
        lining.position.copy(shoulderJoint).addScaledVector(axis,shoulderWidth*.11)
        lining.position.addScaledVector(up.clone().normalize(),-shoulderWidth*.055)
        lining.quaternion.setFromUnitVectors(vec(0,1,0),axis)
        lining.scale.set(.165,.34,.15).multiplyScalar(shoulderWidth*ease)
      }
      const r=shoulderWidth
      // The shoulder and upper arm are inside the polo. Only the exposed
      // portion below the short sleeve can hide cloth across the body.
      const exposedStart=shoulderJoint.clone().lerp(elbowJoint,.84)
      mask(i*3,exposedStart,elbowJoint,r*.075)
      mask(i*3+1,p[13+i],p[15+i],r*.085)
      mask(i*3+2,p[15+i],p[19+i],r*.08)
      for(let k=0;k<3;k++)this.masks[i*3+k].visible=(!anchors || k===2) && points[[13,15,19][k]+i].visibility>.45
    }
    // Depth-only neck and upper sternum: show the camera through the opening
    // while retaining cloth that is closer than the skin.
    const neck=this.masks[6], sternum=this.masks[7]
    neck.visible=sternum.visible=true
    if(neck.visible){
      const vertical=up.clone().normalize(), forward=vec(0,0,1).transformDirection(rotation)
      const ears=mid(p[7],p[8])
      mask(8,ears,p[0],shoulderWidth*.24)
      this.masks[8].visible=points[0].visibility>.45
      const base=shoulder.clone().addScaledVector(vertical,-shoulderWidth*.075)
      const top=points[7].visibility>.4 && points[8].visibility>.4
        ? ears : shoulder.clone().addScaledVector(vertical,shoulderWidth*.46)
      mask(6,base,top,shoulderWidth*.215)
      neck.position.addScaledVector(forward,shoulderWidth*.035)
      sternum.position.copy(shoulder).addScaledVector(vertical,-up.length()*.15)
      sternum.quaternion.setFromRotationMatrix(rotation)
      sternum.scale.set(shoulderWidth*.40,up.length()*.20,shoulderWidth*.245)
    }
    this.sun.position.copy(shoulder).add(vec(this.lightX ?? -1,2,1.5));this.sun.target.position.copy(shoulder)
    this.renderer.render(this.scene,this.camera)
    return 'Seguimiento activo'
  }
  dispose(){this.disposed=true;this.clearGarment();this.linings.forEach(lining=>this.disposeMesh(lining));this.maskGeometry.dispose();this.maskMaterial.dispose();this.sun.shadow.dispose();this.environment.dispose();this.renderer.dispose();this.renderer.forceContextLoss()}
}
