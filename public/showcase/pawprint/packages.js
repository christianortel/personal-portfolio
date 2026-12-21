import * as T from "./media/three.module.min.js";
import {brand,mark,lettering} from "./line.js";
const pi=Math.PI;
const canvas=(w,h)=>{const v=document.createElement('canvas');v.width=w;v.height=h;return v.getContext('2d')};
const texture=c=>{let t=new T.CanvasTexture(c.canvas);t.anisotropy=8;t.colorSpace=T.SRGBColorSpace;return t};
const white=0xfafcff,gold=0xcf9740;
const mat=(color,roughness=.42)=>new T.MeshStandardMaterial({color,roughness,side:T.DoubleSide});
const art=(tex)=>new T.MeshStandardMaterial({map:tex,roughness:.53,side:T.DoubleSide});
function mesh(obj,g,m,y=0){const part=new T.Mesh(g,m);part.position.y=y;obj.add(part);return part}
function lathe(obj,pts,m,y=0){return mesh(obj,new T.LatheGeometry(pts.map(([x,z])=>new T.Vector2(x,z)),120,-pi),m,y)}
function ring(obj,r,a,b,m){return mesh(obj,new T.CylinderGeometry(r,r,b-a,120,1,true,-pi),m,(a+b)*.5)}
export function studio(scene){
 scene.add(new T.HemisphereLight(0xf9fcff,0xc1d7f7,1.6));
 for(const [x,y,z,l,c] of [[-4,6,5,1.65,0xffffff],[4,1,3,.55,0xe4efff],[3,4,-5,2.55,0xf1f6ff]]){
 const d=new T.DirectionalLight(c,l);d.position.set(x,y,z);scene.add(d)}
}
function lacquer(color,metal=0){
 const u=new T.Color(color);
 return new T.ShaderMaterial({uniforms:{tone:{value:u},metal:{value:metal}},vertexShader:`
 varying vec3 n;varying vec3 v;
 void main(){ vec4 p=modelViewMatrix*vec4(position,1.0);v=-p.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*p;}`,fragmentShader:`
 varying vec3 n;varying vec3 v;uniform vec3 tone;uniform float metal;
 float light(float x,float c,float w){return 1.-smoothstep(.0,w,abs(x-c));}
 void main(){
 vec3 a=normalize(n),b=normalize(v),r=reflect(-b,a);
 float edge=pow(1.-abs(dot(a,b)),3.);
 float f=.5+.38*dot(a,normalize(vec3(-.56,.8,.6)))+.15*a.z;
 float shine=light(r.x+.028*r.y,-.68,.24)*.55+light(r.x,.68,.12)*.32+
 light(r.x,-.37,.056)*.15+light(r.x,.94,.16)*.32;
 shine=shine*(.2+.8*max(r.z,0.))+.34*light(r.y,.71,.16)+.13*light(r.y,-.54,.056);
 vec3 col=tone*(.36+f*.83+.28*r.x+shine*1.3)+vec3(shine*(.52+.5*metal)+edge*.26);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`});
}
function wordmark(c,x,y,w){
 let h=w*0.22;
 c.drawImage(mark,x-w*.5,y-h*.61,h*1.15,h*1.15);
 c.drawImage(lettering,x-w*.5+h*1.23,y-h*.48,w-h*1.2,h*.96);
}
function makeLabel(p){
 const flat=p.shape==='pouch', big=p.shape==='jar',tube=p.shape==='tube';
 let width=big?3520:flat?1280:2400, height=big?832:flat?1640:1700;
 let c=canvas(width,height),m=width/2,h=height,X=flat?width*.83:big?width*.285:width*.33;
 const blue=p.tone,ink='#092242';
 function fill(col,x,y,w,hh){c.fillStyle=col;c.fillRect(x,y,w,hh)}
 function text(s,x,y,size,wt,col,max=X){c.fillStyle=col;c.font=wt+" "+size+"px Geist,Arial";c.textAlign='center';c.fillText(s,x,y,max)}
 const grad=c.createLinearGradient(0,0,width*.85,h);grad.addColorStop(0,"#f3f7ff");grad.addColorStop(.58,"#ffffff");grad.addColorStop(1,"#e5edf8");
 fill(grad,0,0,width,h);
 const foil=c.createLinearGradient(m-X,0,m+X,0);
 for(let [x,v] of [[0,"#854c04"],[.19,"#ffc462"],[.41,"#aa6f18"],[.48,"#f6d877"],[.65,"#bd7e18"],[.89,"#f8e9a5"],[1,"#9f6314"]])foil.addColorStop(x,v);
 const wave=(q,t,color)=>{
 c.beginPath();c.moveTo(0,h);for(let i=0;i<=width;i+=4)c.lineTo(i,h*(q+.03*Math.sin((i-m)/X*3+t)+.013*Math.cos((i-m)/X*2)));
 c.lineTo(width,h);c.closePath();c.fillStyle=color;c.fill()
 };
 wave(.836,.6,foil);wave(.85,.6,blue);wave(.899,1.3,'#ffffff20');
 if(flat){fill(blue,0,0,width,60);fill(foil,0,60,width,10)}
 const cy=big?.19:.224;
 wordmark(c,m,cy*h,X*(big?.84:.92));
 let fs=big?141:tube?168:156;
 let lines=p.parts.length===3?['BPC-157 + KPV','+ Cartalax']:!big&&p.parts.length===2?[p.parts[0],'+ '+p.parts[1]]:[p.name];
 lines.forEach((v,i)=>text(v,m,h*(.492+(i-(lines.length-1)*.5)*(big?.133:.09)),lines.length===2?fs*.80:fs,735,ink,X));
 text(p.format.toUpperCase(),m,h*.682,big?59:78,665,blue,X*.94);
 text(p.size+'   /   RESEARCH USE ONLY',m,h*.787,big?36:42,570,'#223f5f',X*.91);
 text(p.sku,m,h*.961,big?33:40,600,'#ffffff');
 if(!flat)for(let x of [width*.215,width*.785]){
  const w=X*.72;
  text(x<m?'MATERIAL DETAILS':'LABORATORY ONLY',x,h*.29,big?44:54,690,blue,w);
  fill(foil,x-w/2,h*.344,w,5);
  const lines=x<m?[p.name,p.kind+'  /  '+p.format,p.size,p.sku]:['For research use only.','Not for human or','veterinary use.',brand];
  lines.forEach((v,i)=>text(v,x,h*(.435+i*.094),big?36:44,535,ink,w));
 }
 if(!flat)for(let shift of [-width,0]){
  c.save();c.translate(shift+width,0);c.drawImage(mark,-X*.135,h*.13,X*.27,X*.27);
  text('RESEARCH USE ONLY',0,h*.615,big?47:49,690,ink,X*.69);
  text('Not for human or veterinary use',0,h*.716,big?35:38,550,ink,X*.76);c.restore()
 }
 return texture(c);
}
function lidPrint(cap,y,r,tone){
 const c=canvas(640,640);
 c.beginPath();c.arc(320,320,312,0,pi*2);c.fillStyle='#fcfdff';c.fill();c.strokeStyle='#ba8730';c.lineWidth=12;c.stroke();
 c.drawImage(mark,85,85,470,470);const disc=mesh(cap,new T.CircleGeometry(r,112),new T.MeshBasicMaterial({map:texture(c),transparent:true,depthWrite:false}),y);
 disc.rotation.x=-pi/2;
}
function jar(object,cap,label,p,plastic,blue,foil){
 const R=1.319;
 lathe(object,[[0,-1.48],[1.17,-1.48],[1.26,-1.457],[1.309,-1.38],[R,-1.28],[R,.52],[1.3,.605],[1.19,.65],[1.17,.705],[1.17,1.032],[1.152,1.064],[1.055,1.067],[1.039,1.036],[1.04,.5],[0,.5]],plastic);
 ring(object,R+.002,-1.305,.54,label);
 ring(object,1.308,-1.37,-1.32,foil);
 lathe(object,[[1.163,.71],[1.21,.72],[1.21,.765],[1.163,.779]],plastic);
 for(let i=0;i<2;i++){
 const a=mesh(object,new T.TorusGeometry(1.18,.033,8,112),plastic,.87+i*.1);
 a.rotation.x=pi*.505}
 let surface=new T.RingGeometry(0,1.053,160,64),pos=surface.attributes.position;
 for(let i=0;i<pos.count;i++){let x=pos.getX(i),y=pos.getY(i),r=Math.hypot(x,y),a=Math.atan2(x,y);
 pos.setZ(i,.05*Math.cos(3*a+14*r)*Math.sin(pi*r)+.052*(1.-r)+.04*Math.pow(1-r,14))}
 surface.computeVertexNormals();
 const gel=mesh(object,surface,mat(0x9bd8f9,.19),.978);gel.rotation.x=-pi/2;
 cap.position.y=1.13;
 lathe(cap,[[1.23,-.46],[1.32,-.46],[1.351,-.436],[1.361,-.39],[1.361,.263],[1.354,.304],[1.316,.35],[1.26,.374],[1.2,.374],[1.16,.352],[0,.352]],blue);
 ring(cap,1.3615,-.376,-.324,foil);
 ring(cap,1.3615,-.309,-.3,foil);
 lathe(cap,[[1.23,-.46],[1.23,.23],[0,.23]],plastic);
 lidPrint(cap,.357,.775,p.tone)
}

