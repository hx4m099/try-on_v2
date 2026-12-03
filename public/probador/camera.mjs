import { FilesetResolver, PoseLandmarker } from '/pose/vision_bundle.mjs'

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
    const view=this.view=this.createRenderer(canvas)
    let previous=-1
    const frame=()=>{
      if(this.cancelled)return
      try{
        if(video.readyState>=2 && video.currentTime-previous>=.055){
          previous=video.currentTime
          const result=model.detectForVideo(video,performance.now())
          const pts=result.landmarks[0],world=result.worldLandmarks[0]
          if(pts && world && Math.max(pts[11].visibility,pts[12].visibility)>.45 && Math.max(pts[23].visibility,pts[24].visibility)>.4){
            this.report(view.draw(pts,world,this.dataset.style,this.dataset.color,video.videoWidth,video.videoHeight))
          }else {view.clear();this.report('Acércate al centro y deja visibles los hombros y las caderas.')}
        }
        this.raf=requestAnimationFrame(frame)
      }catch{this.release();this.report('Se interrumpió el seguimiento. Detén y vuelve a iniciar la cámara.')}
    }
    frame()
  }
  release(){this.view?.dispose();this.view=null;cancelAnimationFrame(this.raf);this.stream?.getTracks().forEach(t=>t.stop());this.model?.close();this.model=null;this.replaceChildren()}
  disconnectedCallback(){this.cancelled=true;this.release()}
}
customElements.define('live-garment',LiveGarment)
