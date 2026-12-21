'use strict';
function initView(canvas,data,pose,initial,move,unavailable) {
 const gl=canvas.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'high-performance',premultipliedAlpha:true});
 if(!gl)throw Error('WebGL 2 unavailable');
 const {pos,norm,ao,tri}=data;
 const {abs,min,max,cos,sin,PI,hypot,round}=Math;
 const clamp=(x,l,h)=>max(l,min(x,h));
 const vertex=`#version 300 es
 layout(location=0)in vec3 P;
 layout(location=1)in vec3 N;
 layout(location=2)in float A;
 uniform mat3 basis;
 uniform vec3 center;
 uniform vec4 framing;
 out vec3 p;
 out vec3 n;
 out float ambient;
 void main(){
  vec3 v=basis*(P-center);
  float w=1.-v.z/3200.;
  gl_Position=vec4(v.xy*framing.xy+framing.zw*w,-v.z*.0025,w);
  p=P; n=basis*N; ambient=A;
 }`;
 const fragment=`#version 300 es
 precision highp float;
 uniform sampler2D footprint;
 uniform vec3 tint;
 uniform int pass;
 uniform float shade;
 in vec3 p;
 in vec3 n;
 in float ambient;
 out vec4 outColor;
 float s(float t){return clamp(t,0.,1.);}
 float grain(vec2 v){vec3 a=fract(vec3(v.xyx)*.1031);a+=dot(a,a.zxy+33.33);return fract((a.x+a.y)*a.z);}
 void main(){
  if(pass==0){
   vec2 st=(p.xy+vec2(72.,128.))/vec2(456.,256.);
   float opacity=texture(footprint,st).a*shade;
   outColor=vec4(vec3(.09,.066,.03)*opacity,opacity);return;
  }
  vec3 b=normalize(n);
  float dark=1.-dot(tint,vec3(.34));
  float k=.545*pow(s(dot(vec3(-.63,.705,.324),b)),.84);
  float fill=.118*(.5+.5*b.x)+.16*(.5+.5*b.y)+.126;
  float rim=.51*pow(s(dot(vec3(.71,.58,-.25),b)),2.6);
  float spec=pow(s(dot(vec3(-.361,.45,.816),b)),14.)*.128+pow(s(dot(vec3(.80,.40,.44),b)),14.)*.15;
  float edge=.19*pow(1.-s(b.z),3.)*s(b.y+.57);
  float facing=.021+(fill+k+rim*(1.+dark*.67)+spec*(.79+dark*1.93)+edge*(1.+1.12*dark))*pow(ambient,1.57);
  float value=pow(facing*mix(1.,.79+.21*s(p.z/10.),shade),.61);
  vec3 v=value*tint+(.047+dark*.306)*max(0.,value-.705);
  vec3 rgb=min(vec3(.875),v)+.1215*(1.-exp(-max(v-.875,vec3(0.))/.1215));
  float noise=(grain(gl_FragCoord.xy)-.5)*.04;
  outColor=vec4(rgb+noise,1.);
 }`;
 function compile(type,src){
  const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh;
 }
 const program=gl.createProgram();
 for(const shader of [compile(gl.VERTEX_SHADER,vertex),compile(gl.FRAGMENT_SHADER,fragment)]){gl.attachShader(program,shader);gl.deleteShader(shader)}
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const u=Object.fromEntries(['basis','center','framing','tint','pass','shade','footprint'].map(k=>[k,gl.getUniformLocation(program,k)]));
 function input(id,arr,d=3,byte=false){
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,arr,gl.STATIC_DRAW);
  gl.enableVertexAttribArray(id);gl.vertexAttribPointer(id,d,byte?gl.UNSIGNED_BYTE:gl.FLOAT,byte,0,0)
 }
 const shoe=gl.createVertexArray();gl.bindVertexArray(shoe);
 input(0,pos);input(1,norm);input(2,ao,1,true);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,tri,gl.STATIC_DRAW);
 const plane=gl.createVertexArray();gl.bindVertexArray(plane);
 input(0,new Float32Array([-72,-128,0,384,-128,0,-72,128,0,384,128,0]));gl.bindVertexArray(null);
 const lo=[1e3,1e3,1e3],hi=[-1e3,-1e3,-1e3];
 const mask=document.createElement('canvas');mask.width=912;mask.height=512;
 const m=mask.getContext('2d'),bucket=m.createImageData(912,512),pixels=bucket.data;
 for(let i=0;i<pos.length;i+=3){
  for(let j=0;j<3;j++){let a=pos[i+j];lo[j]=min(lo[j],a);hi[j]=max(hi[j],a)}
  if(pos[i+2]>24)continue;
  let k=4*(round((pos[i]+72)*2)+912*round((pos[i+1]+128)*2))+3;
  let a=255*Math.exp(-.1*pos[i+2]);
  for(let r=k-3648;r<=k+3648;r+=3648){pixels[r-4]=max(a,pixels[r-4]);pixels[r]=max(a,pixels[r]);pixels[r+4]=max(a,pixels[r+4])}
 }
 m.putImageData(bucket,0,0);
 const out=mask.cloneNode(),ctx=out.getContext('2d');
 for(let [blur,strength,x,y] of [[28,.26,-19,16],[14,.45,-9.5,5],[5,.51,-2,3],[2.5,.46,0,0]]){
   ctx.globalAlpha=strength;ctx.filter='blur('+blur+'px)';ctx.drawImage(mask,x,y)
 }
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,out);gl.generateMipmap(gl.TEXTURE_2D);
 gl.uniform1i(u.footprint,0);gl.uniform3fv(u.center,lo.map((a,i)=>(a+hi[i])/2));
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let W,H,base,zoom=1,panX=0,panY=0,drawTask=0,transition=0,cleaned=false;
 let az=pose[0],el=pose[1],tone=initial;
 function draw(){
  if(cleaned||!W||!H)return;
  const c=cos(az),s=sin(az),b=sin(el),a=cos(el);
  gl.uniformMatrix3fv(u.basis,false,[-c,-s*b,s*a,-s,c*b,-c*a,0,a,b]);
  gl.uniform4f(u.framing,2*base*zoom/W,2*base*zoom/H,panX*2/W,-panY*2/H);
  gl.uniform3fv(u.tint,tone.map(v=>v/255));
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  let amount=clamp(b*6,0,1)*clamp((1-b)*4.3,0,1);
  gl.uniform1f(u.shade,amount);
  if(amount>.01){
    gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.uniform1i(u.pass,0);
    gl.bindVertexArray(plane);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  }
  gl.enable(gl.CULL_FACE);gl.enable(gl.DEPTH_TEST);gl.frontFace(gl.CW);gl.uniform1i(u.pass,1);
  gl.bindVertexArray(shoe);gl.drawElements(gl.TRIANGLES,tri.length,gl.UNSIGNED_INT,0);
  gl.bindVertexArray(null);
 }
 function redraw(){if(!drawTask)drawTask=requestAnimationFrame(()=>{drawTask=0;draw()})}
 function resize(){
  W=canvas.clientWidth;H=canvas.clientHeight;
  if(W<1||H<1)return;
  let dpr=min(2.25,max(1.5,devicePixelRatio),2650/max(W,H));
  canvas.width=round(W*dpr);canvas.height=round(H*dpr);gl.viewport(0,0,canvas.width,canvas.height);
  base=min(W*(W<600?.90:.83)/(hi[0]-lo[0]),(H-92)/184);draw()
 }
 const ro=new ResizeObserver(resize);ro.observe(canvas);resize();
 function cancel(){cancelAnimationFrame(transition)}
 function view(i){
   cancel();
   const [a,b]=[pose,[0,0],[0,PI/2],[0,-PI/2]][i];
   const start=performance.now(),d=Math.atan2(sin(a-az),cos(a-az)),aa=az,bb=el,z=zoom,x=panX,y=panY;
   const tick=t=>{
    const k=reduce.matches?1:clamp((t-start)/480,0,1),f=k*k*(3-2*k);
    az=aa+d*f;el=bb+(b-bb)*f;zoom=z+(1-z)*f;panX=x*(1-f);panY=y*(1-f);
    draw();if(k<1)transition=requestAnimationFrame(tick)
   };transition=requestAnimationFrame(tick)
 }
 const turn=(x,y)=>{az+=x;el=clamp(el+y,-PI/2,PI/2);move();redraw()};
 function zoomAt(f,x=0,y=0){
   const z=clamp(zoom*f,.62,3.75),r=z/zoom;
   panX=clamp(x+(panX-x)*r,-.48*W*z,.48*W*z);
   panY=clamp(y+(panY-y)*r,-.36*H*z,.36*H*z);
   zoom=z;move();redraw()
 }
 const origin=()=>{let r=canvas.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]};
 const pts=new Map();
 const listeners=new AbortController();
 function on(ev,cb){canvas.addEventListener(ev,cb,{signal:listeners.signal,passive:false})}
 on('pointerdown',e=>{
  if(e.pointerType==='mouse'&&e.button!==0)return;
  cancel();canvas.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);
 });
 on('pointermove',e=>{
   const p=pts.get(e.pointerId);if(!p)return;
   const x=e.clientX,y=e.clientY,dx=x-p[0],dy=y-p[1];
   if(pts.size===1){
    if(e.shiftKey){panX+=dx;panY+=dy;zoomAt(1)}
    else turn(-dx*4.6/W,dy*3.45/min(W,H))
   }else{
    const q=Array.from(pts.values()).find(o=>o!==p),d=hypot(p[0]-q[0],p[1]-q[1]);
    const [cx,cy]=origin();panX+=dx*.5;panY+=dy*.5;
    if(d>6)zoomAt(hypot(x-q[0],y-q[1])/d,(x+q[0])*.5-cx,(y+q[1])*.5-cy)
   }
   pts.set(e.pointerId,[x,y])
 });
 for(const n of ['pointercancel','lostpointercapture','pointerup'])on(n,e=>pts.delete(e.pointerId));
 on('wheel',e=>{
   if(!e.ctrlKey&&Math.sign(e.deltaY)>0&&zoom<=1)return;
   cancel();e.preventDefault();const [x,y]=origin();
   zoomAt(Math.exp(-e.deltaY*(e.deltaMode?16:1)*(e.ctrlKey?.008:.0016)),e.clientX-x,e.clientY-y)
 });
 on('dblclick',()=>{move();view(0)});
 on('keydown',e=>{
  if(e.ctrlKey||e.metaKey)return;
  let fn=({ArrowLeft:()=>turn(-.15,0),ArrowRight:()=>turn(.15,0),ArrowUp:()=>turn(0,.12),ArrowDown:()=>turn(0,-.12),'+':()=>zoomAt(1.2),'=':()=>zoomAt(1.2),'-':()=>zoomAt(1/1.2),'0':()=>{move();view(0)}})[e.key];
  if(fn){e.preventDefault();cancel();fn()}
 });
 on('webglcontextlost',e=>{if(!cleaned)unavailable()});
 return {resize,view,shade(rgb){tone=rgb;redraw()},dispose(){
   cleaned=true;ro.disconnect();cancel();cancelAnimationFrame(drawTask);listeners.abort();gl.getExtension('WEBGL_lose_context')?.loseContext()
 }}
}
