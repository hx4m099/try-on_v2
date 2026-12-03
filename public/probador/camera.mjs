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
    const stream=await navigator.mediaDevices.getUserMedia({video:{...(this.dataset.device ? {deviceId:{exact:this.dataset.device}} : {facingMode:'user'}),width:{ideal:640},height:{ideal:480}},audio:false})
    if(this.cancelled){stream.getTracks().forEach(t=>t.stop());return}
    this.stream=stream
    const track=stream.getVideoTracks()[0]
    navigator.mediaDevices.enumerateDevices().then(devices=>{
      if(this.cancelled)return
      this.dispatchEvent(new CustomEvent('camera-list',{bubbles:true,detail:{
        active:track.getSettings().deviceId,
        devices:devices.filter(d=>d.kind==='videoinput').map(d=>({id:d.deviceId,label:d.label}))
      }}))
    }).catch(()=>{})
    track.onended=()=>{if(!this.cancelled)this.report('La cámara se desconectó. Selecciona otra o vuelve a iniciarla.')}
    const video=document.createElement('video'),canvas=document.createElement('canvas')
    canvas.style.visibility="hidden"
    video.autoplay=true;video.playsInline=true;video.muted=true;video.srcObject=stream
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
    const captured=document.createElement('canvas')
    const capture=captured.getContext('2d',{alpha:false})
    captured.style.visibility='hidden'
    this.insertBefore(captured,canvas)
    const probe=document.createElement('canvas')
    probe.width=16;probe.height=12
    const pixels=probe.getContext('2d',{willReadFrequently:true})
    let darkFrames=0,lastSample=0,lastFrame=performance.now()
    let previous=-1
    const frame=()=>{
      if(this.cancelled)return
      try{
        if(video.readyState>=2 && video.currentTime-previous>=.055){
          lastFrame=performance.now()
          previous=video.currentTime
          if(pixels && lastFrame-lastSample>=500){
            lastSample=lastFrame
            pixels.drawImage(video,0,0,16,12)
            const rgba=pixels.getImageData(0,0,16,12).data
            const dark=!rgba.some((value,index)=>index%4!==3 && value>12)
            darkFrames=dark ? darkFrames+1 : 0
          }
          if(darkFrames>=3 || track.muted){
            captured.style.visibility=canvas.style.visibility="hidden"
            this.report('La cámara está enviando una imagen negra. Revisa la tapa de privacidad o selecciona otra cámara.')
            this.raf=requestAnimationFrame(frame)
            return
          }
          if(captured.width!==video.videoWidth || captured.height!==video.videoHeight){
            captured.width=video.videoWidth;captured.height=video.videoHeight
          }
          capture.drawImage(video,0,0,captured.width,captured.height)
          const result=model.detectForVideo(captured,performance.now())
          const pts=result.landmarks[0],world=result.worldLandmarks[0]
          if(pts && world && Math.max(pts[11].visibility,pts[12].visibility)>.45 && Math.max(pts[23].visibility,pts[24].visibility)>.4){
            const status=view.draw(pts,world,this.dataset.style,this.dataset.color,video.videoWidth,video.videoHeight)
            captured.style.visibility=canvas.style.visibility=status==='Seguimiento activo'?'visible':'hidden'
            const [left,right]=[world[11],world[12]]
            const width=Math.hypot(left.x-right.x,left.y-right.y,left.z-right.z)*100
            if(status==='Seguimiento activo' && Math.min(pts[11].visibility,pts[12].visibility)>.85 && Math.abs(left.z-right.z)<.08 && width>15 && width<75){
              this.widths=(this.widths || []).concat(width).slice(-15)
              if(this.widths.length===15 && Math.max(...this.widths)-Math.min(...this.widths)<3){
                const cm=Math.round([...this.widths].sort((a,b)=>a-b)[7])
                this.dispatchEvent(new CustomEvent('shoulder-width',{bubbles:true,detail:cm}))
              }
            }else this.widths=[]
            this.report(status)
          }else {captured.style.visibility=canvas.style.visibility="hidden";view.clear();this.report('Acércate al centro y deja visibles los hombros y las caderas.')}
        }
        if(performance.now()-lastFrame>3500){
          captured.style.visibility=canvas.style.visibility="hidden"
          this.report('No llegan imágenes de la cámara. Selecciona otra cámara o vuelve a iniciarla.')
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
