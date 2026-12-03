import * as T from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"

const vec = (x,y,z) => new T.Vector3(x,y,z)
const mid = (a,b) => a.clone().lerp(b,.5)
const basis = (right,up) => {
  const x=right.clone().normalize(), z=x.clone().cross(up).normalize()
  return new T.Matrix4().makeBasis(x,z.clone().cross(x),z)
}
const loader = new GLTFLoader()
const profiles = new Set(["polo","blazer","shirt","top","jacket","jogger","capa-corta","falda-plisada","glasses"])

export class WearableRenderer {
  constructor(canvas) {
    this.renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
    this.renderer.shadowMap.enabled=true
    this.renderer.shadowMap.type=T.PCFSoftShadowMap
    this.scene=new T.Scene()
    this.camera=new T.PerspectiveCamera(50,1,.04,16)
    this.scene.add(new T.HemisphereLight(0xfff8ec,0xa1aec5,1.75))
    this.sun=new T.DirectionalLight(0xfff3de,2.1)
    this.sun.castShadow=true
    Object.assign(this.sun.shadow.camera,{left:-1,right:1,top:1,bottom:-1,near:.1,far:6})
    this.sun.shadow.bias=-.001
    this.scene.add(this.sun,this.sun.target)
    this.maskMaterial=new T.MeshBasicMaterial({colorWrite:false})
    this.maskGeometry=new T.SphereGeometry(1,16,12)
    this.masks=Array.from({length:6},()=>{
      const mesh=new T.Mesh(this.maskGeometry,this.maskMaterial)
      mesh.renderOrder=-1;this.scene.add(mesh);return mesh
    })
  }
  select(style,color){
    const key=style+color
    if(this.key===key)return
    this.key=key
    this.clearGarment()
    this.error=false
    if(!profiles.has(style)){this.error=true;return}
    loader.load('/probador/ropa/'+style+'.glb',({scene})=>{
      if(this.key!==key || this.disposed){this.disposeMesh(scene);return}
      this.root=scene;this.scene.add(scene);this.bones={}
      scene.traverse(node=>{
        if(node.isBone)this.bones[node.name]=node
        if(node.isSkinnedMesh){
          node.frustumCulled=false;node.castShadow=true;node.receiveShadow=true
          node.material.side=T.DoubleSide
          if(style!=="polo")node.material.color.set(color || (style==='falda-plisada'?'#822940':'#3b6357'))
          if(node.material.name.startsWith('Trim'))node.material.color.multiplyScalar(.62)
        }
      })
    },undefined,()=>{if(this.key===key)this.error=true})
  }
  disposeMesh(root){root.traverse(n=>{if(n.isMesh){n.material.map?.dispose();n.geometry.dispose();n.material.dispose();n.skeleton?.dispose()}})}
  clearGarment(){if(this.root){this.scene.remove(this.root);this.disposeMesh(this.root);this.root=null}}
  clear(){this.renderer.clear();this.filtered=null}
  draw(points,world,style,color,width,height){
    this.select(style,color)
    if(!this.root){this.clear();return this.error?'No se pudo cargar la prenda 3D.':'Cargando prenda 3D…'}
    if(this.renderer.domElement.width!==width || this.renderer.domElement.height!==height){
      this.renderer.setSize(width,height,false);this.camera.aspect=width/height;this.camera.updateProjectionMatrix()
    }
    const image=points.map(p=>vec((p.x-.5)*width,(.5-p.y)*height,0))
    const real=world.map(p=>vec(p.x,-p.y,-p.z))
    const hip=mid(real[23],real[24]), chest=mid(real[11],real[12])
    const pixelHeight=mid(image[11],image[12]).distanceTo(mid(image[23],image[24]))
    const focal=height/(2*Math.tan(T.MathUtils.degToRad(25)))
    const distance=T.MathUtils.clamp(focal*Math.hypot(chest.x-hip.x,chest.y-hip.y)/Math.max(pixelHeight,1),.45,8)
    const p=image.map((v,i)=>{
      const depth=Math.max(.15,distance-real[i].z+hip.z)
      const target=vec(v.x*depth/focal,v.y*depth/focal,-depth)
      return this.filtered?this.filtered[i].clone().lerp(target,.65):target
    })
    this.filtered=p
    const waist=mid(p[23],p[24]), shoulder=mid(p[11],p[12]),up=shoulder.clone().sub(waist)
    const shoulderAxis=p[11].clone().sub(p[12]),hipAxis=p[23].clone().sub(p[24])
    const rotation=basis(shoulderAxis,up)
    const apply=(name,origin,rest,orient,scale)=>{
      const bone=this.bones[name]
      if(!bone)return
      const matrix=new T.Matrix4().makeTranslation(...origin.toArray()).multiply(orient).scale(scale)
      matrix.multiply(new T.Matrix4().makeTranslation(-rest.x,-rest.y,-rest.z))
      matrix.decompose(bone.position,bone.quaternion,bone.scale)
    }
    const size=vec(shoulderAxis.length()/.4,up.length()/.48,shoulderAxis.length()/.4)
    apply('hip',waist,vec(0,0,0),basis(hipAxis,up),size)
    apply('chest',shoulder,vec(0,.48,0),rotation,size)
    apply('head',mid(p[2],p[5]),vec(0,0,0),basis(p[2].clone().sub(p[5]),up),vec(1,1,1).multiplyScalar(p[2].distanceTo(p[5])/.068))
    const mask=(index,a,b,radius)=>{
      const mesh=this.masks[index],axis=b.clone().sub(a)
      mesh.position.copy(mid(a,b));mesh.scale.set(radius,axis.length()/2+radius*.35,radius)
      mesh.quaternion.setFromUnitVectors(vec(0,1,0),axis.normalize())
    }
    for(const [side,s,i] of [['L',1,0],['R',-1,1]]){
      const limb=(name,a,b,start,end)=>{
        const restDir=end.clone().sub(start),dir=b.clone().sub(a)
        const restQ=new T.Quaternion().setFromRotationMatrix(rotation)
        const q=new T.Quaternion().setFromUnitVectors(restDir.clone().normalize().applyQuaternion(restQ),dir.clone().normalize()).multiply(restQ)
        apply(side+name,a,start,new T.Matrix4().makeRotationFromQuaternion(q),vec(1,1,1).multiplyScalar(T.MathUtils.clamp(dir.length()/restDir.length(),.55,1.7)))
      }
      const arm=vec(s*.20,.48,0), elbow=vec(s*.32,.26,0), wrist=vec(s*.41,.065,0)
      limb('arm',p[11+i],p[13+i],arm,elbow);limb('fore',p[13+i],p[15+i],elbow,wrist)
      limb('thigh',p[23+i],p[25+i],vec(s*.109,0,0),vec(s*.109,-.43,0))
      limb('shin',p[25+i],p[27+i],vec(s*.109,-.43,0),vec(s*.109,-.88,0))
      const r=shoulderAxis.length()
      mask(i*3,p[11+i],p[13+i],r*.105)
      mask(i*3+1,p[13+i],p[15+i],r*.085)
      mask(i*3+2,p[15+i],p[19+i],r*.08)
      for(let k=0;k<3;k++)this.masks[i*3+k].visible=points[[13,15,19][k]+i].visibility>.45
    }
    this.sun.position.copy(shoulder).add(vec(-1,2,1.5));this.sun.target.position.copy(shoulder)
    this.renderer.render(this.scene,this.camera)
    return 'Seguimiento activo'
  }
  dispose(){this.disposed=true;this.clearGarment();this.maskGeometry.dispose();this.maskMaterial.dispose();this.sun.shadow.dispose();this.renderer.dispose();this.renderer.forceContextLoss()}
}
