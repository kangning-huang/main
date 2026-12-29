import * as T from 'three'
import {SparkRenderer,SplatMesh} from './lib/spark.module.min.js'
const looks=[
 ['fox9ref_v7','兽王 · ROYAL VELVET','狐狸大王','The Fox King','酒红丝绒毛领长外套 · 古金巴洛克刺绣 · 狐狸兽耳'],
]
const $=s=>document.querySelector(s),canvas=$('canvas'),renderer=new T.WebGLRenderer({canvas,alpha:true}),scene=new T.Scene(),camera=new T.PerspectiveCamera(26,1,.02,60)
const spark=new SparkRenderer({renderer});scene.add(spark)
let mesh,auto=false,a=0,e=.02,r=5.4,y=.93,A=a,E=e,R=r,Y=y,busy=false
const minDistance=1.6,maxDistance=30
let activePreset=0,userZoomed=false
function wideDistance(){
 const aspect=Math.max(.1,innerWidth/Math.max(1,innerHeight))
 const tan=Math.tan(T.MathUtils.degToRad(camera.fov/2))
 // Fit the full bust, including both shoulders and the ears, with room around it.
 const vertical=.86/(tan*.70)
 const horizontal=.86/(tan*aspect*.86)
 return Math.max(5.4,vertical+.3,horizontal+.3)
}
function faceDistance(){
 const aspect=Math.max(.1,innerWidth/Math.max(1,innerHeight))
 const tan=Math.tan(T.MathUtils.degToRad(camera.fov/2))
 return Math.max(2.15,.29/(tan*aspect*.86)+.2)
}
function presetDistance(i){return i===1?faceDistance():wideDistance()}
function zoomLimits(){return [minDistance,Math.min(maxDistance,Math.max(12,wideDistance()*1.4))]}
let previousWide=0
function resize(){
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight)
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 const wide=wideDistance()
 if(!userZoomed){
  R=presetDistance(activePreset)
 }else{
  const [lo,hi]=zoomLimits()
  R=T.MathUtils.clamp(R*(previousWide?wide/previousWide:1),lo,hi)
 }
 previousWide=wide
 if(!mesh)r=R
}
resize();onresize=resize
function stop(){auto=false;$('#play').textContent='▶'}
function preset(i){
 stop();activePreset=i;userZoomed=false
 A=Math.round(a/(2*Math.PI))*2*Math.PI+(i===2?Math.PI:0)
 E=i===1?.03:(i===2?.01:.02)
 R=presetDistance(i)
 Y=i===1?1.28:.93
 document.querySelectorAll('section button').forEach((b,j)=>b.classList.toggle('active',i===j))
}
document.querySelectorAll('section button').forEach((b,j)=>b.onclick=()=>preset(j))
$('#reset').onclick=canvas.ondblclick=()=>preset(0)
$('#light').onclick=()=>document.body.classList.toggle('day')
$('#play').onclick=()=>{auto=!auto;$('#play').textContent=auto?'Ⅱ':'▶'}
async function load(i){
 if(busy)return
 busy=true;window.ready=false
 const [file,category,title,en,desc]=looks[i],box=$('main'),bar=$('progress')
 box.hidden=false;bar.value=0;$('span').textContent=title
 let next
 try{
  next=new SplatMesh({url:'assets/models/fox9ref_v7.spz',onProgress:p=>bar.value=p.total?p.loaded/p.total*.75:.3})
 await next.initialized;bar.value=.8
 if(mesh){scene.remove(mesh);mesh.dispose()}
 mesh=next;mesh.position.y=.94;scene.add(mesh);window.model=mesh
 $('small').textContent='LOOK 01';$('b').textContent=category;$('h1').innerHTML=title+'<i>'+en+'</i>';$('#desc').textContent=desc
 preset(0);a=A;e=E;r=R;y=Y;bar.value=1;box.hidden=true;window.ready=true
 }catch(err){next?.dispose();$('span').textContent='加载失败 · 请重试';console.error(err)}
 finally{busy=false}
}
let prev=0
renderer.setAnimationLoop(ms=>{
 const dt=Math.min(.08,(ms-prev)/1000),f=1-Math.exp(-12*dt);prev=ms
 if(auto)A+=dt*.22
 a+=(A-a)*f;e+=(E-e)*f;r+=(R-r)*f;y+=(Y-y)*f
 camera.position.set(r*Math.sin(a)*Math.cos(e),y+r*Math.sin(e),r*Math.cos(a)*Math.cos(e));camera.lookAt(0,y,0)
 $('#floor').style.opacity=String(T.MathUtils.smoothstep(e,-.14,0));$('#floor').style.top=(1-new T.Vector3().project(camera).y)*50+'%'
 renderer.render(scene,camera)
})
const pts=new Map(),distance=()=>{const [p,q]=pts.values();return Math.hypot(p.x-q.x,p.y-q.y)}
function zoom(k){
 const [lo,hi]=zoomLimits()
 R=T.MathUtils.clamp(R*k,lo,hi);userZoomed=true
 document.querySelectorAll('section button').forEach(b=>b.classList.remove('active'))
}
canvas.onwheel=p=>{p.preventDefault();zoom(Math.exp(p.deltaY*.001))}
canvas.onpointerdown=p=>{stop();canvas.setPointerCapture(p.pointerId);pts.set(p.pointerId,p)}
canvas.onpointermove=p=>{
 const old=pts.get(p.pointerId);if(!old)return
 if(pts.size===2){const d=distance();pts.set(p.pointerId,p);zoom(d/Math.max(1,distance()))}
 else{A-=(p.x-old.x)*.008;E=T.MathUtils.clamp(E+(p.y-old.y)*.005,-.14,.21);pts.set(p.pointerId,p)}
}
canvas.onlostpointercapture=p=>pts.delete(p.pointerId)
window.pose=(angle,tilt,face)=>{preset(face?1:0);A=a=angle;E=e=tilt;r=R;y=Y}
window.loadLook=load;load(0)