function pack(object,cap,label,p,plastic,blue,foil){
 const seal=new T.BoxGeometry(1.69,.14,.045),tube=p.shape==='tube';
 if(tube){
 const shell=new T.CylinderGeometry(1,1,2.62,100,35,true,-pi);
 const pos=shell.attributes.position;
 for(let n=0;n<pos.count;n++){
  let t=pos.getY(n)/2.62+.5;pos.setX(n,pos.getX(n)*(.57+.275*t));
  pos.setZ(n,pos.getZ(n)*(.556*Math.pow(Math.max(0,1-t*t),.68)+.014));
 }
 shell.computeVertexNormals();mesh(object,shell,label,.235);
 mesh(object,seal,plastic,1.607);
 const ribs=new T.InstancedMesh(new T.CylinderGeometry(.005,.005,.13,6),plastic,72);
 for(let i=0;i<72;i++)ribs.setMatrixAt(i,new T.Matrix4().makeTranslation(-.823+i*.0232,1.607,.022));
 object.add(ribs);
 lathe(object,[[0,-1.2],[.41,-1.2],[.56,-1.13],[.57,-1.07]],plastic);
 lathe(cap,[[0,-1.66],[.49,-1.66],[.54,-1.63],[.56,-1.57],[.56,-1.14],[.54,-1.116],[.44,-1.116],[0,-1.116]],blue);
 ring(cap,.562,-1.53,-1.514,foil);
 }else if(p.shape==='pump'){
 lathe(object,[[0,-1.91],[.50,-1.91],[.565,-1.87],[.575,-1.81],[.575,.65],[.56,.70],[.43,.75],[.25,1.1],[0,1.1]],plastic);
 ring(object,.579,-1.81,.625,label);ring(object,.579,-1.845,-1.81,foil);
 lathe(cap,[[.50,.658],[.57,.658],[.575,.69],[.575,1.09],[.54,1.16],[.28,1.16],[0,1.16]],blue);
 ring(cap,.577,.707,.737,foil);ring(cap,.22,1.16,1.50,plastic);
 lathe(cap,[[0,1.42],[.36,1.42],[.43,1.47],[.45,1.7],[.4,1.735],[0,1.735]],plastic);
 const n=mesh(cap,new T.BoxGeometry(.78,.18,.23),plastic,1.57);n.position.x=-.51;
 const nozzle=mesh(cap,new T.CylinderGeometry(.042,.042,.012,32),blue,1.57);nozzle.position.x=-.903;nozzle.rotation.z=pi*.5;
 }else{
 for(let j of [1,-1]){
 const surf=new T.PlaneGeometry(2.08,2.83,80,70),pos=surf.attributes.position;
 for(let i=0;i<pos.count;i++){
 const x=pos.getX(i),y=pos.getY(i),a=Math.abs(x),b=Math.abs(y);
 const inner=Math.max(0,(1-Math.pow(a/.943,3)))*Math.max(0,1-Math.pow(b/1.248,4));
 pos.setZ(i,.004+.165*Math.sqrt(inner)+.003*Math.sin(43*x+y*2)*Math.cos(14*y)+.02*Math.sin(x*2-y)*inner);
 }
 surf.computeVertexNormals();let s=mesh(object,surf,label);s.rotation.y=j===1?0:pi;
 }
 }
}
export function packageModel(p){
 const object=new T.Group(),cap=new T.Group();object.add(cap);
 const label=art(makeLabel(p)),plastic=mat(white,.34),blue=lacquer(p.tone),foil=lacquer(gold,1);
 (p.shape==='jar'?jar:pack)(object,cap,label,p,plastic,blue,foil);
 return {object,cap}
}
