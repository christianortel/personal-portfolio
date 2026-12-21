'use strict';
const $=id=>document.getElementById(id);
const list=[
  {id:'loom',name:'Loom',line:'Forma 03',color:'bone',type:'sneakers',pose:[.47,.355],width:120.7,
  intro:'A continuous web sweeps from the heel across the instep. The ribs rise around 68 openings and flatten into a solid toe cap.',
  fit:'The collar pulls over the heel. With no laces to adjust, the opening has to stretch over the instep and return to shape. The wide front leaves the toes room to spread.',
  process:'Each opening passes through the upper. A four-cell sample lets us check how the ribs bend and where they might split before printing the whole shoe.',other:'light'},
  {id:'shell',name:'Shell',line:'Ora 02',color:'ash',type:'slip-ons',pose:[.48,.35],width:121.4,
  intro:'A smooth, closed slip-on with a single tapered opening on each side. A rolled edge follows the ankle and flows into the heel.',
  fit:'The toe box stays broad across the ball of the foot. A fitted heel and a curved collar hold the shape without laces. Instep height matters for entry.',
  process:'The upper and sole form one hollow piece. The two side windows leave the front uninterrupted and remove material around the heel.',other:'slide'},
  {id:'knot',name:'Knot',line:'Forma 03',color:'clay',type:'sandals',pose:[.55,.44],width:117.7,
  intro:'Two crossing straps frame the instep. A separate loop wraps the big toe, leaving the other four open. A curved sling cups the heel.',
  fit:'The loop shown is 35 mm wide and 28 mm high. Its position matters as much as its size. The band should sit between the first two toes without pulling them together.',
  process:'The straps, loop and sole print as one piece. We modeled three loop sizes so the smallest part of the sandal can be tried on its own before choosing a full build.',other:'slide'},
  {id:'court',name:'Court',line:'Forma 03',color:'stone',type:'sneakers',pose:[.46,.35],width:121.3,
  intro:'An everyday lace-up with swept ribs, a perforated toe box and an integrated tongue. The tread changes direction under the forefoot.',
  fit:'Five pairs of eyelets let you adjust the hold across the instep without tightening the toe box. The printed tongue joins the upper at its base.',
  process:'A single printed body takes a separate textile lace, shown here unlaced. A three-eyelet strip and a section of tread isolate two places that see repeated bending and pulling.',other:'loom'},
  {id:'slide',name:'Slide',line:'Ora 02',color:'olive',type:'sandals',pose:[.55,.425],width:120.7,
  intro:'One broad band crosses the foot on a diagonal. Its curved edges merge into a low rim around the open heel.',
  fit:'The band is fixed. Its height over the instep determines how easily the foot slides in and how securely it stays in place. The heel and forefoot sit level.',
  process:'The band grows out of the sole in a continuous curve, with no buckles, glue or stitched seams. Shallow grooves run underneath the footbed.',other:'knot'},
  {id:'channel',name:'Channel',line:'Vane 01',color:'ink',type:'slip-ons',pose:[.445,.34],width:120.6,depth:16,
  intro:'A high sole with 21 open passages underfoot. Swept side vents continue the rhythm of the ribs up toward the collar.',
  fit:'The 16 mm platform raises the heel and forefoot equally. It is our thickest experiment in zero drop. For a lower profile, see Ground.',
  process:'The passages run across the sole and open on both sides. They let us vary how much material sits underfoot. How much the ribs compress still needs physical testing.',other:'ground'},
  {id:'ground',name:'Ground',line:'Vane 01',color:'fog',type:'slip-ons',pose:[.45,.34],width:120.6,
  intro:'A low-profile take on Vane. Two rows of louvers follow the toe box, with six swept openings along each side.',
  fit:'The 5 mm base places the foot close to the ground. A straighter inside edge follows the big toe. The collar and instep set the fit of this laceless upper.',
  process:'Ground carries the same upper concept as Channel on a much thinner base. Its CAD model uses 32% less material by volume than Channel.',other:'channel'},
  {id:'light',name:'Loom Light',line:'Forma 03',color:'peat',type:'sneakers',pose:[.50,.37],width:120.7,
  intro:'A quieter version of Loom. Wider openings and lower ribs follow the same curve across the foot, with less bulk at the heel.',
  fit:'The inside shape and level footbed match Loom. Slimmer ribs may change how firmly the upper holds the foot. The web junctions are the first place to check for stretching.',
  process:'The CAD model uses 19.9% less material by volume than Loom. Matched four-cell samples let us compare flexibility and resistance to tearing in the same material.',other:'loom'}
];
const colors={bone:['Bone',[232,220,196]],ash:['Graphite',[66,65,63]],ink:['Onyx',[51,51,50]],clay:['Clay',[158,81,53]],olive:['Moss',[133,132,107]],stone:['Sand',[190,174,151]],peat:['Umber',[108,88,75]],fog:['Mist',[184,182,171]]};
const categories={'collection':'All designs','sneakers':'Sneakers','slip-ons':'Slip-ons','sandals':'Sandals'};
const filtered=k=>list.filter(d=>k==='collection'||d.type===k);
const icon=(s,size=20)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${s}</svg>`;
const cube=icon('<path d="M12 1.9 21 7v10l-9 5.1L3 17V7Z M3 7l9 5 9-5m-9 5v10"/>',19);
const arrow=icon('<path d="M4 12h16m-6-6 6 6-6 6"/>');

const plus=icon('<path d="M4 12h16M12 4v16"/>',17);
const move=icon('<path d="M5.5 7.9C3 8.9 1.5 10.3 1.5 12c0 2.8 4.7 5 10.5 5s10.5-2.2 10.5-5S17.8 7 12 7H8.5M11.6 3.8 8 7l3.6 3.2"/>',24);
const rotate=icon('<path d="M4 5v6h6M4 10a8 8 0 1 1 1.1 6"/>');
const full=icon('<path d="M9 4H4v5m11-5h5v5m0 6v5h-5M9 20H4v-5"/>');
const closeFull=icon('<path d="M4 9h5V4m6 0v5h5m0 6h-5v5M9 20v-5H4"/>');
const gallery=$('main'),filter=$('filter'),options=$('filters');
const byId=id=>list.find(p=>p.id===id);
function img(id){return window.images?window.images[id]:'img/'+id+'.webp'}
function setMenu(open){
  filter.setAttribute('aria-expanded',String(open));options.hidden=!open;
}
filter.onclick=()=>setMenu(options.hidden);
filter.onkeydown=e=>{if(e.key==='ArrowDown'){setMenu(true);options.firstElementChild.focus();e.preventDefault()}};
document.addEventListener('click',e=>{if(!e.target.closest('#filter'))setMenu(false)});
document.addEventListener('focusin',e=>{if(!e.target.closest('.header-side'))setMenu(false)});
function menu(k){
 $('cat-label').textContent=k==='collection'?'Collection':categories[k];
 options.innerHTML=Object.entries(categories).map(([id,title])=>`<a href="#${id}"${id===k?' aria-current="page"':''}>${title}<span>${filtered(id).length}</span></a>`).join('');
}
const card=d=>`<a href="#${d.id}" class="card" aria-label="View ${d.name} in ${colors[d.color][0]} in 3D">
 <div class="product-photo"><img src="${img(d.id)}" alt="${d.name} in ${colors[d.color][0]}" width="1226" height="858" draggable="false"></div>
 <div class="caption"><span class="product-name">${d.name}</span><span class="tone-name">${colors[d.color][0]}</span></div>
 <span class="cube">${cube}</span></a>`;
function collection(k){
 menu(k);
 gallery.innerHTML=`<h1 class="sr-only">ORTEL ${categories[k]}</h1><div class="products">${filtered(k).map(card).join('')}${k!=='collection'?'':`<a href="#philosophy" class="card story"><img src="${img('detail')}" alt="" width="1019" height="856"><span>Our philosophy</span>${arrow}</a>`}</div>`;
}
function philosophy(){
 gallery.innerHTML=`<article class="philosophy"><div class="macro"><img src="${img('approach')}" alt="Detail of the printed ribs and openings on Loom"></div>
 <div class="manifesto"><div class="kicker">Our philosophy</div><h1>Room to move.</h1>
 <p>We design 3D-printed footwear around the shape of a bare foot. That starts with a little more space at the toes.</p>
 <section><h2>Fit</h2><p>A straighter inner edge follows the big toe. The heel and the ball of the foot sit at the same height. That’s zero drop, whether the sole is 5 or 16 mm thick.</p></section>
 <section><h2>Comfort</h2><p>A shoe needs to bend in some places and hold its shape in others. We vary the thickness of the ribs and the space between them. Our first material choice is flexible TPU, a rubber-like plastic.</p></section>
 <section><h2>Sustainability</h2><p>We design the upper and sole as a single piece without glue. We can test a loop or a patch of tread before printing a pair. Loom Light uses 19.9% less material in the model than Loom. Durability is the next question.</p></section>
 <p class="fine">These are digital prototypes. Fit, comfort and wear life still need physical testing.</p>
 <a class="text-link" href="#collection">View collection ${arrow}</a></div></article>`;
}
let release=null, renderer=null, origin='collection',epoch=0;
const selected=new Map();
const memory=new Map();
async function model(id){
 if(memory.has(id))return memory.get(id);
 let task=(async()=>{
    let b;
    if(window.meshes){
       const raw=window.meshes[id];
       if(Uint8Array.fromBase64)b=Uint8Array.fromBase64(raw);
       else {let data=atob(raw);b=new Uint8Array(data.length);for(let j=0;j<b.length;j++)b[j]=data.charCodeAt(j)}
    }else{
       const response=await fetch('models/'+id+'.ort');
       if(!response.ok)throw Error('3D model is unavailable');
       b=await response.arrayBuffer();
    }
    return await decodeShoe(b);
 })();
 memory.set(id,task);
 if(memory.size>2)memory.delete(memory.keys().next().value);
 try{return await task}catch(err){memory.delete(id);throw err}
}
function showFull(on){
  if(!$('stage'))return;
  $('stage').classList.toggle('expanded',on);
  document.body.classList.toggle('wide',on);
  $('expand').setAttribute('aria-label',on?'Close expanded view':'Expand 3D view');
  $('expand').innerHTML=on?closeFull:full;
  $('expand').focus({preventScroll:true});
  for(let q of document.querySelectorAll('header,footer,.notes,.pager'))q.inert=on;
  renderer?.resize();
}
function toggleView(v){
 for(const a of document.querySelectorAll('.camera button'))a.setAttribute('aria-pressed',String(+a.dataset.view===v))
}
async function product(d,token){
 const all=filtered(origin),i=all.indexOf(d),prev=all[(i-1+all.length)%all.length],next=all[(i+1)%all.length];
 const variants=Array.from(new Set([d.color,'bone','ink','clay','olive'])).slice(0,4);
 const detail=(title,inside)=>`<details><summary>${title}${plus}</summary><div>${inside}</div></details>`;
 gallery.innerHTML=`<div class="piece">
  <div class="stage" id="stage">
   <img class="poster" id="poster" alt="${d.name} in ${colors[d.color][0]}" src="${img(d.id)}">
   <canvas tabindex="0" aria-label="Interactive 3D model of ${d.name}. Drag or use arrow keys to rotate. Pinch or use plus and minus to zoom. Press zero to reset." id="shoe"></canvas>
   <div class="viewtools"><button aria-label="Reset view" title="Reset view" id="reset">${rotate}</button><button aria-label="Expand 3D view" id="expand">${full}</button></div>
   <div class="hint" id="hint">${move}<span>Drag to rotate</span></div>
   <div class="camera">${['Studio','Side','Top','Sole'].map((n,j)=>`<button aria-pressed="${j===0}" data-view="${j}">${n}</button>`).join('')}</div>
  </div>
  <article class="notes">
  <p class="kicker">${d.line} <span>/</span> ${categories[d.type]}</p>
  <h1>${d.name}</h1>
  <p class="intro">${d.intro}</p>
  <div id="palette"><div role="group" aria-label="Preview color" class="swatches">${variants.map((v,j)=>`<button data-color="${v}" aria-label="${colors[v][0]}" aria-pressed="${!j}" style="--chip:rgb(${colors[v][1]})"></button>`).join('')}</div><span id="shade" aria-live="polite">${colors[d.color][0]}</span></div>
  <dl class="figures"><div><dt>Prototype</dt><dd>US M 13 Wide</dd></div><div><dt>Sole</dt><dd>${d.depth||5} mm</dd></div><div><dt>Drop</dt><dd>0 mm</dd></div></dl>
  ${detail('Fit',`<p>${d.fit}</p><p>Inside width is ${d.width.toFixed(1)} mm across the forefoot, measured 225 mm from the heel and 6 mm above the footbed. Size is a design target. Fit and comfort still need a wear test.</p>`)}
  ${detail('Construction',`<p>${d.process}</p><p>Designed for powder-bed 3D printing in flexible TPU. Colors are digital previews.</p>`)}
  </article></div>
  <nav class="pager" aria-label="Other designs">
  <a href="#${prev.id}" aria-label="Previous design, ${prev.name}">${arrow}${prev.name}</a><span>${String(i+1).padStart(2,'0')} &nbsp; / &nbsp; ${String(all.length).padStart(2,'0')}</span>
  <a href="#${next.id}" aria-label="Next design, ${next.name}">${next.name}${arrow}</a></nav>`;
 const stage=$('stage'),canvas=$('shoe'),poster=$('poster'),hint=$('hint');
 let current=selected.get(d.id)||d.color;
 const color=v=>{
  selected.set(d.id,v);current=v;
  $('shade').textContent=colors[v][0];
  for(const n of document.querySelectorAll('.swatches button'))n.setAttribute('aria-pressed',String(n.dataset.color===v));
  renderer?.shade(colors[v][1]);
 };
 color(current);
 for(const a of document.querySelectorAll('.swatches button'))a.onclick=()=>color(a.dataset.color);
 const hintOff=()=>hint.classList.add('dim');
 const choose=(n)=>{if(!renderer)return;hintOff();toggleView(n);renderer.view(n)};
 $('expand').onclick=()=>showFull(!stage.classList.contains('expanded'));
 $('reset').onclick=()=>choose(0);
 for(const n of document.querySelectorAll('.camera button'))n.onclick=()=>choose(+n.dataset.view);
 stage.classList.add('waiting');
 function still(){
    if(token!==epoch)return;
    stage.classList.remove('waiting','ready');
    stage.classList.add('fallback');poster.src=img(d.id);
    hint.hidden=true;$('reset').hidden=true;$('palette').hidden=true;
    document.querySelector('.camera').innerHTML='<button data-view="0">Studio</button><button data-view="2">Top</button>';
    toggleView(0);
    for(const n of document.querySelectorAll('.camera button'))n.onclick=()=>{toggleView(+n.dataset.view);poster.src=img(d.id+(n.dataset.view==='2'?'-top':''))};
 }
 try{
  let data=await model(d.id);
  if(token!==epoch)return;
  renderer=initView(canvas,data,d.pose,colors[current][1],()=>{hintOff();toggleView(-1)},still);
  release=()=>{renderer?.dispose();renderer=null};
  stage.classList.remove('waiting');stage.classList.add('ready');
 }catch(e){if(token===epoch){console.warn('Showing alternate views.',e.message);still()}}
}
let routeId='',scrolls=new Map();
history.scrollRestoration='manual';
function previousCollection(){
 if(history.state?.itemFrom===origin && history.length>1)history.back();
 else location.hash=origin;
}
$('back').addEventListener('click',e=>{if(byId(routeId)&&!e.ctrlKey&&!e.metaKey){e.preventDefault();previousCollection()}});
function render(){
 let target=location.hash.slice(1);
 if(!byId(target)&&!Object.hasOwn(categories,target)&&target!=='philosophy')target='collection';
 const item=byId(target),cat=Object.hasOwn(categories,target),fromCategory=Object.hasOwn(categories,routeId);
 if(target===routeId)return;
 if(fromCategory)scrolls.set(routeId,scrollY);
 if(document.body.classList.contains('wide'))showFull(false);
 if(release)release();release=null;
 setMenu(false);
 if(cat)origin=target;
 else if(item){
   if(fromCategory&&filtered(origin).includes(item))history.replaceState({itemFrom:origin},'');
   else if(!filtered(origin).includes(item))origin='collection';
 }else origin='collection';
 const prev=routeId;routeId=target;epoch++;
 filter.hidden=!cat;$('back').hidden=cat;$('back').href='#'+origin;
 document.querySelector('.about-link').hidden=target==='philosophy';
 document.body.dataset.page=cat?'collection':item?'product':'about';
 document.title=item?item.name+' — ORTEL':target==='philosophy'?'Philosophy — ORTEL':'ORTEL — Barefoot Footwear';
 if(cat)collection(target);else if(item)product(item,epoch);else philosophy();
 gallery.focus({preventScroll:true});
 window.scrollTo(0,cat&&byId(prev)?scrolls.get(target)||0:0);
}
function goBack(){
 if(!options.hidden){setMenu(false);filter.focus();return}
 if(document.body.classList.contains('wide'))showFull(false);
 else if(byId(routeId))previousCollection();
 else if(routeId!=='collection')location.hash='collection';
}
document.addEventListener('keydown',e=>{if(e.key==='Escape')goBack()});
window.addEventListener('hashchange',render);
$('up').onclick=()=>window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
document.querySelector('.brand').onclick=()=>{if(routeId==='collection')window.scrollTo({top:0,behavior:'instant'})};
render();

