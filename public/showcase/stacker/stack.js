// The plate, the last slice and every drop share a 1000-unit-high playfield.
// The tower grows in world space. Only its visible section needs to be drawn.
(() => {
  'use strict';
  const fillings=['tomato','lettuce','ham','bacon','cheese','turkey','pickles','egg'];
  const bad=['fish','boot','sock','mold','grime'];
  const widths={lettuce:1.08,cheese:1.04,ham:1.04,bacon:1.025,toast:1.04,fish:.88,sock:.53,boot:.68,mold:.85,grime:.68};
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const toastPeak=131;
  const contactY=(item,top,size)=>top-size*(item.hazard?(item.kind==='fish'?.16:.224):.11);

  class Tower {
    constructor(mode,width,emit=()=>{},random=Math.random) {
      this.mode=mode;
      this.emit=emit;
      this.random=random;
      this.time=this.age=this.travel=this.score=this.best=this.served=this.strikes=0;
      this.serial=this.vx=this.wobble=this.drift=this.climb=this.immune=this.match=0;
      this.layers=[];
      this.drops=[];
      this.width=width;
      this.x=width*.44;
      this.side=1;
      this.phase='catch';
      this.startWave();
    }
    get size(){return Math.min(170,this.width*.211);}
    get step(){return this.size*.172;}
    get height(){return this.layers.length;}
    get level(){return this.mode==='classic'?1+this.served:1+Math.floor(this.height/10);}
    get pace(){return 1-Math.exp(-this.height/67-this.served*.142-this.time/350);}
    get camera(){return this.climb*this.step;}
    get baseY(){return 934-1.235*this.size+this.camera;}
    get topY(){return this.baseY-this.step*this.height-.112*this.size;}
    get topX(){return this.layerX(this.height);}
    get altitude(){
      // The foreground travels with the plate as it leaves the frame. The
      // scenery catches up gradually, so the Moon passes at layer 100.
      const a=this.climb;
      const near=Math.min(a,4);
      const difference=near*(46.66666667-this.step);
      return a*46.66666667-difference*(1-clamp((a-4)/9,0,1));
    }
    layerX(index) {
      const u=Math.max(0,1-(this.height-index)/18);
      const wave=this.wobble*u+this.size*.022*Math.sin(index*.7+this.time*3.1);
      return this.x+Math.min(1,index/5)*wave;
    }
    resize(width) {
      const ratio=width/this.width,top=this.topY,oldSize=this.size;
      this.width=width;this.vx*=ratio;
      this.x=clamp(this.x*ratio,.72*this.size,width-.72*this.size);
      this.drift*=this.size/oldSize;this.wobble*=this.size/oldSize;
      for (const item of this.drops) {
        item.x*=ratio;
        if(item.past)continue;
        const toast=item.kind==='toast';
        if(toast&&item.age<item.duration)continue;
        // Remap the remaining fall to the new contact line. Toast follows a
        // timed arc, so its future frames need the same change of scale.
        const origin=toast?toastPeak:0;
        const scale=(contactY(item,this.topY,this.size)-origin)/(contactY(item,top,oldSize)-origin);
        item.y=origin+(item.y-origin)*scale;
        if(toast)item.fallScale*=scale;
      }
      this.faceIn();
    }
    faceIn() {
      const reach=this.size*2.02;
      if(this.x>this.width-reach)this.side=-1;
      else if(this.x<reach)this.side=1;
    }
    say(type,props={}) { this.emit({type,x:this.topX,y:this.topY,...props}); }
    choose(list){return list[Math.floor(this.random()*list.length)];}
    drop(kind,x,y=-74) {
      const hazard=bad.includes(kind),speed=1+this.pace*.83;
      this.drops.push({kind,x,y,hazard,id:++this.serial,age:0,past:false,
        speed:218*speed,gravity:86*speed*speed,ratio:widths[kind]||1});
    }
    startWave(){
      this.phase='catch';this.age=0;this.climb=0;
      this.drops.length=0;this.layers.length=0;
      this.wobble=this.drift=this.vx=this.match=0;
      this.gap=2;
      this.nextToast=6.2;this.nextFood=.29;
      this.lastLane=.75;
      this.drop(this.served?this.choose(fillings):'lettuce',this.x,274);
      this.drop('tomato',this.x>this.width*.55?this.width*.24:this.width*.7,104);
    }
    toast(){
      let aim=.16+this.random()*.66;
      for(const i of this.drops) if(i.hazard && !i.past &&
        Math.abs(i.x-aim*this.width)<1.4*this.size)aim=i.x>this.width/2?.21:.79;
      // Above the kitchen, let toast sail in from beyond the right edge.
      const start=this.altitude>50?1+this.size*.56/this.width:this.width>=875?.958:.972;
      this.drop('toast',this.width*start,404);
      Object.assign(this.drops.at(-1),{aim,start,duration:.92-.15*this.pace,fallScale:1});
      this.nextToast=this.age+7.2-this.pace*1.25;
      this.say('pop');
    }
    spawn() {
      if(this.age>=this.nextToast && this.height)this.toast();
      if(this.age<this.nextFood)return;
      const hazard=this.gap===0;
      if(hazard)this.gap=Math.max(1,2+Math.floor(this.random()*2.5-this.pace*.99));
      else this.gap--;
      const kind=this.choose(hazard?bad:fillings);
      let lane=this.random();
      if(Math.abs(lane-this.lastLane)<.24)lane=(lane+.48)%1;
      const edge=this.size*.8;
      let x=edge+lane*(this.width-2*edge);
      if(hazard){
        if(this.time>4&&this.random()<.45)x=this.topX+(this.random()-.5)*.65*this.size;
        const toast=this.drops.find(i=>i.kind==='toast'&&!i.past);
        if(toast&&Math.abs(toast.aim*this.width-x)<1.18*this.size)
          x=toast.aim>.5?edge:this.width-edge;
      }
      this.lastLane=lane;
      this.drop(kind,clamp(x,edge,this.width-edge));
      this.nextFood+=Math.max(.39,(.715+.18*this.random())/(1+.68*this.pace));
    }
    move(dt,direction,aim) {
      const tracking=!direction && Number.isFinite(aim);
      const bound=.7*this.size;
      const difference=tracking?clamp(aim,bound,this.width-bound)-this.x:0;
      const speed=this.width*(tracking?1.64:.84);
      const v=tracking?clamp(difference*31,-speed,speed):speed*direction;
      this.vx+=(v-this.vx)*(1-Math.exp(-dt*(tracking?55:direction?25:44)));
      if(tracking && (Math.abs(difference)<.3||Math.abs(this.vx*dt)>Math.abs(difference)&&this.vx*difference>0)){
        this.x+=difference;this.vx=0;
      }
      const oldX=this.x;
      this.x=clamp(this.x+dt*this.vx,bound,this.width-bound);
      if(this.x===oldX)this.vx=0;
      this.travel+=Math.abs(this.x-oldX)/this.size;
      this.faceIn();
      const bend=this.size*Math.min(.42,.032+this.height*.0078);
      const target=bend*(.34*Math.sin(3.2*this.time)-.8*clamp(this.vx/this.width,-1,1));
      this.drift+=((target-this.wobble)*151-13*this.drift)*dt;
      this.wobble=clamp(this.wobble+this.drift*dt,-bend,bend);
    }
    award(points) {
      const heals=Math.floor((this.score+points)/1000)-Math.floor(this.score/1000);
      this.score+=points;
      if(heals>0&&this.strikes){
        this.strikes=Math.max(0,this.strikes-heals);
        this.say('heal');
      }
    }
    catchItem(item){
      const {kind,hazard}=item;
      if(hazard){
        if(this.time<this.immune)return;
        this.strikes++;this.immune=this.time+.66;this.match=0;
        this.say('ick',{kind});
        if(this.strikes===3){
          this.phase='over';this.age=0;this.vx=0;
          this.say('over');
        }
        return;
      }
      if(kind==='toast'&&this.mode==='classic'){
        const points=30+this.height*(10+Math.min(this.height,18)*3);
        this.served++;this.award(points);
        this.phase='bite';this.age=0;this.vx=0;this.drops.length=0;
        this.say('serve',{points});return;
      }
      // Endless play has exactly one tower. Toast stays in it like an extra
      // club-sandwich layer. There is no automatic serving or height cap.
      const same=this.layers.at(-1)?.kind===kind;
      this.match=same?Math.min(4,this.match+1):1;
      this.layers.push({kind,ratio:item.ratio||1,born:this.time,offset:clamp((item.x-this.topX)*.07,-.035*this.size,.035*this.size)/this.size});
      this.best=Math.max(this.best,this.height);
      const points=kind==='toast'?50:10*this.match;
      this.award(points);
      this.say('catch',{points,kind,multiple:this.match});
    }
    fall(item,dt){
      item.age+=dt;
      if(item.kind==='toast'){
        const u=item.age/item.duration;
        item.y=toastPeak+273*(u-1)**2*item.fallScale;
        item.x=this.width*(item.aim+(item.start-item.aim)*Math.max(0,1-u/1.5)**2);
        if(u<1)return false;
      }else{
        item.speed+=item.gravity*dt;item.y+=item.speed*dt;
      }
      if(item.past)return false;
      if(item.y<contactY(item,this.topY,this.size))return false;
      item.past=true;
      return Math.abs(item.x-this.topX)<this.size*(item.hazard?.505:.695);
    }
    update(dt,direction=0,aim=null){
      if(this.phase==='over')return;
      this.time+=dt;this.age+=dt;
      if(this.phase==='bite'){
        if(this.age>=1.95){this.startWave();this.say('level');}
        return;
      }
      const target=Math.max(0,this.height-10);
      this.climb+=(target-this.climb)*(1-Math.exp(-10*dt));
      this.move(dt,direction,aim);
      this.spawn();
      for(let k=this.drops.length-1;k>=0;k--){
        const i=this.drops[k];
        if(this.fall(i,dt)){
          this.drops.splice(k,1);
          this.catchItem(i);
          if(this.phase!=='catch')break;
        } else if(i.y>1130)this.drops.splice(k,1);
      }
    }
  }
  window.Tower=Tower;
})();
