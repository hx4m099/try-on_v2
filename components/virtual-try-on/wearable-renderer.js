import { BodyContacts } from "./contacts"
import { Cloth } from "./cloth"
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
    // A flexible inner gusset under each split sleeve follows both panels.
    this.gussets=this.linings.map(lining=>{
      const insert=new T.Mesh(new T.CapsuleGeometry(1,1,6,20),lining.material)
      insert.visible=false
      this.scene.add(insert)
      return insert
    })
    this.maskMaterial=new T.MeshBasicMaterial({colorWrite:false})
    this.maskGeometry=new T.SphereGeometry(1,16,12)
    this.contacts=new BodyContacts()
    this.masks=Array.from({length:13},()=>{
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
      if(key==="/probador/ropa/piedra.glb" || key==="/probador/ropa/blazer.glb"){
        this.cloth=new Cloth(scene,key.endsWith("piedra.glb"))
      }
    },undefined,()=>{if(this.key===key)this.error="No se pudo cargar la prenda. Comprueba el archivo y su acceso."})
  }
  disposeMesh(root){root.traverse(n=>{if(n.isMesh){n.material.map?.dispose();n.geometry.dispose();n.material.dispose();n.skeleton?.dispose()}})}
  clearGarment(){this.cloth?.dispose();this.cloth=null;if(this.root){this.scene.remove(this.root);this.disposeMesh(this.root);this.root=null}}
  clear(){this.contacts.order=0;this.cloth?.reset();this.renderer.clear();this.filtered=null;this.distance=null;this.frontWidth=null}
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
    const anchors=this.config?.anchors
    const hoodie=this.key==='/probador/ropa/piedra.glb'
    const shoulderAxis=p[11].clone().sub(p[12]),hipAxis=p[23].clone().sub(p[24])
    if(anchors){
      // Learn the wearer's span while both shoulders are visible. In profile
      // the projected span can collapse, so keep the nearer endpoint pinned.
      const observed=shoulderAxis.length()
      const profile=T.MathUtils.smoothstep(Math.abs(shoulderAxis.z)/Math.max(.01,observed),.4,.92)
      const trust=T.MathUtils.smoothstep(Math.min(points[11].visibility,points[12].visibility),.38,.8)
      const torso=mid(p[11],p[12]).distanceTo(mid(p[23],p[24]))
      const reference=this.frontWidth ?? T.MathUtils.clamp(observed,torso*.68,torso*.94)
      const weight=(1-profile)*trust
      this.frontWidth=T.MathUtils.lerp(reference,T.MathUtils.clamp(observed,reference*.88,reference*1.12),weight*.12)
      const span=T.MathUtils.lerp(this.frontWidth,observed,weight*.45)
      const near=p[11].z>p[12].z ? 11 : 12
      if(observed<span*.6){
        const fallback=hipAxis.clone().setLength(span)
        shoulderAxis.lerp(fallback,1-T.MathUtils.smoothstep(observed/span,.2,.6))
      }
      if(shoulderAxis.length()<.04){this.clear();return 'Encuadra hombros y cintura'}
      shoulderAxis.setLength(span)
      const center=mid(p[11],p[12])
      const pinned=p[near].clone().addScaledVector(shoulderAxis,near===11?-.5:.5)
      center.lerp(pinned,(1-trust)*profile)
      p[11].copy(center).addScaledVector(shoulderAxis,.5)
      p[12].copy(center).addScaledVector(shoulderAxis,-.5)
      // A hidden hip must not flip the hem independently of the shoulders.
      const hipTrust=T.MathUtils.smoothstep(Math.min(points[23].visibility,points[24].visibility),.3,.8)
      hipAxis.lerp(shoulderAxis.clone().multiplyScalar(.7),1-hipTrust*(1-.7*profile))
    }
    if(!this.filtered)this.contacts.order=0
    this.filtered=p.map(v=>v.clone())
    const waist=mid(p[23],p[24]), shoulder=mid(p[11],p[12]),up=shoulder.clone().sub(waist)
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
      // Smoothing must pivot around the tracked joint. Retaining the old
      // translation after a rotation makes the seam slide during fast turns.
      if(anchors)bone.position.copy(origin).sub(rest.clone().multiply(bone.scale).applyQuaternion(bone.quaternion))
      bone.userData.ready=true
    }
    const shoulderWidth=shoulderAxis.length()
    const ease=(fit?.scale??1)*(this.ease??1)
    const span=anchors ? anchors.leftShoulder[0]-anchors.rightShoulder[0] : .365
    const size=vec(shoulderWidth*ease/span,up.length()/(anchors?.leftShoulder[1]??.48),shoulderWidth*ease/.4)
    if(fit){
      rotation.multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(...fit.rotation)))
      const shift=vec(0,fit.offsetY,fit.offsetZ).applyMatrix4(rotation)
      for(const joint of [shoulder,waist,p[11],p[12],p[13],p[14],p[15],p[16]])joint.add(shift)
    }
    // Independent ease across the ribs and through the back, not along the arms.
    if(anchors){
      size.x*=hoodie?1.065:1.035
      size.z*=hoodie?1.16:1.10
    }
    const hipSize=size.clone()
    hipSize.x=T.MathUtils.clamp(hipAxis.length()/.255,size.x*.85,size.x*1.22)
    if(anchors)hipSize.x=Math.max(hipSize.x,size.x*(hoodie?1:.96))
    apply('hip',waist,vec(0,0,0),basis(hipAxis,up),hipSize)
    apply('chest',shoulder,vec(0,.48,0),rotation,size)
    apply('head',mid(p[2],p[5]),vec(0,0,0),basis(p[2].clone().sub(p[5]),up),vec(1,1,1).multiplyScalar(p[2].distanceTo(p[5])/.068))
    const mask=(index,a,b,radius)=>{
      const mesh=this.masks[index],axis=b.clone().sub(a)
      mesh.position.copy(mid(a,b));mesh.scale.set(radius,axis.length()/2+radius*.35,radius)
      mesh.quaternion.setFromUnitVectors(vec(0,1,0),axis.normalize())
    }
    if(anchors){
      const torsoQ=new T.Quaternion().setFromRotationMatrix(rotation)
      for(const i of [0,1]){
        const s=i===0?1:-1
        const shoulderJoint=p[11+i], elbowJoint=p[13+i]
        const armRest=vec(...(i?anchors.rightShoulder:anchors.leftShoulder))
        const outward=vec(s,0,0).applyQuaternion(torsoQ)
        const vertical=vec(0,1,0).applyQuaternion(torsoQ)
        // Start the sleeve on the scaled chest seam, not on the bare joint.
        const seam=shoulder.clone().addScaledVector(outward,Math.abs(armRest.x)*size.x)
        shoulderJoint.lerp(seam,.8).addScaledVector(vertical,shoulderWidth*(hoodie ? -.018 : .008))
        const lift=T.MathUtils.smoothstep(elbowJoint.clone().sub(shoulderJoint).dot(vertical)/shoulderWidth,-.65,.12)
        shoulderJoint.addScaledVector(outward,-lift*shoulderWidth*.058)
        shoulderJoint.addScaledVector(vertical,lift*shoulderWidth*(hoodie ? .015 : -.021))
        const wrist=p[15+i]
        for(const [idx,start,end] of [[13+i,shoulderJoint,elbowJoint],[15+i,elbowJoint,wrist]]){
          const confidence=T.MathUtils.smoothstep(points[idx].visibility,.18,.7)
          const metric=real[idx].clone().sub(real[idx-2])
          const expected=shoulderWidth*(idx<15 ? .78 : .69)
          if(metric.length()<.02)metric.copy(vertical).negate()
          metric.clampLength(expected*.78,expected*1.15)
          end.lerp(start.clone().add(metric),1-confidence)
          const direction=end.clone().sub(start)
          if(direction.length()<.01)direction.copy(metric)
          end.copy(start).add(direction.clampLength(expected*.66,expected*1.32))
        }
        // Leave room for the sleeve beside the rib cage when arms hang down.
        const delta=elbowJoint.clone().sub(shoulder)
        const front=vec(0,0,1).applyQuaternion(torsoQ)
        const clearance=1-T.MathUtils.smoothstep(Math.abs(delta.dot(front))/shoulderWidth,.18,.55)
        const gap=shoulderWidth*(hoodie ? .65 : .62)-delta.dot(outward)
        elbowJoint.addScaledVector(outward,T.MathUtils.clamp(gap,0,shoulderWidth*.16)*clearance)
      }
      this.contacts.fit(p,shoulder,rotation,shoulderWidth,up.length(),hoodie)
    }
    for(const [side,s,i] of [['L',1,0],['R',-1,1]]){
      const armRest=anchors ? vec(...(i?anchors.rightShoulder:anchors.leftShoulder)) : vec(s*.20,.48,0)
      const elbowRest=hoodie ? vec(s*.245,.174,-.035) : anchors ? vec(s*.224,.174,0) : vec(s*.32,.26,0)
      const shoulderJoint=p[11+i], elbowJoint=p[13+i]
      const torsoQ=new T.Quaternion().setFromRotationMatrix(rotation)
      if(anchors){
        const wrist=p[15+i]
        let frame=torsoQ
        const segment=(name,start,end,rest,tip)=>{
          const axis=tip.clone().sub(rest)
          const direction=end.clone().sub(start)
          const radius=shoulderWidth*ease/span*(hoodie ? 1.12 : 1.10)
          // Match the length of the oblique rest vector *after* scaling.
          const lateral=(axis.x**2+axis.z**2)*radius**2
          const length=Math.sqrt(Math.max(.001,direction.lengthSq()-lateral))/Math.abs(axis.y)
          const scale=vec(radius,T.MathUtils.clamp(length,.42,1.7),radius)
          // Transport sleeve roll through the elbow. For overhead reaches
          // route the swing through the outer shoulder to avoid a 180° flip.
          const local=direction.applyQuaternion(frame.clone().invert()).normalize()
          const from=axis.multiply(scale).normalize()
          const swing=new T.Quaternion().setFromUnitVectors(from,local)
          if(frame===torsoQ && local.y>.2){
            const pole=vec(s,0,0)
            const raised=new T.Quaternion().setFromUnitVectors(pole,local)
              .multiply(new T.Quaternion().setFromUnitVectors(from,pole))
            swing.slerp(raised,T.MathUtils.smoothstep(local.y,.2,.78))
          }
          const q=frame.clone().multiply(swing)
          frame=q
          apply(name,start,rest,new T.Matrix4().makeRotationFromQuaternion(q),scale)
        }
        segment(side+'arm',shoulderJoint,elbowJoint,armRest,elbowRest)
        segment(side+'forearm',elbowJoint,wrist,elbowRest,hoodie ? vec(s*.27,-.11,0) : vec(s*.24,-.155,0))
      }else{
        const local=elbowJoint.clone().sub(shoulderJoint).applyQuaternion(torsoQ.clone().invert())
        const swing=new T.Quaternion().setFromUnitVectors(elbowRest.sub(armRest).normalize(),local.normalize())
        swing.slerp(new T.Quaternion(),1-T.MathUtils.smoothstep(points[13+i].visibility,.18,.65))
        apply(side+'arm',shoulderJoint,armRest,new T.Matrix4().makeRotationFromQuaternion(torsoQ.multiply(swing)),size)
      }
      const lining=this.linings[i]
      const gusset=this.gussets[i]
      gusset.visible=lining.visible=Boolean(anchors)
      if(anchors){
        // The lining follows the armhole, even when the elbow rises overhead.
        lining.position.copy(vec(s*.138,-.085,0).multiply(size).applyQuaternion(torsoQ).add(shoulder))
        lining.quaternion.copy(torsoQ)
        lining.scale.set(hoodie ? .041 : .049,.103,.078).multiply(size)
        const start=vec(s*.143,-.066,0).multiply(size).applyQuaternion(torsoQ).add(shoulder)
        const end=shoulderJoint.clone().lerp(elbowJoint,.26)
        const axis=end.clone().sub(start)
        const raised=T.MathUtils.smoothstep(elbowJoint.clone().sub(shoulderJoint).dot(up.clone().normalize())/shoulderWidth,-.68,-.12)
        const thickness=shoulderWidth*(hoodie ? .09 : .145)*ease*raised
        gusset.visible=raised>.05
        gusset.position.copy(mid(start,end))
        gusset.scale.set(thickness,(axis.length()+thickness*1.25)/3,thickness)
        gusset.quaternion.setFromUnitVectors(vec(0,1,0),axis.normalize())
      }
      const r=shoulderWidth
      // The shoulder and upper arm are inside the polo. Only the exposed
      // portion below the short sleeve can hide cloth across the body.
      const exposedStart=shoulderJoint.clone().lerp(elbowJoint,.84)
      mask(i*3,exposedStart,elbowJoint,r*.075)
      mask(i*3+1,p[13+i],p[15+i],r*.085)
      // Index, pinky and thumb form a tapered palm. Only the portion
      // beyond the cuff writes depth, and only if the hand is visible.
      // Preserve the observed hand silhouette in screen space when a
      // contact moves the virtual cuff. Only update its estimated depth.
      const atDepth=j=>{
        if(!anchors)return p[j+i]
        const observed=this.filtered[j+i]
        const dz=p[15+i].z-this.filtered[15+i].z
        return observed.clone().multiplyScalar(Math.max(.1,-observed.z-dz)/-observed.z)
      }
      const wrist=atDepth(15),index=atDepth(19),pinky=atDepth(17),thumb=atDepth(21)
      const reliable=tip=>points[tip+i].visibility>.45 && this.filtered[15+i].distanceTo(this.filtered[tip+i])<r*.54
      const palm=anchors && reliable(17) ? mid(index,pinky) : index
      const base=anchors ? wrist.clone().lerp(palm,.12) : wrist
      mask(i*3+2,base,palm,r*.079)
      const extra=9+2*i
      mask(extra,base,index,r*.043)
      mask(extra+1,base,thumb,r*.042)
      this.masks[extra].visible=!!anchors && reliable(19) && points[15+i].visibility>.45
      this.masks[extra+1].visible=!!anchors && reliable(21) && points[15+i].visibility>.45
      for(let k=0;k<3;k++)this.masks[i*3+k].visible=(!anchors || k===2) && points[[13,15,19][k]+i].visibility>.45
      if(anchors)this.masks[i*3+2].visible=this.masks[extra].visible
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
    this.cloth?.update(this.bones,performance.now(),this.lowQuality,this.contacts)
    this.renderer.render(this.scene,this.camera)
    return 'Seguimiento activo'
  }
  dispose(){this.disposed=true;this.clearGarment();this.linings.forEach(lining=>this.disposeMesh(lining));this.gussets.forEach(mesh=>mesh.geometry.dispose());this.maskGeometry.dispose();this.maskMaterial.dispose();this.sun.shadow.dispose();this.environment.dispose();this.renderer.dispose();this.renderer.forceContextLoss()}
}
