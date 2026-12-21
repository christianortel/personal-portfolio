import * as T from "./media/three.module.min.js";
import {packageModel,studio} from "./packages.js";
import {items} from "./line.js";
const pi=Math.PI, reduced=matchMedia("(prefers-reduced-motion:reduce)");
let renderer,camera,scene,models=[],pool=new Map(),frame=0,prior=0;
const ready=()=>{
 if(renderer)return true;
 try{
 renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});renderer.setClearColor(0,0);
 camera=new T.PerspectiveCamera(17,1,.1,100);scene=new T.Scene();studio(scene);
 return true;
 }catch{return false}
};
function draw(s){
 const {c,i}=s,w=c.clientWidth,h=c.clientHeight,dpr=Math.min(devicePixelRatio*1.25,2,960/Math.max(w,h));
 if(!w||!h)return;
 const W=Math.round(w*dpr),H=Math.round(h*dpr);
 if(W!==c.width||H!==c.height){c.width=W;c.height=H}
 const v=renderer.domElement;
 if(W>v.width||H>v.height)renderer.setSize(Math.max(v.width,W),Math.max(v.height,H),false);
 renderer.setViewport(0,0,W,H);
 let item=items[i],model=models[i]??=packageModel(item),obj=model.object;
 scene.add(obj);obj.rotation.set(s.pitch,s.yaw,0,"XYZ");
 const jar=item.shape==="jar",tall=item.shape==="pump",tube=item.shape==="tube";
 const wide=jar?3.93:tall?2.9:tube?2.8:3.10;
 const height=Math.max((jar?4.36:tall?4.7:tube?4.45:4.14),wide*h/w)/s.zoom;
 camera.aspect=W/H;camera.position.z=height/(2*Math.tan(17*pi/360));camera.updateProjectionMatrix();
 renderer.render(scene,camera);scene.remove(obj);
 const g=c.getContext("2d");g.clearRect(0,0,W,H);g.drawImage(v,0,v.height-H,W,H,0,0,W,H);
 c.classList.add("loaded");s.dirty=false
}
function wake(s){if(s)s.dirty=true;if(!frame)frame=requestAnimationFrame(tick)}
function tick(t){
 frame=0;let dt=Math.min(.05,(t-prior)/1000);prior=t;
 for(let [c,s] of pool){
 if(!c.isConnected){s.ro.disconnect();io.unobserve(c);pool.delete(c);continue}
 if(!s.visible||!s.dirty||!c.clientWidth||!c.clientHeight)continue;
 const amt=reduced.matches?1:1-Math.exp(-15*dt);
 if(s.goal!==null){
 s.yaw+=(s.goal-s.yaw)*amt;s.pitch+=(s.level-s.pitch)*amt;
 if(Math.abs(s.goal-s.yaw)<.002&&Math.abs(s.pitch-s.level)<.002){s.yaw=s.goal;s.pitch=s.level;s.goal=null}
 }else if(s.spinning)s.yaw+=dt*.75;
 else if(!s.drag&&Math.abs(s.v)>.015){s.yaw+=s.v*dt;s.v*=Math.exp(-8*dt)}
 draw(s);if(s.goal!==null||s.spinning||(!s.drag&&Math.abs(s.v)>.015))wake(s)
 }
}
const io=new IntersectionObserver(es=>{for(let e of es){let s=pool.get(e.target);if(s){s.visible=e.isIntersecting;if(s.visible)wake(s)}}},{rootMargin:"80px"});
const clamp=(x)=>Math.max(-1.49,Math.min(1.49,x));
export function connect(){
 if(!ready()){document.body.classList.add('flat');return}
 for(let c of document.querySelectorAll("canvas[data-model]")){
 if(pool.has(c))continue;
 const i=+c.dataset.model,holder=c.closest('.studioView'),s={c,i,dirty:true,yaw:0,pitch:.104,level:.104,v:0,drag:null,goal:null,visible:false,zoom:1};
 pool.set(c,s);io.observe(c);
 s.ro=new ResizeObserver(()=>wake(s));s.ro.observe(c);
 const spin=holder.querySelector('[data-spin]'),stop=()=>{s.v=0;s.spinning=false;if(spin){spin.ariaPressed="false";spin.title='Rotate';spin.setAttribute('aria-label','Rotate')}};
 const aim=(y,p=.104)=>{stop();s.goal=s.yaw+Math.atan2(Math.sin(y-s.yaw),Math.cos(y-s.yaw));s.level=clamp(p);wake(s)};
 const act=kind=>{
 if(kind==='flip')aim(Math.cos(s.yaw)>=0?pi:0);
 if(kind==='front'){s.zoom=1;aim(0)}
 if(kind==='spin'){const on=!s.spinning;stop();s.spinning=on;s.goal=null;spin.ariaPressed=String(on);spin.title=on?"Pause rotation":"Rotate";spin.setAttribute("aria-label",spin.title);wake(s)}
 if(kind==='zoom'){s.zoom=s.zoom===1?1.28:1;wake(s)}
 };
 for(let b of holder.querySelectorAll('[data-action]'))b.onclick=()=>act(b.dataset.action);
 c.onkeydown=e=>{
 const k=e.key,a=(e.shiftKey?45:15)*pi/180;
 if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','Enter',' '].includes(k)){
 e.preventDefault();
 if(k==='Enter'||k===' '){if(c.dataset.inspect)window.showItem(i);else act('flip')}
 else if(k==='Home'||k==='End')aim(k==='Home'?0:pi);
 else aim((s.goal??s.yaw)+(k==='ArrowLeft'?-a:k==='ArrowRight'?a:0),(s.goal===null?s.pitch:s.level)+(k==='ArrowUp'?a:k==='ArrowDown'?-a:0))
 }};
 c.onpointerdown=e=>{
 if(e.button!==0)return;stop();s.goal=null;
 s.drag={x:e.clientX,y:e.clientY,t:e.timeStamp,d:0};c.setPointerCapture(e.pointerId);
 };
 c.onpointermove=e=>{
 if(!s.drag)return;
 const d=s.drag,x=e.clientX-d.x,y=e.clientY-d.y,a=pi/(c.clientHeight*.45);
 d.d+=Math.abs(x)+Math.abs(y);
 s.yaw+=x*a;s.pitch=clamp(s.pitch+y*a*.56);
 s.v=reduced.matches?0:Math.max(-4.5,Math.min(4.5,x*a*1000/Math.max(8,e.timeStamp-d.t)));
 d.x=e.clientX;d.y=e.clientY;d.t=e.timeStamp;wake(s)};
 c.onpointerup=e=>{const d=s.drag;s.drag=null;if(!d)return;if(e.timeStamp-d.t>75)s.v=0;
 if(d.d<5&&c.dataset.inspect)window.showItem(i);else wake(s)};
 c.onpointercancel=()=>{s.v=0;s.drag=null};
 c.ondblclick=()=>act('front');
 }
 wake()
}
