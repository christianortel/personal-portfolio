import {items,key,mark,lettering} from "./line.js";
import {connect} from "./viewer.js";
import {introduction} from "./intro.js";
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)], icon=(name,d=19)=>'<svg width="'+d+'" height="'+d+'" viewBox="0 0 24 24" aria-hidden="true" stroke-width="1.7" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none"><use href="#i-'+name+'"/></svg>';
let chosen='All',idx=0,bag={},saved=[],pair=[0,2],intro,paused=false,toastTimer,qty=1,current;
const panel=$('#panel'),inside=$('#inside'),money=v=>'$'+v.toFixed(2),escapeText=s=>String(s).replace(/[<>"&']/g,'');
try{const data=JSON.parse(localStorage.getItem(key)||'{}');bag=data.bag||{};saved=data.saved||[];paused=data.paused||false}catch{}
function store(){try{localStorage.setItem(key,JSON.stringify({saved,bag,paused}))}catch{}
 $('#bagtotal').textContent=Object.values(bag).reduce((a,b)=>a+b,0);
 $('.saved').classList.toggle('marked',!!saved.length);
 $$('[data-save]').forEach(b=>{const on=saved.includes(+b.dataset.save);b.setAttribute('aria-pressed',on);b.setAttribute('aria-label',(on?'Remove saved ':'Save ')+items[b.dataset.save].name)})}
function toast(s){let t=$('#toast');t.textContent=s;t.classList.add('active');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('active'),1800)}
function open(title,html,style=''){
 $('#panelTitle').textContent=title;panel.className=style;inside.innerHTML=html;
 if(!panel.open)panel.showModal();inside.scrollTop=0;panel.scrollTop=0;connect()
}
function savedButton(p){return '<button class="ico fav" data-save="'+p.index+'" aria-label="Save '+p.name+'" aria-pressed="'+saved.includes(p.index)+'">'+icon('heart',19)+'</button>'}
function view(p,detail=false){
return `<div class="studioView ${p.shape}"><img class="render" alt="" src="media/product${p.index}.webp"><canvas tabindex="0" data-model="${p.index}" ${detail?'':'data-inspect="true"'} aria-label="${p.name} ${p.format}. Use arrow keys to rotate and Home to reset."></canvas><div class="turns"><button class="ico" data-action="flip" aria-label="Flip product" title="Flip product">${icon('flip')}</button>
${detail?'<button class="ico" data-action="front" aria-label="Reset view" title="Reset view">'+icon("rotate")+'</button><button class="ico" data-action="zoom" aria-label="Zoom" title="Zoom">'+icon('zoom')+'</button><button class="ico" data-action="spin" data-spin aria-label="Rotate" aria-pressed="false" title="Rotate">'+icon('play')+'</button>':''}</div>
${detail?'':savedButton(p)}<span class="drag">${icon('rotate',14)}Drag to rotate</span></div>`}
function featured(){
 const p=items[idx];$('#highlight').innerHTML=`<div class="featuredTop"><span>Featured peptides</span><span aria-live="polite">0${idx+1} / 0${items.length}</span></div><div class="productLink">${view(p)}
 <button data-item="${idx}" class="productCopy"><h2>${p.name} · ${p.format}</h2><div class="productMeta"><span class="productCta">View specifications</span><strong>${money(p.price)}</strong></div></button></div>`;
 let dots=$('.productDots');if(!dots.children.length)dots.innerHTML=items.map(p=>'<button aria-label="Show '+p.name+' '+p.format+'" data-pick="'+p.index+'"><span></span></button>').join('');
 $$('[data-pick]').forEach(b=>b.setAttribute("aria-current",+b.dataset.pick===idx));connect()
}
function catalog(filter=chosen){
 chosen=filter;
 $$('.tray button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.filter===chosen));
 const list=items.filter(p=>chosen==='All'||chosen==='Single peptides'&&p.parts.length===1||chosen==='Blends'&&p.parts.length>1||chosen==='Gels & creams'&&['Gel','Cream'].includes(p.format)||chosen===p.format+'s');
 const sort=$('#sort').value;
 if(sort!=='feature')list.sort((a,b)=>sort==='az'?a.name.localeCompare(b.name):sort==='price'?a.price-b.price:b.price-a.price);
 $('#results').textContent=list.length+(list.length===1?' product':' products');
 $('.grid').innerHTML=list.map(p=>`<article class="tile"><div class="tileModel">${view(p)}</div><div class="copy">
 <button class="itemName" data-item="${p.index}"><span class="small">${p.format} <i>·</i> ${p.size}</span><b>${p.name}</b></button>
 <div class="meta"><strong>${money(p.price)}</strong><span>${p.kind}</span></div>
 <button class="secondaryLink" data-item="${p.index}">View product</button>
 </div></article>`).join('');connect()
}
function showItem(id){
 let p=current=items[id];qty=1;
 open('Product details',`<div class="productDetails">${view(p,true)}
 <div class="summary"><p class="eyebrow">${p.kind}</p><h2>${p.name}</h2>
 <div class="pprice">${p.format} <i>·</i> ${p.size}<strong>${money(p.price)}</strong></div>
 <p>${p.copy}</p>
 <dl>${[['Peptides',p.parts.join(' · ')],['Packaging',p.pack],['Catalog ID',p.sku]].map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')}</dl>
 <div class="buy"><div class="qty"><button data-qty="-1" aria-label="Decrease quantity">${icon("minus",16)}</button><b id="quantity">1</b><button data-qty="1" aria-label="Increase quantity">${icon("plus",16)}</button></div>
 <button class="primaryLink" data-add="${id}">Add to cart</button>${savedButton(p)}</div>
 <button class="compare" data-pair="${id}">${icon("compare",16)}Compare with another product</button>
 <p class="tiny">For laboratory research only. Not for human or veterinary use. Preview pricing. Ordering is closed.</p></div></div>`,'wide')
}
window.showItem=showItem;
function mini(p){return '<img class="thumb" alt="" src="media/product'+p.index+'.webp">'}
function row(p){return `<button class="lineItem" data-item="${p.index}">${mini(p)}<span><b>${p.name}</b><small>${p.format} · ${p.size}</small></span><strong>${money(p.price)}</strong></button>`}
function empty(title,copy){return '<div class="empty">'+icon('bag',36)+'<h3>'+title+'</h3><p>'+copy+'</p><a class="primaryLink" data-filter="All" href="#catalog">Explore the catalog</a></div>'}
function cart(review=false){
 let products=items.filter(p=>bag[p.index]),total=products.reduce((t,p)=>t+bag[p.index]*p.price,0);
 open(review?'Order preview':'Shopping cart',!products.length?empty('Your cart is empty.','Browse individual peptides and blends.'):
 `<div class="cartRows">${products.map(p=>`<div class="cartRow"><button data-item="${p.index}">${mini(p)}</button>
 <div><button class="cartTitle" data-item="${p.index}">${p.name}</button><small>${p.format} · ${p.size}</small>
 ${review?'<small>Qty '+bag[p.index]+'</small>':`<div class="qty"><button data-minus="${p.index}" aria-label="Decrease quantity">${icon('minus',15)}</button><b>${bag[p.index]}</b><button data-plus="${p.index}" aria-label="Increase quantity">${icon('plus',15)}</button></div>`}</div>
 <div><b>${money(p.price*bag[p.index])}</b>${review?'':'<button class="remove" data-remove="'+p.index+'">Remove</button>'}</div></div>`).join("")}</div>
 <div class="summaryBar"><b>Subtotal</b><strong>${money(total)}</strong></div>
 <p class="tiny">${review?'This preview is saved on your device. Ordering is closed. No order has been placed or payment collected.':'Preview prices in USD. For laboratory research only.'}</p>
 <button class="primaryLink full" data-cmd="${review?'download':'review'}">${review?'Save itemized list':'Review cart'}</button>
 <button class="secondaryLink full" data-cmd="${review?'cart':'close'}">${review?'Edit cart':'Continue browsing'}</button>`,'drawer')
}
function download(){
 const data=['Pawprint Peptides','Private catalog preview','For laboratory research only. Not for human or veterinary use.','',...items.filter(p=>bag[p.index]).map(p=>p.sku+'   '+p.name+'   '+p.format+'   '+p.size+'   x'+bag[p.index]+'   '+money(p.price*bag[p.index])),'','Illustrative subtotal '+money(items.reduce((s,p)=>s+(bag[p.index]||0)*p.price,0))+' USD','Not an order or invoice.'].join('\r\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'text/plain'}));a.download='Pawprint-selection.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)
}
function compare(){
 let ps=pair.map(i=>items[i]);
 open('Compare products',`<div class="compareGrid">${ps.map((p,j)=>`<div>
 <label class="chooser"><select aria-label="Product ${j+1}" data-select="${j}">${items.map(q=>'<option value="'+q.index+'" '+(p===q?'selected':'')+(q.index===pair[1-j]?' disabled':'')+'>'+q.name+' · '+q.format+'</option>').join('')}</select>${icon('down',15)}</label>
 <button data-item="${p.index}">${mini(p)}</button>
 ${[['Peptides',p.parts.join(' + ')],['Format',p.format],['Package',p.pack],['Size',p.size],['Price',money(p.price)]].map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('')}
 <button class="primaryLink full" data-item="${p.index}">View product</button></div>`).join('')}</div>`,'comparePanel')
}
function lookup(){
 open("Search products",'<label class="searchBox">'+icon('search')+'<input type="search" placeholder="Search by peptide or format" aria-label="Search by peptide or format"></label><div id="matches"></div>','drawer');
 const field=$('.searchBox input');field.oninput=()=>{
 const clean=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
 const q=clean(field.value);
 $('#matches').innerHTML=items.filter(p=>clean([p.name,p.format,p.id,p.kind,p.pack,p.sku].join(' ')).includes(q)).map(row).join('')||'<p class="no">No matches. Try GHK-Cu or powder.</p>'
 };field.focus();field.oninput()
}
function theme(){
 const dark=document.documentElement.dataset.theme==='dark';
 let b=$('[data-cmd=theme]');b.innerHTML=icon(dark?'sun':'moon',21);b.setAttribute('aria-label','Switch to '+(dark?'light':'dark')+' mode')
}
function motion(){
 document.body.classList.toggle('paused',paused);let b=$('[data-cmd=pause]');b.innerHTML=icon(paused?'play':'pause',16);b.setAttribute('aria-label',paused?'Resume motion':'Pause motion')
}
function menu(on){$('#links').classList.toggle("open",on);$('.hamburger').ariaExpanded=String(on);$('.hamburger').innerHTML=icon(on?'close':'menu',22)}
const cmds={
 theme:()=>{const e=document.documentElement;e.dataset.theme=e.dataset.theme==='dark'?'light':'dark';theme();try{localStorage.setItem("pawprint-theme",e.dataset.theme)}catch{}},
 cart:()=>cart(),review:()=>cart(true),download,close:()=>panel.close(),compare,search:lookup,
 saved:()=>open('Saved products',saved.length?saved.map(i=>row(items[i])).join(''):empty('Your saved list is empty.','Select the heart on a product to save it here.'),'drawer'),
 replay:()=>{if(matchMedia('(prefers-reduced-motion:reduce)').matches||navigator.connection?.saveData){toast("Intro disabled by device motion or data settings.");return}
 if(paused){paused=false;motion();store();intro?.start()}
 window.scrollTo({top:0,behavior:'instant'})},
 pause:()=>{paused=!paused;motion();store();if(paused)intro?.stop();else{const y=$('#store-home').getBoundingClientRect().top;intro?.start();window.scrollBy(0,$('#store-home').getBoundingClientRect().top-y)}},
 menu:()=>menu(!$('#links').classList.contains('open'))
};
document.addEventListener('click',e=>{
 let b=e.target.closest('button,a');
 if(!e.target.closest('.hamburger'))menu(false);
 if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close()}
 if(!b)return;const d=b.dataset;
 if(b.tagName==='A'&&panel.open)panel.close();
 if(d.cmd)cmds[d.cmd]();
 if('pick' in d||'shift' in d){idx='pick'in d?+d.pick:(idx+items.length+Number(d.shift))%items.length;featured()}
 if(d.filter)catalog(d.filter);
 if('item' in d)showItem(+d.item);
 if('pair' in d){const i=+d.pair;pair=[i,pair.find(v=>v!==i)];compare()}
 if('save' in d){
 const i=+d.save;if(saved.includes(i))saved=saved.filter(v=>v!==i);else saved.push(i);store();
 if(!panel.open)toast(saved.includes(i)?"Product saved":"Removed from saved")
 }
 if(d.qty){qty=Math.min(99,Math.max(1,qty+Number(d.qty)));$('#quantity').textContent=qty}
 if('add' in d||'minus' in d||'plus' in d||'remove' in d){
 let i=+(d.add??d.minus??d.plus??d.remove);
 bag[i]=Math.min(99,(bag[i]||0)+('add' in d?qty:'plus' in d?1:-1));
 if(bag[i]<=0||'remove' in d)delete bag[i];store();cart()
 }
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false);if(e.key==='/'&&!panel.open&&!e.target.closest('input,select')){e.preventDefault();lookup()}});
panel.addEventListener('change',e=>{let j=e.target.dataset.select;if(j!=null){pair[+j]=+e.target.value;compare();$('[data-select="'+j+'"]').focus()}});
$('#sort').onchange=()=>catalog();
$('#findlot').onsubmit=e=>{e.preventDefault();$('#lotresult').textContent='No matching certificate for “'+$('#lot').value.trim()+'”. Check the number on your label.'};
theme();motion();store();panel.addEventListener('close',()=>{inside.replaceChildren();connect()});
await Promise.all([mark.decode(),lettering.decode(),document.fonts.load('700 30px Geist')]).catch(()=>{});
intro=introduction(items[0]);featured();catalog();document.body.dataset.ready='true';
