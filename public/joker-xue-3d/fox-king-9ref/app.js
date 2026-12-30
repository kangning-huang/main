import * as T from 'three'
import {SparkRenderer,SplatMesh} from './lib/spark.module.min.js'
const looks=[
 ['fox9ref_v9r2','9图直喂 · 3DGS v9 r2','狐狸大王','The Fox King · 9-Ref 3DGS v9 r2','MiniMax H3 9张彩色高清直喂 · 时间定格 360° 镜头环绕 · Brush 40k 步 1080×1440 SH2 精修版'],
]
const $=s=>document.querySelector(s),canvas=$('canvas'),renderer=new T.WebGLRenderer({canvas,alpha:true}),scene=new T.Scene(),camera=new T.PerspectiveCamera(26,1,.02,60)
const spark=new SparkRenderer({renderer});scene.add(spark)
let mesh,auto=false,a=0,e=.02,r=3.85,y=.98,A=a,E=e,R=r,Y=y,busy=false
function resize(){
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight)
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
}
resize();onresize=resize
function stop(){auto=false;$('#play').textContent='▶'}
function preset(i){
 stop();const mob=innerWidth<=960
 A=Math.round(a/(2*Math.PI))*2*Math.PI+(i===2?Math.PI:0)
 E=i===1?.03:(i===2?.01:.02)
 R=i===1?2.15:(mob?4.35:3.85)
 Y=i===1?1.24:(i===2?.96:.98)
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
 box.hidden=false;bar.value=0;$('span').textContent='3DGS · '+title
 let next
 try{
 const base='assets/models/'+(file)
 next=new SplatMesh({url:base+'.spz',onProgress:p=>bar.value=p.total?p.loaded/p.total*.75:.3})
 await next.initialized;bar.value=.8
 if(mesh){scene.remove(mesh);mesh.dispose()}
 mesh=next;mesh.position.y=.94;scene.add(mesh);window.model=mesh
 $('small').textContent='9-REF 3DGS v9 r2';$('b').textContent=category;$('h1').innerHTML=title+'<i>'+en+'</i>';$('#desc').textContent=desc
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
function zoom(k){R=T.MathUtils.clamp(R*k,1.6,6.5)}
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
