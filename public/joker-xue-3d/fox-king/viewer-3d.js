import * as T from './lib/three.module.js'
import {SparkRenderer,SplatMesh} from './lib/spark.module.min.js'

export async function createViewer(callbacks){
 const $=s=>document.querySelector(s)
 const canvas=$('#splat-stage'),floor=$('#floor')
 const renderer=new T.WebGLRenderer({canvas,alpha:true})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(26,1,.02,60)
 const spark=new SparkRenderer({renderer});scene.add(spark)
 let mesh,active=false,running=false,auto=false
 let a=0,e=.02,r=3.7,y=1.06,A=a,E=e,R=r,Y=y
 const minDistance=2.9,maxDistance=30
 let activePreset=1,userZoomed=false,previousWide=0,loaded=false,frames=0

 function wideDistance(){
  const aspect=Math.max(.1,innerWidth/Math.max(1,innerHeight))
  const tan=Math.tan(T.MathUtils.degToRad(camera.fov/2))
  return Math.max(5.4,.86/(tan*.70)+.3,.86/(tan*aspect*.86)+.3)
 }
 function bustDistance(){
  const aspect=Math.max(.1,innerWidth/Math.max(1,innerHeight))
  const tan=Math.tan(T.MathUtils.degToRad(camera.fov/2))
  return Math.max(3.7,.495/(tan*aspect*.86)+.2)
 }
 function backDistance(){
  // Slightly wider than the front bust to show the whole embroidered back.
  return Math.min(wideDistance(),Math.max(4.5,bustDistance()*1.2))
 }
 function presetDistance(i){return i===2?backDistance():bustDistance()}
 function minZoomDistance(){return Math.max(minDistance,bustDistance()*.80)}
 function zoomLimits(){return [minZoomDistance(),Math.min(maxDistance,Math.max(12,wideDistance()*1.4))]}

 function resize(){
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight)
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
  const wide=wideDistance()
  if(!userZoomed)R=presetDistance(activePreset)
  else{
   const [lo,hi]=zoomLimits()
   R=T.MathUtils.clamp(R*(previousWide?wide/previousWide:1),lo,hi)
  }
  previousWide=wide
  if(!mesh)r=R
 }
 resize()
 window.addEventListener('resize',resize)

 function snap(){a=A;e=E;r=R;y=Y}
 function preset(i,immediate=false){
  activePreset=i;userZoomed=false
  const turn=active&&!immediate?Math.round(a/(2*Math.PI))*2*Math.PI:0
  A=turn+(i===2?Math.PI:0)
  E=i===1?.03:.01
  R=presetDistance(i)
  Y=i===1?1.06:.95
  pts.clear()
  if(immediate||!active)snap()
 }

 let prev=0
 function tick(ms){
  const dt=Math.min(.08,Math.max(0,(ms-prev)/1000));prev=ms
  if(active&&auto&&loaded)A+=dt*.22
  const f=1-Math.exp(-12*dt)
  a+=(A-a)*f;e+=(E-e)*f;r+=(R-r)*f;y+=(Y-y)*f
  camera.position.set(r*Math.sin(a)*Math.cos(e),y+r*Math.sin(e),r*Math.cos(a)*Math.cos(e))
  camera.lookAt(0,y,0)
  floor.style.opacity=String(T.MathUtils.smoothstep(e,-.14,0))
  floor.style.top=(1-new T.Vector3().project(camera).y)*50+'%'
  renderer.render(scene,camera)
  if(loaded)frames++
 }
 function start(){
  if(running)return
  running=true;prev=performance.now();renderer.setAnimationLoop(tick)
 }
 function stopRendering(){
  running=false;renderer.setAnimationLoop(null)
 }

 const pts=new Map()
 const distance=()=>{const [p,q]=pts.values();return Math.hypot(p.x-q.x,p.y-q.y)}
 function zoom(k){
  if(!active||!loaded)return
  const [lo,hi]=zoomLimits()
  R=T.MathUtils.clamp(R*k,lo,hi);userZoomed=true
 }
 canvas.addEventListener('wheel',p=>{p.preventDefault();zoom(Math.exp(p.deltaY*.001))},{passive:false})
 canvas.onpointerdown=p=>{
  if(!active)return
  if(auto){auto=false;callbacks.onStopAuto()}
  try{canvas.setPointerCapture(p.pointerId)}catch(err){/* Synthetic pointers may not be captured. */}
  pts.set(p.pointerId,p)
 }
 canvas.onpointermove=p=>{
  if(!active)return
  const old=pts.get(p.pointerId);if(!old)return
  if(pts.size===2){const d=distance();pts.set(p.pointerId,p);zoom(d/Math.max(1,distance()))}
  else{A-=(p.x-old.x)*.008;E=T.MathUtils.clamp(E+(p.y-old.y)*.005,-.14,.21);pts.set(p.pointerId,p)}
 }
 canvas.addEventListener('pointerup',p=>pts.delete(p.pointerId))
 canvas.addEventListener('pointercancel',p=>pts.delete(p.pointerId))
 canvas.onlostpointercapture=p=>pts.delete(p.pointerId)
 canvas.ondblclick=()=>{if(active)callbacks.onReset()}
 canvas.addEventListener('keydown',ev=>{
  if(!active)return
  if(ev.key==='ArrowLeft'||ev.key==='ArrowRight'){
   auto=false;callbacks.onStopAuto()
   A+=(ev.key==='ArrowLeft'?-1:1)*.08
   ev.preventDefault()
  }else if(ev.key==='+'||ev.key==='='){zoom(.92);ev.preventDefault()}
  else if(ev.key==='-'){zoom(1/.92);ev.preventDefault()}
 })

 const next=new SplatMesh({
  url:'assets/models/fox9ref_v8_r2.spz',
  onProgress:p=>callbacks.onProgress(p.total?p.loaded/p.total:Math.min(1,(p.loaded||0)/9735405))
 })
 try{
  await next.initialized
 }catch(err){
  next.dispose();renderer.dispose();window.removeEventListener('resize',resize)
  throw err
 }
 mesh=next;mesh.position.y=.94;scene.add(mesh);window.model=mesh
 loaded=true
 preset(1,true)
 start()
 // Warm up rendering and sorting while the full-body view remains visible.
 await new Promise(resolve=>{
  let finished=false
  const done=()=>{if(!finished){finished=true;resolve()}}
  const check=()=>{if(frames>=3)done();else if(!finished)setTimeout(check,50)}
  check()
  setTimeout(done,2500)
 })
 if(!active)stopRendering()

 return {
  show(i,entering){
   const immediate=entering||!active
   active=true
   preset(i,immediate)
   if(immediate)tick(performance.now())
   start()
  },
  deactivate(){
   active=false;auto=false;pts.clear()
  },
  hide(){
   if(!active)stopRendering()
  },
  setAuto(value){auto=!!value},
  state(){return {preset:activePreset,angle:a,targetAngle:A,distance:r,targetDistance:R,targetY:Y,limits:zoomLimits(),active,auto,running,frames,canvas:[canvas.width,canvas.height]}}
 }
}
