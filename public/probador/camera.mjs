import { FilesetResolver, PoseLandmarker, FaceLandmarker, HandLandmarker } from '/pose/vision_bundle.mjs'

async function detector(mode) {
  const files=await FilesetResolver.forVisionTasks('/pose/wasm')
  const create=delegate=>PoseLandmarker.createFromOptions(files,{
    baseOptions:{modelAssetPath:'/pose/pose.task',delegate},runningMode:mode,numPoses:1
  })
  try {return await create('GPU')} catch {return create('CPU')}
}

class LiveGarment extends HTMLElement {
  // A face-only fitting needs neither the pose model nor its WebGL context.
  async startTorso(canvas){
    if(this.poseLoading || this.poseFailed || this.view)return
    this.poseLoading=true
    try{
      const model=await detector('VIDEO')
      if(this.cancelled){model.close();return}
      this.model=model
      this.view=this.createRenderer(canvas)
    }catch{
      this.poseFailed=true
    }
  }
  async startHead(){
    if(this.headLoading||this.face||this.headFailed)return
    this.headLoading=true
    try{
      const files=await FilesetResolver.forVisionTasks('/pose/wasm')
      const model=await FaceLandmarker.createFromOptions(files,{
        baseOptions:{modelAssetPath:'/pose/face.task',delegate:'CPU'},
        runningMode:'VIDEO',numFaces:1,outputFacialTransformationMatrixes:true
      })
      if(this.cancelled){model.close();return}
      this.face=model
      this.headCanvas=document.createElement('canvas')
      this.append(this.headCanvas)
      this.headView=this.createHead(this.headCanvas)
      this.startHands(files)
    }catch{this.headFailed=true}
  }
  async startHands(files){
    try{
      const detector=await HandLandmarker.createFromOptions(files,{
        baseOptions:{modelAssetPath:'/pose/hand.task',delegate:'CPU'},
        runningMode:'VIDEO',numHands:2,
        minHandDetectionConfidence:.48,minHandPresenceConfidence:.48
      })
      if(this.cancelled){detector.close();return}
      this.hands=detector
    }catch{this.disableHands()}
  }
  disableHands(){
    this.hands?.close()
    this.hands=null
    this.dispatchEvent(new CustomEvent('hands-unavailable',{bubbles:true}))
  }
  detectHands(frame,now){
    // Scan at a lower rate when idle. Once detected, track every frame
    // so the silhouette and the displayed fingers stay in sync.
    if(!this.hands || now<this.nextHandScan)return []
    try{
      const {landmarks}=this.hands.detectForVideo(frame,now)
      this.nextHandScan=landmarks.length ? now : now+80
      return landmarks
    }catch{
      this.disableHands()
      return []
    }
  }
  connectedCallback() {
    this.cancelled=false
    this.start().catch(error=>{
      if(this.cancelled)return
      this.release()
      this.dispatchEvent(new Event('camera-error',{bubbles:true}))
      const messages={NotAllowedError:'Permite el acceso a la cámara para probar la prenda.',NotFoundError:'No se encontró una cámara.',NotReadableError:'La cámara está ocupada o no se puede abrir.'}
      this.report(messages[error.name] || 'No se pudo iniciar el seguimiento. Revisa la conexión y la compatibilidad del navegador.')
    })
  }
  report(message){if(this.last!==message){this.last=message;this.dispatchEvent(new CustomEvent('pose-status',{detail:message,bubbles:true}))}}
  async start(){
    if(this.dataset.photo)return this.startPhoto()
    if(!navigator.mediaDevices?.getUserMedia)throw new Error('camera')
    this.report('Esperando permiso para la cámara…')
    const hd=matchMedia('(min-width: 960px)').matches && navigator.hardwareConcurrency>=6
    const stream=await navigator.mediaDevices.getUserMedia({video:{...(this.dataset.device ? {deviceId:{exact:this.dataset.device}} : {facingMode:'user'}),width:{ideal:hd?960:640},height:{ideal:hd?720:480}},audio:false})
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
    track.onended=()=>{
      if(this.cancelled)return
      this.release()
      this.dispatchEvent(new Event('camera-error',{bubbles:true}))
      this.report('La cámara se desconectó. Selecciona otra o vuelve a iniciarla.')
    }
    const video=document.createElement('video'),canvas=document.createElement('canvas')
    canvas.style.visibility="hidden"
    video.autoplay=true;video.playsInline=true;video.muted=true;video.srcObject=stream
    this.replaceChildren(video,canvas)
    await video.play()
    if(this.cancelled)return
    if(this.dataset.src)this.startTorso(canvas)
    const captured=document.createElement('canvas')
    const capture=captured.getContext('2d',{alpha:false})
    captured.style.visibility='hidden'
    this.insertBefore(captured,canvas)
    const probe=document.createElement('canvas')
    probe.width=16;probe.height=12
    const pixels=probe.getContext('2d',{willReadFrequently:true})
    let darkFrames=0,lastLight=0,lastSample=0,lastFrame=performance.now()
    this.video=video
    this.output=canvas
    this.capture=captured
    canvas.style.transition='opacity .3s'
    let previous=-1, slow=0
    const schedule=()=>{
      if(video.requestVideoFrameCallback)this.callback=video.requestVideoFrameCallback(frame)
      else this.raf=requestAnimationFrame(frame)
    }
    const frame=()=>{
      if(this.cancelled)return
      try{
        if(!document.hidden && !this.dataset.preview && video.readyState>=2 && video.currentTime-previous>=.03){
          slow=performance.now()-lastFrame>50 ? slow+1 : 0
          const view=this.view
          if(view && slow>=12){view.renderer.shadowMap.enabled=false;view.lowQuality=true}
          lastFrame=performance.now()
          previous=video.currentTime
          const head = (this.dataset.glasses || this.dataset.hat) ? this.headView : null
          const checkExposure = lastFrame-lastSample>=500
          if(pixels && (checkExposure || (head && lastFrame-lastLight>=150))){
            pixels.drawImage(video,0,0,16,12)
            const rgba=pixels.getImageData(0,0,16,12).data
            if(head){
              head.lighting.sample(rgba,head.bridge)
              lastLight=lastFrame
            }
            if(checkExposure){
              lastSample=lastFrame
              const mean=rgba.reduce((sum,value,i)=>sum+(i%4===3?0:value),0)/(16*12*3*255)
              if(view)view.sun.intensity=1.1+mean*1.8
              // Use the existing tiny, local exposure sample for both renderers.
              let contrast=0
              for(let i=0;i<rgba.length;i+=4){
                contrast+=((i/4)%16<8?-1:1)*(rgba[i]+rgba[i+1]+rgba[i+2])
              }
              const direction=Math.max(-1,Math.min(1,contrast/(96*3*100)))
              if(view)view.lightX=direction*1.6-.55
              const dark=!rgba.some((value,index)=>index%4!==3 && value>12)
              darkFrames=dark ? darkFrames+1 : 0
            }
          }
          if(darkFrames>=3 || track.muted){
            captured.style.visibility=canvas.style.visibility="hidden"
            this.report('La cámara está enviando una imagen negra. Revisa la tapa de privacidad o selecciona otra cámara.')
            schedule()
            return
          }
          if(captured.width!==video.videoWidth || captured.height!==video.videoHeight){
            captured.width=video.videoWidth;captured.height=video.videoHeight
          }
          capture.drawImage(video,0,0,captured.width,captured.height)
          const {glasses,hat,src}=this.dataset
          let faceStatus
          if(glasses||hat){
            if(!this.headView){
              this.startHead()
              faceStatus=this.headFailed?'Seguimiento facial no disponible':'Preparando seguimiento facial…'
            }else{
              this.headCanvas.style.visibility='visible'
              const now=performance.now()
              const face=this.face.detectForVideo(captured,now)
              const hands=this.detectHands(captured,now)
              faceStatus=this.headView.draw(face,glasses,hat,captured.width,captured.height,captured,hands)
            }
          }else if(this.headCanvas){
            this.headCanvas.style.visibility='hidden'
            this.headView?.reflection?.clear()
          }
          // Composite occlusions against the same frame used to track the face.
          const syncHead = head?.ready && (head.hands.visible || head.hair.active.value)
          if(!src){
            canvas.style.visibility='hidden'
            captured.style.visibility=syncHead?'visible':'hidden'
            this.report(faceStatus||'Selecciona un accesorio')
            schedule();return
          }
          if(!view){
            this.startTorso(canvas)
            this.report(this.poseFailed?'Seguimiento corporal no disponible. Prueba con otro navegador.':'Preparando el seguimiento corporal…')
            schedule();return
          }
          const result=this.model.detectForVideo(captured,performance.now())
          const pts=result.landmarks[0],world=result.worldLandmarks[0]
          if(pts && world && Math.max(pts[11].visibility,pts[12].visibility)>.45 && Math.max(pts[23].visibility,pts[24].visibility)>.4){
            view.fit=this.dataset.fit ? JSON.parse(this.dataset.fit) : undefined
            view.ease=Number(this.dataset.ease || 1)
            const status=view.draw(pts,world,this.dataset.src,video.videoWidth,video.videoHeight)
            canvas.style.visibility=status==='Seguimiento activo'?'visible':'hidden'
            captured.style.visibility=(status==='Seguimiento activo'||syncHead)?'visible':'hidden'
            canvas.style.opacity='1'
            const [left,right]=[world[11],world[12]]
            const width=Math.hypot(left.x-right.x,left.y-right.y,left.z-right.z)*100
            if(status==='Seguimiento activo' && Math.min(pts[11].visibility,pts[12].visibility)>.85 && Math.abs(left.z-right.z)<.08 && width>15 && width<75){
              this.widths=(this.widths || []).concat(width).slice(-15)
              if(this.widths.length===15 && Math.max(...this.widths)-Math.min(...this.widths)<3){
                const cm=Math.round([...this.widths].sort((a,b)=>a-b)[7])
                this.dispatchEvent(new CustomEvent('shoulder-width',{bubbles:true,detail:cm}))
              }
            }else this.widths=[]
            this.report(status==="Seguimiento activo"&&faceStatus?faceStatus:status)
          }else {
            captured.style.visibility=syncHead?'visible':'hidden'
            canvas.style.opacity='0'
            view.filtered=null
            view.cloth?.reset()
            this.report('Encuadra hombros y cintura')
          }
        }
        if(!this.dataset.preview && performance.now()-lastFrame>3500){
          captured.style.visibility=canvas.style.visibility="hidden"
          this.report('No llegan imágenes de la cámara. Selecciona otra cámara o vuelve a iniciarla.')
        }
        schedule()
      }catch{this.release();this.dispatchEvent(new Event('camera-error',{bubbles:true}));this.report('Se interrumpió el seguimiento. Detén y vuelve a iniciar la cámara.')}
    }
    frame()
  }
  async startPhoto(){
    this.report('Analizando la foto en el dispositivo…')
    const image=new Image()
    image.src=this.dataset.photo
    await image.decode()
    if(this.cancelled)return
    const factor=Math.min(1,1440/Math.max(image.width,image.height))
    const base=this.capture=document.createElement('canvas')
    base.width=Math.round(image.width*factor)
    base.height=Math.round(image.height*factor)
    base.getContext('2d').drawImage(image,0,0,base.width,base.height)
    const output=this.output=document.createElement('canvas')
    base.style.cssText='position:relative;transform:none;height:auto'
    output.style.transform='none'
    this.replaceChildren(base,output)
    const model=await detector('IMAGE')
    if(this.cancelled){model.close();return}
    const result=model.detect(base)
    model.close()
    if(!result.landmarks.length){this.report('Elige una foto con hombros y cintura visibles.');return}
    const view=this.view=this.createRenderer(output)
    const paint=()=>{
      if(this.cancelled)return
      view.ease=Number(this.dataset.ease || 1)
      view.fit=this.dataset.fit ? JSON.parse(this.dataset.fit) : undefined
      const status=view.draw(result.landmarks[0],result.worldLandmarks[0],this.dataset.src,base.width,base.height)
      this.report(status)
      if(status==='Cargando prenda…')this.raf=requestAnimationFrame(paint)
    }
    this.observer=new MutationObserver(paint)
    this.observer.observe(this,{attributes:true,attributeFilter:['data-src','data-ease','data-fit']})
    paint()
  }
  savePhoto(){
    if(this.last!=='Seguimiento activo')return
    const out=document.createElement('canvas')
    out.width=this.capture.width;out.height=this.capture.height
    const ctx=out.getContext('2d')
    ctx.save();if(!this.dataset.photo){ctx.translate(out.width,0);ctx.scale(-1,1)}
    ctx.drawImage(this.capture,0,0)
    if(this.dataset.src && this.view){
      this.view.renderer.render(this.view.scene,this.view.camera)
      ctx.drawImage(this.output,0,0,out.width,out.height)
    }
    if(this.headView && (this.dataset.glasses||this.dataset.hat)){
      this.headView.renderer.render(this.headView.scene,this.headView.camera)
      ctx.drawImage(this.headCanvas,0,0,out.width,out.height)
    }
    ctx.restore();ctx.font='bold 18px sans-serif';ctx.fillStyle='white';ctx.fillText('TryOn',15,out.height-15)
    return out.toDataURL("image/jpeg",.93)
  }
  release(){
    this.cancelled=true
    this.hands?.close()
    this.hands=null
    this.face?.close()
    this.face=null
    this.headView?.dispose()
    this.headView=null
    this.observer?.disconnect()
    cancelAnimationFrame(this.raf)
    this.video?.cancelVideoFrameCallback?.(this.callback)
    this.view?.dispose()
    this.view=null
    this.stream?.getTracks().forEach(t=>t.stop())
    this.model?.close()
    this.model=null
    this.replaceChildren()
  }
  disconnectedCallback(){this.cancelled=true;this.release()}
}
customElements.define('live-garment',LiveGarment)
