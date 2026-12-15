import {NodeIO} from '@gltf-transform/core'
import {prune,simplify,weld,meshopt} from '@gltf-transform/functions'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer'
await Promise.all([MeshoptEncoder.ready,MeshoptSimplifier.ready])
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder})
const doc=await io.read(process.argv[2]),root=doc.getRoot(),scene=root.listScenes()[0],buf=root.listBuffers()[0]
const hoodie=process.argv[4]==='hoodie'
const cotton=doc.createMaterial('Algodón piedra').setBaseColorFactor([.49,.45,.39,1]).setMetallicFactor(0).setRoughnessFactor(.94).setDoubleSided(true)
const wool=doc.createMaterial('Lana').setBaseColorFactor([.032,.029,.029,1]).setMetallicFactor(0).setRoughnessFactor(.86).setDoubleSided(true)
const copper=doc.createMaterial('Cobre').setBaseColorFactor([.55,.2,.07,1]).setMetallicFactor(.6).setRoughnessFactor(.36)
for(const m of root.listMeshes())for(const p of m.listPrimitives()){
 p.setMaterial(hoodie ? cotton : p.getMaterial().getName().includes('99660')?wool:copper)
 for(const a of p.listSemantics())if(!['POSITION','NORMAL'].includes(a))p.setAttribute(a,null)
}
await doc.transform(prune(),weld(),simplify({simplifier:MeshoptSimplifier,ratio:.26,error:.01}))
const skin=doc.createSkin('Torso')
const accessor=(type,data)=>doc.createAccessor().setBuffer(buf).setType(type).setArray(data)
const names=['hip','chest','Larm','Rarm','Lforearm','Rforearm']
for(const name of names){const bone=doc.createNode(name);scene.addChild(bone);skin.addJoint(bone)}
skin.setInverseBindMatrices(accessor('MAT4',Float32Array.from({length:96},(_,i)=>i%16%5===0?1:0)))
// Below the armpit, sleeves overlap the torso in X but are disconnected.
function sleeveWeights(pos, indices){
 const parent=Array.from({length:pos.getCount()},(_,i)=>i)
 const find=i=>parent[i]===i?i:(parent[i]=find(parent[i]))
 const points=parent.map(i=>pos.getElement(i,[]))
 const shared=new Map()
 points.forEach((point,i)=>{
  const key=point.map(v=>v.toFixed(5)).join(',')
  if(shared.has(key))parent[i]=shared.get(key)
  else shared.set(key,i)
 })
 for(let i=0;i<indices.length;i++){
  const a=indices[i],b=indices[i%3===2?i-2:i+1]
  if(points[a][1]<1.43 && points[b][1]<1.43)parent[find(a)]=find(b)
 }
 const arms=new Set()
 points.forEach(([x],i)=>{if(Math.abs(x)>.225)arms.add(find(i))})
 return points.map(([x,y],i)=>{
  const blend=Math.max(0,Math.min(1,(y-1.39)/.04))
  const shoulder=Math.max(0,Math.min(1,(Math.abs(x)-.14)/.08))
  return blend*shoulder+(1-blend)*Number(arms.has(find(i)))
 })
}
let tris=0
for(const node of root.listNodes().filter(n=>n.getMesh())){
 scene.addChild(node);node.setTranslation([0,0,0]).setRotation([0,0,0,1]).setScale([1,1,1]).setSkin(skin)
 const mesh=node.getMesh()
 const sleeve=/^(12_|32_|Pattern2D_(150575[23]|55724|289399)|MatShape_(95|98|96))/.test(mesh.getName())
 for(const p of mesh.listPrimitives()){
  const pos=p.getAttribute('POSITION'),weights=[],joints=[]
  const sleeves=hoodie && sleeveWeights(pos,p.getIndices().getArray())
  tris+=p.getIndices().getCount()/3
  for(let i=0;i<pos.getCount();i++){
   let [x,y,z]=pos.getElement(i,[])
   if(hoodie){
    y-=1.045
    z+=.05
   }else{
    x*=.01
    y=y*.01-1.09
    z=z*.01+.02
   }
   pos.setElement(i,[x,y,z])
   const side=x>0?0:1,clamp=v=>Math.max(0,Math.min(1,v))
   const onArm=hoodie ? sleeves[i] : Number(sleeve)
   const arm=onArm*clamp((.52-y)/.085)
   const fore=clamp((.22-y)/.095)*arm
   const hip=(1-onArm)*clamp((.37-y)/.32)
   joints.push(0,1,2+side,4+side);weights.push(hip,Math.max(0,1-hip-arm),arm-fore,fore)
  }
  p.setAttribute('JOINTS_0',accessor('VEC4',new Uint16Array(joints))).setAttribute('WEIGHTS_0',accessor('VEC4',new Float32Array(weights)))
 }
}
await doc.transform(prune(),meshopt({encoder:MeshoptEncoder,level:'medium'}))
console.log(tris)
await io.write(process.argv[3],doc)
