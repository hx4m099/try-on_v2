import {NodeIO} from '@gltf-transform/core'
import {prune,simplify,weld,meshopt} from '@gltf-transform/functions'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer'
await Promise.all([MeshoptEncoder.ready,MeshoptSimplifier.ready])
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder})
const doc=await io.read(process.argv[2]),root=doc.getRoot(),scene=root.listScenes()[0],buf=root.listBuffers()[0]
const wool=doc.createMaterial('Lana').setBaseColorFactor([.032,.029,.029,1]).setMetallicFactor(0).setRoughnessFactor(.86).setDoubleSided(true)
const copper=doc.createMaterial('Cobre').setBaseColorFactor([.55,.2,.07,1]).setMetallicFactor(.6).setRoughnessFactor(.36)
for(const m of root.listMeshes())for(const p of m.listPrimitives()){
 p.setMaterial(p.getMaterial().getName().includes('99660')?wool:copper)
 for(const a of p.listSemantics())if(!['POSITION','NORMAL'].includes(a))p.setAttribute(a,null)
}
await doc.transform(prune(),weld(),simplify({simplifier:MeshoptSimplifier,ratio:.26,error:.01}))
const skin=doc.createSkin('Torso')
const accessor=(type,data)=>doc.createAccessor().setBuffer(buf).setType(type).setArray(data)
const names=['hip','chest','Larm','Rarm','Lforearm','Rforearm']
for(const name of names){const bone=doc.createNode(name);scene.addChild(bone);skin.addJoint(bone)}
skin.setInverseBindMatrices(accessor('MAT4',Float32Array.from({length:96},(_,i)=>i%16%5===0?1:0)))
let tris=0
for(const node of root.listNodes().filter(n=>n.getMesh())){
 scene.addChild(node);node.setTranslation([0,0,0]).setRotation([0,0,0,1]).setScale([1,1,1]).setSkin(skin)
 const mesh=node.getMesh()
 const sleeve=/^(12_|32_|Pattern2D_(150575[23]|55724|289399)|MatShape_(95|98|96))/.test(mesh.getName())
 for(const p of mesh.listPrimitives()){
  const pos=p.getAttribute('POSITION'),weights=[],joints=[]
  tris+=p.getIndices().getCount()/3
  for(let i=0;i<pos.getCount();i++){
   let [x,y,z]=pos.getElement(i,[]);x*=.01;y=y*.01-1.09;z=z*.01+.02
   pos.setElement(i,[x,y,z])
   const side=x>0?0:1,clamp=v=>Math.max(0,Math.min(1,v))
   const arm=sleeve?clamp((.52-y)/.085):0,fore=clamp((.22-y)/.095)*arm,hip=sleeve?0:clamp((.37-y)/.32)
   joints.push(0,1,2+side,4+side);weights.push(hip,1-hip-arm,arm-fore,fore)
  }
  p.setAttribute('JOINTS_0',accessor('VEC4',new Uint16Array(joints))).setAttribute('WEIGHTS_0',accessor('VEC4',new Float32Array(weights)))
 }
}
await doc.transform(prune(),meshopt({encoder:MeshoptEncoder,level:'medium'}))
console.log(tris)
await io.write(process.argv[3],doc)
