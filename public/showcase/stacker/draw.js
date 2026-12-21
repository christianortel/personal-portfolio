// Illustration and animation use the same coordinates as the simulation.
(() => {
  'use strict';
  const byId=name=>document.getElementById(name);
  const c=byId('scene').getContext('2d',{alpha:false});
  const {sin,cos,min,max,PI,abs}=Math;
  const sprites=[
    // Source rectangle, followed by the plate anchor in the atlas.
    [94,0,536,532,229,307], [755,0,561,532,896,310],
    [94,538,540,509,229,825], [755,538,561,548,896,856]
  ];
  const clamp=(v,a,b)=>max(a,min(b,v));
  const landmarks=new Map([[0,'Kitchen'],[20,'Attic'],[36,'Rooftops'],[55,'Clouds'],[76,'Outer space'],[100,'Moon'],[119,'Mars'],[141,'Saturn'],[162,'Neptune']]);
  function progress(height){
    let here;
    for(const [count,place] of landmarks){
      if(count>height)return here+'  →  '+place+' at '+count+' layers';
      here=place;
    }
    return height<180?'Neptune  •  Keep climbing!':'Deep space  •  '+height+' layers';
  }
  const colors=['#fffadd','#ffce27','#ff5551','#86f9ff','#9cde44'];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let effects=[],banner=null,lastGross=-10,lastYum=-10;
  function reset(){
    effects=[];banner=null;lastGross=lastYum=-10;
  }
  function event(g,e){
    const {type,x,y,points,multiple}=e;
    const time=g.time,s=g.size;
    if(type==='catch'||type==='ick'||type==='heal'){
      const good=type==='catch',heal=type==='heal';
      if(good)lastYum=time;
      else if(!heal)lastGross=time;
      const big=good&&landmarks.get(g.height);
      if(big){
        banner={text:(big==='Moon'?'The Moon':big)+'!',time};
        Radio.sound('height');
      }
      const message=good?'+'+points:heal?'−1 Ick':'Ick!';
      const color=good?(multiple>1?'#86f9ff':'#fff076'):heal?'#baff87':'#ff7057';
      effects.push({message,x,y:y-s*(heal?.7:.3),time,color});
      if(!reduced)for(let i=0;i<(big?37:10);i++){
        const a=Math.random()*PI;
        effects.push({x:x+s*.5*cos(a),y,time,vx:s*(.3+Math.random()*1.3)*cos(a),
          vy:-s*(1+Math.random()*1.7)*sin(a),size:s*(.026+Math.random()*.05),
          color:good||heal?colors[i%5]:(i%2?'#99dc36':'#c7f950')});
      }
    }
    if(type==='level'){reset();banner={text:'Level '+g.level,time};}
  }
  function glint(x,y,r,fill='#fff6bb'){
    c.fillStyle=fill;c.beginPath();c.moveTo(x,y-r);
    c.quadraticCurveTo(x+r*.1,y-r*.1,x+r*.75,y);
    c.quadraticCurveTo(x+r*.1,y+r*.1,x,y+r);
    c.quadraticCurveTo(x-r*.1,y+r*.1,x-r*.75,y);
    c.quadraticCurveTo(x-r*.1,y-r*.1,x,y-r);c.fill();
  }
  function roof(w,y){
    if(y<-50||y>1320)return;
    c.save();c.translate(0,y);
    const chimney=w*.23;
    c.fillStyle='#662b2a';c.fillRect(chimney-6,-305,112,175);
    for(let i=0;i<5;i++){
      c.fillStyle=i%2?'#c5604a':'#af493b';c.fillRect(chimney,-302+i*30,100,27);
      c.fillStyle='#78342c';c.fillRect(chimney+(i%2?25:75),-302+i*30,4,27);
      c.fillRect(chimney+80,-302+i*30,20,27);
    }
    c.fillStyle='#683332';c.fillRect(chimney-16,-307,132,35);
    c.fillStyle='#ffd299';c.fillRect(chimney-11,-302,122,21);
    c.fillStyle='#be7340';c.fillRect(chimney-11,-289,122,8);
    c.fillStyle='#652623';c.fillRect(0,-158,w,176);
    c.fillStyle='#ffda94';c.fillRect(0,-16,w,26);
    c.strokeStyle='#87291d';c.lineWidth=5;
    for(let row=0;row<3;row++){
      const start=-159+row*49;
      const ramp=c.createLinearGradient(0,start,0,start+70);
      ramp.addColorStop(0,'#ffab64');ramp.addColorStop(.21,'#f36a3f');ramp.addColorStop(.75,'#d6422a');ramp.addColorStop(1,'#ad3024');
      c.fillStyle=ramp;
      for(let x=-130+(row%2)*59;x<w;x+=118){
        c.beginPath();c.moveTo(x,start+10);
        c.quadraticCurveTo(x+59,start-10,x+118,start+10);
        c.lineTo(x+118,start+49);c.quadraticCurveTo(x+59,start+87,x,start+49);
        c.closePath();c.fill();c.stroke();
      }
    }
    c.restore();
  }
  function background(g){
    const a=g.altitude,w=g.width,t=g.time;
    if(a>1000) paintHeavens(c,w,a-2000,t);
    if(a>0&&a<2001){
      const span=max(w,1250);
      c.drawImage(byId('attic'),(w-span)/2,a-1000,span,1001);
    }
    if(a>950)roof(w,a-1000);
    if(a<1001){
      c.drawImage(byId(w<875?'pantry':'fridge'),0,a,w,1000);
      if(a>0){
        c.fillStyle='#6e341d';c.fillRect(0,a-24,w,27);
        c.fillStyle='#db7835';c.fillRect(0,a-19,w,16);
        c.fillStyle='#ffcd74';c.fillRect(0,a-19,w,6);
      }
    }
    if(!reduced&&a<980){
      for(let i=0;i<13;i++){
        const pulse=max(0,sin(t*1.8+i*11.8));
        glint(w*(.16+(i*.618)% .68),a+106+(i*159)%730,12*pulse,'#fffde4ce');
      }
    }
  }
  function wagyu(g,bob){
    const t=g.time,x=g.x,s=g.size,y=g.baseY,dir=g.side;
    const moving=abs(g.vx)>g.width*.05;
    // At layer 23 the paws are below the frame even on a phone. Complete
    // the handoff on a timer so it never stalls between two catches.
    const takeoff=t-(g.layers[22]?.born??Infinity);
    if(takeoff<.23){
      let pose=(moving&&sin(g.travel*5)>-.38)?1:0;
      if(t-lastGross<.55)pose=3;
      else if(t-lastYum<.27||g.phase==='bite')pose=2;
      const [sx,sy,w,h,px,py]=sprites[pose];
      c.save();c.translate(x,y+s*1.65*clamp(takeoff/.23,0,1)**2);c.scale(dir,1);
      c.fillStyle='#722f183f';
      c.beginPath();c.ellipse(1.075*s,1.23*s,.77*s,.097*s,0,0,2*PI);c.fill();
      c.translate(s*.04,s*.114+bob);
      const f=s*1.26/255;
      c.drawImage(byId('catcher'),sx,sy,w,h,(sx-px)*f,(sy-py)*f,w*f,h*f);
      c.restore();
    }
    // Let the plate travel down with the oldest layer. Wagyu catches up
    // beside the sandwich once the counter has moved off screen.
    const launch=clamp((takeoff-.23)/.65,0,1);
    if(launch>0){
      c.save();
      const u=1-(1-launch)**3;
      const h=1.71*s;
      const by=1000+h*.56-u*h*1.20+(reduced?0:sin(t*3)*.049*s);
      c.translate(x+dir*s*1.265,by);c.scale(dir,1);
      if(!reduced) c.rotate(-dir*g.vx/g.width*.09+sin(t*3.8)*.025);
      for(let i=0;i<4;i++){
        const f=(i*.25+t*2)%1;
        glint((.36+.19*f)*h,(.37+.23*f)*h,h*(1-f)*.065,'#ffde72');
      }
      c.drawImage(byId('rocket'),-h*.46,-h*.5,h,h);
      c.restore();
    }
  }
  function stack(g,bob){
    const s=g.size;
    const start=max(0,Math.floor((g.baseY-1080)/g.step));
    for(let i=start;i<=g.height;i++){
      const layer=g.layers[i-1];
      const y=g.baseY-g.step*i+bob;
      if(y>1110)continue;
      const x=g.layerX(i)+(layer?.offset||0)*s;
      Deli.draw(c,layer?.kind||'base',x,y,s*(layer?.ratio||1));
    }
    if(g.phase==='bite'){
      Deli.draw(c,'toast',g.topX,g.topY+bob-.095*s,s*1.05);
      Deli.draw(c,'olive',g.topX,g.topY+bob-.45*s,.58*s);
    }
  }
  function item(g,d){
    const s=g.size*d.ratio;
    const toast=d.kind==='toast';
    c.save();
    c.translate(d.x,d.y);
    if(d.past)c.globalAlpha=.53;
    c.rotate((toast?.19:.115)*sin(d.age*3+d.id));
    if(d.hazard||toast){
      const glow=c.createRadialGradient(0,0,s*.05,0,0,s*.77);
      glow.addColorStop(0,toast?'#ffe866':'#b3e420');
      glow.addColorStop(1,toast?'#fff78e00':'#bded0400');
      c.fillStyle=glow;c.fillRect(-s,-s,s*2,s*2);
    }
    if(d.hazard){
      c.lineCap='round';
      for(let i=0;i<3;i++){
        const x=(i-1)*s*.24,y=-s*(.2+Deli.fallingRatios[d.kind]*.29),h=s*(.28+sin(g.time*5+i)*.067);
        c.beginPath();c.moveTo(x,y);
        c.bezierCurveTo(x+s*.17,y-h*.4,x-s*.13,y-h*.62,x,y-h);
        c.strokeStyle='#40612b';c.lineWidth=.058*s;c.stroke();
        c.strokeStyle='#c3ff41';c.lineWidth=.029*s;c.stroke();
      }
    }else{
      if(!reduced){
        c.strokeStyle='#fffff8a6';c.lineWidth=s*.025;c.lineCap='round';
        for(let i=0;i<3;i++){
          const x=(i-1)*s*.298;
          c.beginPath();c.moveTo(x,-s*.2);c.lineTo(x,-s*(i===1?.54:.42));c.stroke();
        }
      }
      if(toast){
        glint(-s*.51,-s*.2,s*(.12+.042*sin(g.time*12)));
        glint(s*.46,s*.18,s*.119);
      }
    }
    Deli.draw(c,d.kind,0,0,s,true);
    c.restore();
  }
  function text(message,x,y,size,color){
    c.font=size+'px Titan, sans-serif';c.lineJoin='round';c.textAlign='center';c.textBaseline='middle';
    c.lineWidth=.155*size;c.strokeStyle='#502010';
    c.strokeText(message,x,y+size*.06);c.strokeText(message,x,y);
    c.fillStyle=color;c.fillText(message,x,y);
  }
  function confetti(g){
    effects=effects.filter(e=>g.time-e.time<.81);
    for(const e of effects){
      const u=(g.time-e.time)/.81;
      c.globalAlpha=min(1,(1-u)*3);
      if(e.message){
        const size=g.size*.265;
        text(e.message,clamp(e.x,size*2.2,g.width-size*2.2),e.y-g.size*(.22+.68*u),size,e.color);
      }else{
        glint(e.x+e.vx*u,e.y+e.vy*u+u*u*g.size*1.65,e.size*(1-u),e.color);
      }
    }
    if(banner&&g.time-banner.time<1.55){
      const age=g.time-banner.time;
      c.globalAlpha=clamp(min(age*7,4*(1.55-age)),0,1);
      text(banner.text,g.width*.5,193-23*age,min(g.width*.08,52),'#ffdd51');
    }
    c.globalAlpha=1;
  }
  function draw(g){
    const s=g.size,t=g.time;
    c.setTransform(c.canvas.width/g.width,0,0,c.canvas.height/1000,0,0);
    c.imageSmoothingEnabled=true;c.imageSmoothingQuality='medium';
    background(g);
    const bob=reduced?0:s*(sin(t*4)*.009-max(0,1-(t-lastYum)/.28)*.042-abs(sin(g.travel*5))*min(.042,.065*abs(g.vx/g.width)));
    for(const d of g.drops)if(d.past)item(g,d);
    wagyu(g,bob);
    stack(g,bob);
    for(const d of g.drops)if(!d.past)item(g,d);
    confetti(g);
    if(g.time-lastGross<.27){
      c.strokeStyle='rgba(243,44,30,'+(.55-2*(t-lastGross))+')';c.lineWidth=34;
      c.strokeRect(0,0,g.width,1000);
    }
  }
  window.Kitchen={draw,event,reset,progress};
})();
