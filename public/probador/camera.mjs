import { FilesetResolver, PoseLandmarker } from '/pose/vision_bundle.mjs'

const textures = new Map()
function garmentTexture(style) {
  if (!textures.has(style)) {
    const image = new Image()
    image.src = '/probador/' + style + '.webp'
    textures.set(style, image)
  }
  return textures.get(style)
}

function draw(ctx, points, style, color, width, height) {
  const p = points.map(({x,y}) => [x*width,y*height])
  const mix = (a,b,t) => a.map((v,i) => v+(b[i]-v)*t)
  const length = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1])
  const [a,b] = [p[11],p[12]], [c,d] = [p[23],p[24]]
  const span = length(a,b)
  function polygon(vertices,fill) {
    ctx.fillStyle=fill
    ctx.beginPath()
    vertices.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y))
    ctx.closePath()
    ctx.fill()
  }
  const fabric = ctx.createLinearGradient(...a,...b)
  fabric.addColorStop(0,color)
  fabric.addColorStop(.45,color)
  fabric.addColorStop(1,'#353139')
  function limb(start,end,from,to) {
    const size=length(start,end)||1
    const nx=(end[1]-start[1])/size, ny=(start[0]-end[0])/size
    const offset=(v,r)=>[v[0]+nx*r*span,v[1]+ny*r*span]
    polygon([offset(start,from),offset(end,to),offset(end,-to),offset(start,-from)],fabric)
  }
  if(style==='falda-plisada' || style==='capa-corta'){
    const skirt=style==='falda-plisada'
    const start=skirt?c:a, end=skirt?d:b
    const center=mix(start,end,.5)
    const size=skirt?length(c,d)*2.5:span*1.55
    const height=length(mix(a,b,.5),mix(c,d,.5))*(skirt?1.15:1.05)
    const image=garmentTexture(style)
    if(image.complete && image.naturalWidth){
      ctx.save();ctx.translate(...center)
      ctx.rotate(Math.atan2(start[1]-end[1],start[0]-end[0]))
      ctx.drawImage(image,-size/2,-height*(skirt?.08:.14),size,height)
      ctx.restore()
    }
    return
  }
  if(style==='glasses'){
    const size=length(p[2],p[5])
    ctx.save()
    const mid=mix(p[2],p[5],.5)
    ctx.translate(...mid)
    ctx.rotate(Math.atan2(p[5][1]-p[2][1],p[5][0]-p[2][0]))
    ctx.fillStyle='rgba(30,30,35,.62)'
    ctx.strokeStyle='#242126';ctx.lineWidth=size*.08
    for(const x of [-.5,.5]){ctx.beginPath();ctx.ellipse(size*x,0,size*.43,size*.31,0,0,2*Math.PI);ctx.fill();ctx.stroke()}
    ctx.beginPath();ctx.moveTo(-size*.08,0);ctx.lineTo(size*.08,0);ctx.stroke()
    ctx.restore();return
  }
  if(style==='jogger'){
    for(const [hip,knee,ankle] of [[23,25,27],[24,26,28]]){
      limb(p[hip],p[knee],.23,.17);limb(p[knee],p[ankle],.17,.10)
    }
  }
  for(const [shoulder,elbow,wrist] of [[11,13,15],[12,14,16]]){
    if(style!=='top' && points[elbow].visibility>.45){
      limb(p[shoulder],p[elbow],.16,.13)
      if(points[wrist].visibility>.45)limb(p[elbow],p[wrist],.13,.09)
    }
  }
  const hem=style==='top'?.70:1.12
  const left=mix(a,c,hem), right=mix(b,d,hem)
  const neck=mix(mix(a,b,.5),mix(c,d,.5),style==='blazer'?.38:.14)
  polygon([mix(a,b,-.09),mix(a,b,.30),neck,mix(a,b,.70),mix(a,b,1.09),mix(left,right,1.20),mix(left,right,-.20)],fabric)
  if(style==='blazer'||style==='jacket'||style==='shirt'){
    ctx.strokeStyle='rgba(255,255,255,.42)';ctx.lineWidth=Math.max(1,span*.009)
    ctx.beginPath();ctx.moveTo(...neck);ctx.lineTo(...mix(left,right,.5));ctx.stroke()
  }
}

class LiveGarment extends HTMLElement {
  connectedCallback() {
    this.cancelled=false
    this.start().catch(error=>{
      if(this.cancelled)return
      this.release()
      const messages={NotAllowedError:'Permite el acceso a la cámara para probar la prenda.',NotFoundError:'No se encontró una cámara.',NotReadableError:'La cámara está ocupada o no se puede abrir.'}
      this.report(messages[error.name] || 'No se pudo iniciar el seguimiento. Revisa la conexión y la compatibilidad del navegador.')
    })
  }
  report(message){if(this.last!==message){this.last=message;this.dispatchEvent(new CustomEvent('pose-status',{detail:message,bubbles:true}))}}
  async start(){
    if(!navigator.mediaDevices?.getUserMedia)throw new Error('camera')
    this.report('Esperando permiso para la cámara…')
    const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:false})
    if(this.cancelled){stream.getTracks().forEach(t=>t.stop());return}
    this.stream=stream
    const video=document.createElement('video'),canvas=document.createElement('canvas')
    video.playsInline=true;video.muted=true;video.srcObject=stream
    this.replaceChildren(video,canvas)
    await video.play()
    if(this.cancelled)return
    this.report('Preparando el seguimiento corporal…')
    const files=await FilesetResolver.forVisionTasks('/pose/wasm')
    if(this.cancelled)return
    const model=await PoseLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:'/pose/pose.task'},runningMode:'VIDEO',numPoses:1})
    if(this.cancelled){model.close();return}
    this.model=model
    const ctx=canvas.getContext('2d')
    let previous=-1
    const frame=()=>{
      if(this.cancelled)return
      try{
        if(video.readyState>=2 && video.currentTime-previous>=.055){
          previous=video.currentTime
          if(canvas.width!==video.videoWidth||canvas.height!==video.videoHeight){canvas.width=video.videoWidth;canvas.height=video.videoHeight}
          ctx.clearRect(0,0,canvas.width,canvas.height)
          const pts=model.detectForVideo(video,performance.now()).landmarks[0]
          const style=this.dataset.style
          const anchors=style==='glasses'?[2,5]:style==='jogger'?[11,12,23,24,25,26,27,28]:[11,12,23,24]
          if(pts && anchors.every(i=>pts[i].visibility>.45)){
            draw(ctx,pts,style,this.dataset.color,canvas.width,canvas.height)
            this.report('Seguimiento activo')
          }else this.report(style==='jogger'?'Aléjate hasta mostrar el cuerpo completo.':'Mira a la cámara y deja visibles los hombros y la cadera.')
        }
        this.raf=requestAnimationFrame(frame)
      }catch{this.release();this.report('Se interrumpió el seguimiento. Detén y vuelve a iniciar la cámara.')}
    }
    frame()
  }
  release(){cancelAnimationFrame(this.raf);this.stream?.getTracks().forEach(t=>t.stop());this.model?.close();this.model=null;this.replaceChildren()}
  disconnectedCallback(){this.cancelled=true;this.release()}
}
customElements.define('live-garment',LiveGarment)
