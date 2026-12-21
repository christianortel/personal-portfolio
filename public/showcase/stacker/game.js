(() => {
  'use strict';
  const el=id=>document.getElementById(id);
  const canvas=el('scene');
  const storage={
    get(key){try{return Number(localStorage.getItem('wagyu2d.'+key))||0;}catch{return 0;}},
    set(key,value){try{localStorage.setItem('wagyu2d.'+key,String(value));}catch{}}
  };
  const format=x=>x.toLocaleString('en-US');
  const pressed=new Set();
  const dt=1/120;
  let game=null,aim=null,screen='title',was='',time=0,acc=0,ending=0,high=0,bestScore=0,
      muted=!!storage.get('mute'),frame=0,started=false;
  const width=()=>1000*innerWidth/innerHeight;
  const record=()=>game.mode==='classic'?'classic':'endless';
  const active=()=>screen==='play'&&game&&game.phase!=='over';

  function resize(){
    const factor=Math.min(devicePixelRatio||1,2,Math.sqrt(3400000/(innerWidth*innerHeight)));
    canvas.width=Math.round(innerWidth*factor);
    canvas.height=Math.round(innerHeight*factor);
    if(game){
      aim=null;game.resize(width());Kitchen.draw(game);
    }
  }
  function soundButton(){
    Radio.mute(muted);
    const name=muted?'Unmute':'Mute';
    for(const button of [el('sound'),el('pauseSound')]){
      button.title=name+' (M)';
      button.setAttribute('aria-label',name);
      button.querySelector('use').setAttribute('href',muted?'#quiet':'#loud');
    }
  }
  function toggleMute(){
    Radio.unlock();muted=!muted;storage.set('mute',+muted);soundButton();Radio.sound('tap');
  }
  function full(){
    if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
    else if(document.fullscreenEnabled)document.documentElement.requestFullscreen().catch(()=>{});
  }
  function fullscreenChange(){
    const fs=!!document.fullscreenElement;
    el('full').querySelector('use').setAttribute('href',fs?'#shrink':'#expand');
    el('full').setAttribute('aria-label',fs?'Exit full screen':'Full screen');
    el('full').title=el('full').getAttribute('aria-label')+' (F)';
  }
  function show(name){
    was=screen;screen=name;
    const menu=!game,playing=name==='play',rules=name==='help',open=rules||name==='over'||name==='pause';
    aim=null;pressed.clear();
    document.body.classList.toggle('playing',!menu);
    el('title').hidden=!menu;el('hud').hidden=canvas.hidden=menu;
    el('title').inert=open;
    document.querySelector('.nav').inert=open;
    el('pause').hidden=menu;
    el('full').hidden=!menu||!document.fullscreenEnabled;
    el('shade').hidden=!open;
    el('pass').hidden=!playing||game?.phase!=='bite'||game.age<.4;
    el('hint').hidden=true;
    Radio.play(playing);
    if(open){
      el('heading').textContent=rules?'How to play':name==='over'?'Game over!':'Paused';
      el('how').hidden=!rules;
      el('results').hidden=rules;
      document.querySelector('.pup').hidden=rules;
      el('action').textContent=rules?'Got it':name==='over'?'Play again':'Resume';
      el('home').hidden=rules;
      el('rules').hidden=name!=='pause';
      el('pauseSound').hidden=name!=='pause';
      if(!rules){
        const classic=game.mode==='classic';
        const newBest=classic?game.score>bestScore:game.best>high;
        el('status').textContent=classic?'Classic  •  '+game.served+' served':Kitchen.progress(game.height);
        el('high').textContent=format(game.best);
        el('points').textContent=format(game.score);
        const recordText=classic?'Best score  '+format(Math.max(bestScore,game.score)):'Best height  '+format(Math.max(high,game.best));
        el('record').textContent=name==='over'&&newBest?(classic?'New high score!':'New tallest sandwich!'):recordText;
        if(name==='over'&&newBest)Radio.sound('best');
      }
      document.querySelector('.panel').scrollTop=0;
      el('action').focus({preventScroll:true});
    }else document.activeElement?.blur();
  }
  function text(id,v){
    const box=el(id);
    if(box.textContent!==v)box.textContent=v;
  }
  function hud(){
    text('score',format(game.score));text('height',format(game.height));
    text('layerTag',game.height===1?'Layer':'Layers');
    text('scoreTag',game.mode==='classic'?'Lv '+game.level+' • Score':'Score');
    const slots=el('ick').children;
    for(let i=0;i<3;i++)slots[i].classList.toggle('on',i<game.strikes);
    el('pass').hidden=game.phase!=='bite'||game.age<.4;
    el('hint').hidden=started||game.time>2.5;
  }
  function receive(e){
    Kitchen.event(game,e);
    if(e.type==='serve')el('bonus').textContent='Yum!  +'+format(e.points);
    if(e.type==='over')Radio.play(false);
    if(e.type==='catch'||e.type==='serve'){
      if(game.score>bestScore)storage.set(record()+'.score',game.score);
      if(game.best>high)storage.set(record()+'.height',game.best);
    }
    Radio.sound(e.type==='level'?'start':e.type,game.height);
  }
  function start(mode){
    Radio.unlock();Radio.sound('start');
    game=new Tower(mode,width(),receive);
    Kitchen.reset();ending=acc=0;started=false;
    high=storage.get(record()+'.height');bestScore=storage.get(record()+'.score');
    show('play');render();
  }
  function render(){
    cancelAnimationFrame(frame);
    time=performance.now();hud();Kitchen.draw(game);
    frame=requestAnimationFrame(tick);
  }
  function tick(now){
    if(screen!=='play')return;
    const elapsed=Math.min(.08,(now-time)/1000);time=now;
    if(game.phase==='over'){
      ending+=elapsed;
      if(ending>.68){show('over');return;}
    }else{
      const dir=Number(pressed.has('ArrowRight')||pressed.has('KeyD'))-Number(pressed.has('ArrowLeft')||pressed.has('KeyA'));
      acc+=elapsed;
      while(acc>=dt){game.update(dt,dir,aim);acc-=dt;}
      Kitchen.draw(game);hud();
    }
    frame=requestAnimationFrame(tick);
  }
  function pause(){
    if(active()){show('pause');Radio.sound('pause');}
    else if(screen==='pause'){show('play');render();Radio.sound('tap');}
  }
  function toMenu(){
    cancelAnimationFrame(frame);game=null;show('title');Radio.sound('tap');
  }
  function action(){
    if(screen==='over')start(game.mode);
    else if(screen==='help'){show(was);Radio.sound('tap');}
    else if(screen==='pause')pause();
  }
  function help(){Radio.unlock();Radio.sound('tap');show('help');}
  el('play').onclick=()=>start('endless');
  el('classic').onclick=()=>start('classic');
  el('full').onclick=full;
  el('sound').onclick=el('pauseSound').onclick=toggleMute;
  el('guide').onclick=el('rules').onclick=help;
  el('pause').onclick=pause;
  el('home').onclick=toMenu;
  el('action').onclick=action;
  function steer(e){
    if(!active()||!e.isPrimary)return;
    aim=game.width*e.clientX/innerWidth;started=true;
  }
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);steer(e);};
  canvas.onpointermove=steer;
  canvas.onpointercancel=()=>{aim=null;};
  canvas.oncontextmenu=e=>e.preventDefault();
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey)return;
    const k=e.code;
    if(active()&&['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(k)){
      e.preventDefault();pressed.add(k);aim=null;started=true;return;
    }
    if(e.repeat)return;
    if(k==='KeyM')toggleMute();
    else if(k==='KeyF')full();
    else if(k==='Escape'&&screen==='help')action();
    else if(k==='Escape'&&screen==='over')toMenu();
    else if(k==='KeyP'||k==='Escape'||k==='Space'&&document.activeElement.tagName!=='BUTTON'){
      e.preventDefault();
      if(k==='Space'&&screen==='title')start('endless');
      else if(k==='Space'&&screen==='over')action();
      else pause();
    }else if(k==='Enter'&&screen==='title'&&document.activeElement.tagName!=='BUTTON')start('endless');
  });
  window.addEventListener('keyup',e=>pressed.delete(e.code));
  window.addEventListener('resize',resize);
  window.addEventListener('blur',()=>{if(active())pause();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&active())pause();});
  document.addEventListener('fullscreenchange',fullscreenChange);
  for(const tile of document.querySelectorAll('[data-snack]')){
    Deli.draw(tile.getContext('2d'),tile.dataset.snack,tile.width/2,tile.height/2,tile.width*.96,true);
  }
  resize();soundButton();show('title');
})();
