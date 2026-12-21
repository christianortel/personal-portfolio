'use strict';
const $ = (sel, base=document) => base.querySelector(sel);
const $$ = (sel, base=document) => [...base.querySelectorAll(sel)];
const icon = n => '<svg class="ic" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+symbols[n]+'</svg>';
for(const node of $$('[data-icon]')) node.innerHTML = icon(node.dataset.icon);
const panel = $('#panel');
const meal = id => food.find(f=>f.id===id);
const price = n => '$'+n;
const total = a => a.reduce((sum,x)=>sum+meal(x.id).price*x.qty,0);
const sumQty = a => a.reduce((sum,x)=>sum+x.qty,0);
const spots = {tampa:'Westshore, Tampa', airport:'Airport preview'};
const locationCopy = {tampa:'Proposed Westshore lunch counter', airport:'Sample concourse · After security'};
const bagKey='griddlewild.bag.v1';
const states=['Received','Cooking','Ready','Picked up'];
const statusName = n => n===-1?'Cancelled':states[n];
const img = id => 'images/'+id+'.webp';
let spot='tampa', bag=[], edit=-1, current, showing='', trigger, snackId, kitchenFilter='active', dayId='', slotId='', boarding='', utensils=false, displayedTicket, flowOrigin, demoPage=0;
try{
 const saved=JSON.parse(localStorage.getItem(bagKey)||'{}');
 if(Object.hasOwn(spots,saved.location))spot=saved.location;
 if(Array.isArray(saved.bag)&&saved.bag.length<=32)bag=saved.bag.filter(x=>x&&meal(x.id)&&Number.isInteger(x.qty)&&x.qty>0&&x.qty<=8&&Array.isArray(x.removed)&&x.removed.every(s=>meal(x.id).opts.includes(s))).map(x=>({id:x.id,qty:x.qty,removed:[...new Set(x.removed)]}));
}catch{}
function updateHeader(){
 $('.locName').textContent=spots[spot];
 $('.bagCount').textContent=sumQty(bag);
 $('.bag').setAttribute('aria-label','Open bag, '+sumQty(bag)+' items');
 const summary=$('#planSummary');
 const planned=spot==='airport'&&slotId?Pickup.days(spot).find(d=>d.slots.find(s=>s.id===slotId&&s.left)):null;
 summary.hidden=!planned;
 if(planned)summary.innerHTML=icon('Plane')+'<span>Airport preview · '+planned.label+' · '+planned.slots.find(s=>s.id===slotId).label+' ET</span><span class="link">Edit</span>';
 const active=Pickup.orders().filter(t=>t.status>=0&&t.status<3);
 const button=$('#activeTicket');
 button.hidden=!active.length;
 if(active.length)button.innerHTML=icon('ReceiptText')+(active.length===1?'#'+active[0].id+' · '+statusName(active[0].status):active.length+' active orders');
}
function save(){
 try{localStorage.setItem(bagKey,JSON.stringify({bag,location:spot}));}catch{}
 updateHeader();
}
function toast(message){
 const node=$('#toast');clearTimeout(snackId);
 (panel.open?panel:document.body).append(node);
 node.textContent=message;node.classList.add('visible');
 snackId=setTimeout(()=>node.classList.remove('visible'),3200);
}
function detach(){
 const n=$('#toast');if(n){document.body.append(n);n.classList.remove('visible')}
}
function closePanel(){
 if(showing==='plan'&&planDraft){({spot,slotId,boarding,dayId}=planDraft);planDraft=null}
 detach();showing='';if(panel.open)panel.close();if(trigger?.isConnected)trigger.focus({preventScroll:true});
}
function show(which,title,content,{type='',back='',foot=''}={}){
 if(!panel.open)trigger=document.activeElement;
 detach();showing=which;panel.className=type;
 panel.innerHTML='<div class="shell"><div class="panelHead">'+(back?'<button class="iconBtn" aria-label="Back" data-action="'+back+'">'+icon('ChevronLeft')+'</button>':'')+'<h2 tabindex="-1" id="panelTitle">'+title+'</h2><button class="iconBtn close" data-action="close" aria-label="Close">'+icon('X')+'</button></div><div class="panelBody">'+content+'</div>'+(foot?'<div class="panelFoot">'+foot+'</div>':'')+'</div>';
 if(!panel.open)panel.showModal();
 $('#panelTitle').focus({preventScroll:true});
 $('.panelBody').scrollTop=0;
}
panel.addEventListener('cancel',e=>{e.preventDefault();closePanel()});
panel.addEventListener('click',e=>{if(e.target===panel)closePanel()});
function renderMenu(filter='all'){
 const list=$('#dishes'); list.classList.toggle('mains',filter==='mains');
 $$('[data-action=filter]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===filter));
 const entries=['double','chicken','skillet','potatoes'].map(meal).filter(f=>filter==='all'||(filter==='sides')===(f.kind==='Side'));
 list.innerHTML=entries.map(f=>`<article class="dish">
 <div class="dishTools"><button class="dishImage" data-action="item" data-id="${f.id}" aria-label="Customize ${f.name}"><img alt="${f.name}" src="${img(f.id)}"></button>
 <button class="add" data-action="item" data-id="${f.id}" aria-label="Add ${f.name}">${icon('Plus')}</button></div>
 <div class="row dishTitle"><h3><button data-action="item" data-id="${f.id}">${f.name}</button></h3><span>${price(f.price)}</span></div>
 <p>${f.copy}</p></article>`).join('');
}
const optionName=(id,key)=>({sauce:'House sauce',onions:id==='chicken'?'Pickled red onion':'Griddled onions',pickles:'Dill pickles',parsley:'Parsley',cilantro:'Cilantro',cucumber:'Cucumber'})[key];
const changes=x=>x.removed.length?x.removed.map(k=>'No '+optionName(x.id,k).toLowerCase()).join(' · '):'';
const qtyControl=(x,idx='')=>`<div class="counter"><button aria-label="Decrease ${meal(x.id).name} quantity" data-action="minus" data-id="${idx}" ${x.qty<=1?'disabled':''}>${icon('Minus')}</button><output aria-live="polite">${x.qty}</output><button aria-label="Increase ${meal(x.id).name} quantity" data-action="plus" data-id="${idx}" ${x.qty>=8?'disabled':''}>${icon('Plus')}</button></div>`;
function itemFooter(){
 const f=meal(current.id);
 $('.panelFoot').innerHTML=qtyControl(current)+'<button data-action="add" class="btn">'+(edit<0?'Add to bag':'Save changes')+' · '+price(f.price*current.qty)+'</button>';
}
const warning='These are test recipes. Supplier labels and shared equipment still need review. Removing toppings can’t rule out cross-contact.';
function item(id,index=-1){
 const f=meal(id);edit=index;
 current=index<0?{id,qty:1,removed:[]}:structuredClone(bag[index]);
 const rows=f.opts.map(k=>`<label class="topping"><input type="checkbox" value="${k}" ${current.removed.includes(k)?'':'checked'}>${optionName(id,k)}</label>`).join('');
 show('item',f.name,`<div class="product">
 <img class="dishPhoto" src="${img(id)}" alt="${f.name}" width="762" height="506">
 <div class="itemInfo stack">
 <div><div class="row between"><span class="kicker">${f.kind}</span><strong class="price">${price(f.price)}</strong></div><p>${f.copy}</p></div>
 <div><h3>Make it yours</h3><p class="help">Uncheck any toppings to leave them off.</p><div class="toppings">${rows}</div></div>
 <div class="folds"><details><summary>All ingredients</summary><p>${f.ingredients}</p></details><details><summary>Allergen information</summary><p>Original recipe · ${f.allergy}.</p><p>${warning}</p></details></div>
 <p class="help">Prelaunch menu · No real orders</p></div></div>`,{type:'wide productPanel',back:edit>=0?'bag':'',foot:' '});
 itemFooter();
}
function putInBag(){
 const fresh=bag.slice();
 if(edit>=0)fresh.splice(edit,1);
 const match=fresh.find(x=>x.id===current.id&&x.qty+current.qty<=8&&x.removed.join('|')===current.removed.join('|'));
 if(match)match.qty+=current.qty;
 else if(fresh.length>=32)return toast('This bag has reached its limit. Review your bag first.');
 else fresh.splice(edit<0?fresh.length:edit,0,current);
 bag=fresh;save();showBag();
}
function lineItems(items,editable=false){
 return items.map((x,i)=>`<div class="lineItem"><img alt="" src="${img(x.id)}"><div class="lineInfo"><div class="row between"><strong>${editable?'':x.qty+' × '}${meal(x.id).name}</strong><strong>${price(x.qty*meal(x.id).price)}</strong></div>
 ${changes(x)?'<p class="help">'+changes(x)+'</p>':''}
 ${editable?`<div class="row between wrapTools">${qtyControl(x,i)}<div class="row"><button class="link" data-action="edit" data-id="${i}">Edit</button><button class="iconBtn" aria-label="Remove ${meal(x.id).name}" data-action="remove" data-id="${i}">${icon('Trash2')}</button></div></div>`:''}</div></div>`).join('');
}
function empty(text,copy,btn='Explore menu',action='menu'){
 return `<div class="empty">${icon('ShoppingBag')}<h3>${text}</h3><p>${copy}</p><button class="btn" data-action="${action}">${btn}</button></div>`;
}
const disclaimer='<p class="help demoNote">'+icon('Info')+' Demo only. No charge or real pickup.</p>';
function showBag(keep=false){
 const y=keep?$('.panelBody')?.scrollTop||0:0;
 const side=!bag.some(x=>x.id==='potatoes');
 const when=slotId&&Pickup.days(spot).find(d=>d.slots.find(s=>s.id===slotId&&s.left));
 const planned=when?when.label+' · '+when.slots.find(s=>s.id===slotId).label+' ET':'';
 const content=bag.length?`<div class="stack">
 <button class="row pickupLink" data-action="bagLocation">${icon('MapPin')}<span>${spots[spot]}</span><span class="link">Change</span></button>
 ${planned?'<button class="planned" data-action="checkout">'+icon('CalendarClock')+' '+planned+'</button>':''}
 <div>${lineItems(bag,true)}</div>
 ${side?`<button class="pair row" data-action="item" data-id="potatoes"><img src="${img('potatoes')}" alt=""><span><small>On the side</small>Tallow Potatoes · $5</span>${icon('Plus')}</button>`:''}
 <button data-action="menu" class="link">Add more food</button>${disclaimer}</div>`:empty('Your bag is empty','Start with a burger or a bowl.');
 show('bag','Your bag',content+'<button class="orderHistory link" data-action="history">My orders</button>',{type:'drawer',foot:bag.length?'<button class="btn full" data-action="checkout">Choose pickup · '+price(total(bag))+'</button>':''});
 if(y)$('.panelBody').scrollTop=y;
}
function locations(origin=''){
 flowOrigin=origin;
 show('location','Pickup options',`<div class="stack"><p>Choose a location to explore. Both are previews.</p>
 ${Object.keys(spots).map(id=>`<button class="place ${spot===id?'selected':''}" data-action="setSpot" data-id="${id}">${icon(id==='airport'?'Plane':'MapPin')}<span><strong>${spots[id]}</strong><span class="help">${id==='airport'?'Sample concourse after security · Daily, 6 AM–9 PM ET. Filter windows by boarding time.':'Proposed pilot · Weekdays, 11:30 AM–12:30 PM ET. The host restaurant is still to be confirmed.'}</span></span>${spot===id?icon('Check'):''}</button>`).join('')}
 ${disclaimer}</div>`,{back:flowOrigin});
}
function setSpot(id){
 spot=id;dayId='';slotId='';boarding='';save();
 if(flowOrigin==='checkout')checkout();else if(flowOrigin==='bag')showBag();else{closePanel();go('menu');toast(spots[id]+' selected')}
}
function timeLabel(str){
 const [h,m]=str.split(':').map(Number);
 return (h%12||12)+':'+String(m).padStart(2,'0')+' '+(h<12?'AM':'PM');
}
let planDraft;
function checkout(planning=false){
 if(!planning&&!bag.length)return showBag();
 if(planning){
  planDraft={spot,slotId,boarding,dayId};
  if(spot!=='airport'){spot='airport';slotId='';boarding='';dayId=''} 
 }
 const airport=spot==='airport';
 const days=Pickup.days(spot);if(!days.find(d=>d.id===dayId))dayId=days[0].id;
 show(planning?'plan':'checkout',planning?'Plan airport pickup':'Choose pickup',`<div class="stack">
 ${planning?'<p>Test a pickup time at a sample airport counter. No slot is reserved in this preview.</p>':'<button class="row pickupLink" data-action="checkoutLocation">'+icon(airport?'Plane':'MapPin')+'<span>'+spots[spot]+'</span><span class="link">Change</span></button>'}
 <label class="field">Pickup date (Eastern time)<select id="day">${days.map(day=>`<option value="${day.id}" ${dayId===day.id?'selected':''}>${day.label}</option>`).join('')}</select></label>
 ${airport?`<div><label class="field">Boarding time, ET (optional)<input id="boarding" type="time" value="${boarding}"></label><p class="help">We’ll show windows ending at least 20 minutes before boarding on this date. Allow extra time for your walk to the gate.</p></div>`:''}
 <div><h3>Pickup window</h3><div id="slots"></div></div>
 ${planning?'':'<label class="topping"><input id="utensils" type="checkbox" '+(utensils?'checked':'')+'>Include utensils</label>'}
 ${disclaimer}</div>`,{type:'drawer',back:planning?'':'bag',foot:planning?'<button class="btn full" id="review" data-action="savePlan" disabled>Use this time &amp; see menu</button>':'<button class="btn full" id="review" data-action="review" disabled>Review order · '+price(total(bag))+'</button>'});
 slots();
}
function slots(){
 const day=Pickup.days(spot).find(d=>d.id===dayId);
 if(!day){slotId='';if(showing==='plan'){closePanel();return checkout(true)}return checkout()}
 const [h,m]=boarding.split(':').map(Number);
 const valid=day.slots.filter(s=>!boarding||s.endMinutes<=h*60+m-20);
 if(!valid.find(s=>s.id===slotId&&s.left))slotId='';
 $('#slots').innerHTML=valid.length?`<div class="slotGrid">${valid.map(s=>`<button class="slot" data-action="slot" data-id="${s.id}" aria-pressed="${s.id===slotId}" ${s.left?'':'disabled'}>${s.label.replace(' - ',' – ')}${s.left?'':' · Full'}</button>`).join('')}</div>`:'<p class="detailBox">No windows fit before boarding. Check the date or choose another boarding time.</p>';
 $('#review').disabled=!slotId;
 if(slotId){const chosen=$('.slot[aria-pressed=true]');const scroller=$('.slotGrid');if(chosen&&scroller)scroller.scrollTop=Math.max(0,chosen.offsetTop-scroller.offsetTop-45)}
}
function review(){
 const day=Pickup.days(spot).find(d=>d.id===dayId);const slot=day?.slots.find(s=>s.id===slotId&&s.left);
 if(!slot){checkout();return toast('That window is unavailable. Choose another time.')}
 show('review','Review order',`<div class="stack">
 <div class="detailBox"><strong>${spots[spot]}</strong><p>${day.label} · ${slot.label} ET</p><p class="help">${locationCopy[spot]}${boarding?'<br>Boards at '+timeLabel(boarding)+' ET':''}</p></div>
 <div>${lineItems(bag)}</div><div class="row between"><span>${utensils?'Utensils included':'No utensils'}</span><button class="link" data-action="bag">Edit bag</button></div>
 <div class="row between"><strong>Menu subtotal</strong><strong>${price(total(bag))}</strong></div><p class="help">Proposed prices before tax. This creates a sample ticket in this browser only. No payment will be taken and no meal will be prepared.</p></div>`,{type:'drawer',back:'checkout',foot:'<button class="btn full" data-action="place">Place demo order</button>'});
}
function place(){
 let order;
 try{order=Pickup.place({location:spot,slotId,items:bag,boarding,utensils})}catch(err){checkout();toast(err.message);return}
 bag=[];dayId='';slotId='';boarding='';utensils=false;save();ticket(order.id);
}


function ticket(id){
 const t=Pickup.orders().find(x=>x.id===id);
 if(!t)return historyPanel();
 displayedTicket=id;
 show('ticket','Demo ticket',`<div class="stack">
 <div class="ticketCode"><div class="kicker">${statusName(t.status)}</div><div class="serif">#${id}</div><strong>${spots[t.location]}</strong><p>${t.day} · ${t.time} ET</p>${t.boarding?'<p>Boarding at '+timeLabel(t.boarding)+' ET</p>':''}</div>
 ${t.status<0?'':`<ol class="tracker">${states.map((s,i)=>'<li class="'+(t.status>=i?'reached':'')+'" '+(i===t.status?'aria-current="step"':'')+'>'+s+'</li>').join('')}</ol>`}
 <div>${lineItems(t.items)}</div><div class="row between"><span>${t.utensils?'With utensils':'No utensils'}</span><strong>Subtotal ${price(total(t.items))}</strong></div>
 <p class="help">This is a sample ticket. No payment or pickup is due.${t.status>=0&&t.status<3?' Use the kitchen demo to advance the order.':''}</p>
 ${t.status===0?'<button class="link danger" data-action="cancelOrder">Cancel demo order</button>':''}
 <button class="link" data-action="history">All orders</button></div>`,{type:'drawer',foot:t.status>=0&&t.status<3?'<button class="btn full" data-action="kitchen">Open kitchen demo</button>':'<button class="btn full" data-action="reorder" data-id="'+id+'">Reorder</button>'});
}
function historyPanel(){
 const rows=Pickup.orders();
 show('history','My orders',rows.length?`<div class="stack"><p class="help">Demo orders saved ${Pickup.persistent?'in this browser':'for this visit'}.</p>
 ${rows.map(t=>`<button data-action="ticket" data-id="${t.id}" class="place"><span><strong>#${t.id} · ${statusName(t.status)}</strong><span class="help">${spots[t.location]} · ${t.day} <br>${t.time} ET · ${price(total(t.items))}</span></span>${icon('ChevronRight')}</button>`).join('')}
 <button class="link danger" data-action="clearOrders">Clear order history</button></div>`:empty('No orders yet','Your demo pickup tickets will appear here.'),{type:'drawer'});
}
function kitchen(filter='active'){
 kitchenFilter=filter;
 const tickets=Pickup.orders().filter(t=>(t.status>=0&&t.status<3)===(filter==='active'));
 if(filter==='active')tickets.sort((a,b)=>a.slotId.split('/')[1].localeCompare(b.slotId.split('/')[1])||Number(a.slotId.split('/')[2])-Number(b.slotId.split('/')[2])||a.created-b.created);
 show('kitchen','Kitchen demo',`<div class="stack"><p>Run a sample service with tickets from this browser. Each update appears in My orders.</p><button class="link" data-action="example">Create a sample lunch ticket</button>
 <div class="seg"><button data-action="kitchenFilter" data-id="active" aria-pressed="${filter==='active'}">Active</button><button data-action="kitchenFilter" data-id="past" aria-pressed="${filter==='past'}">Closed</button></div>
 ${tickets.length?tickets.map(t=>`<article class="ticketCard stack">
 <div class="row between"><button class="link" data-action="ticket" data-id="${t.id}">#${t.id}</button><strong>${statusName(t.status)}</strong></div>
 <div><h3>${t.day} · ${t.time} ET</h3><p class="help">${spots[t.location]}${t.boarding?' · Boards '+timeLabel(t.boarding):''} · ${t.utensils?'Include utensils':'No utensils'}</p></div>
 ${t.items.map(x=>`<div class="kline"><strong>${x.qty} × ${meal(x.id).name}</strong>${x.removed.length?'<p class="danger"><b>'+changes(x)+'</b></p>':''}
 <p class="help">${packing(x)}</p></div>`).join('')}
 ${filter==='active'?'<button class="btn" data-action="advance" data-id="'+t.id+'" data-next="'+(t.status+1)+'">'+['Start cooking','Mark ready','Mark picked up'][t.status]+'</button>':''}</article>`).join(''):empty('No '+(filter==='past'?'closed':'active')+' tickets','Try a demo order from the menu.')}
 </div>`,{type:'medium'});
}
function packing(x){
 const base={double:'Two patties, toasted bun, two cheddar slices',chicken:'165 g rice, citrus chicken, lime wedge',skillet:'160 g roast potatoes, crumbled beef, 25 g cheddar',potatoes:'160 g roast potatoes'};
 const amounts={onions:x.id==='chicken'?18:20,pickles:15,sauce:25,cilantro:2,cucumber:50,parsley:2};
 return 'Per portion · '+[base[x.id],...meal(x.id).opts.filter(k=>!x.removed.includes(k)).map(k=>amounts[k]+' g '+optionName(x.id,k).toLowerCase()+(x.id==='potatoes'&&k==='sauce'?' on the side':''))].join(', ')+'.';
}
function allergy(){
 show('allergy','Allergen guide','<div class="stack"><p>Expected major allergens in each original recipe.</p>'+food.map(f=>'<div class="row allergyRow"><img src="'+img(f.id)+'" alt=""><div><strong>'+f.name+'</strong><p class="help">'+f.allergy+'</p></div></div>').join('')+'<p class="detailBox">'+warning+' Check with the kitchen manager before ordering once service opens.</p></div>');
}
function how(n=0){
 demoPage=n;
 const slides=[
  ['chicken','Choose your meal','Check the ingredients and leave off any optional toppings. Your choices appear on the kitchen ticket.'],
  ['double','Pick a time','Try a 15-minute Westshore pickup window or plan around a boarding time in the airport preview.'],
  ['pickup','Show your number','Follow the ticket in My orders. Try the kitchen view to cook, mark ready and hand off the bag in this demo.']
 ];
 const [image,title,description]=slides[n];
 show('demo','How pickup works',`<div class="stack"><img class="slidePhoto" src="${img(image)}" alt=""><div class="steps">${slides.map((_,i)=>'<button aria-label="Step '+(i+1)+'" aria-pressed="'+(i===n)+'" data-action="demoSlide" data-id="'+i+'"></button>').join('')}</div><h3>${title}</h3><p>${description}</p></div>`,{foot:(n?'<button class="textBtn" data-action="prev">Back</button>':'')+'<button class="btn" data-action="'+(n===2?'menu':'next')+'">'+(n===2?'Explore menu':'Next')+'</button>'});
}
function mobileNav(){
 if(!$('#business').hidden)return show('nav','Griddlewild',`<div class="mobileLinks"><button data-action="menu">View menu</button><button data-action="partners">Kitchen partners</button><button data-action="groups">Restaurant groups</button><button data-action="kitchen">Kitchen demo</button></div>`);
 show('nav','Griddlewild',`<div class="mobileLinks">
 <button data-action="location">${icon('MapPin')}${spots[spot]}</button>
 <button data-action="menu">Menu</button>
 <button data-action="standards">Our ingredients</button>
 <button data-action="pickup">How it works</button>
 <button data-action="plan">Airport pickup</button>
 <button data-action="history">My orders</button>
 <button data-action="questions">FAQs</button>
 <button data-action="partners">Kitchen partners</button>
 <button data-action="groups">Restaurant groups</button></div>`);
}
function confirmPanel(title,text,action,button,back){
 show('confirm',title,'<p>'+text+'</p>',{foot:'<button class="textBtn" data-action="'+back+'">Go back</button><button class="btn" data-action="'+action+'">'+button+'</button>'});
}
function go(id){
 closePanel();if(location.hash==='#'+id)document.getElementById(id)?.scrollIntoView();else location.hash=id;
}
function showPrivacy(){
 show('privacy','Your data','<div class="stack"><p>This demo keeps your bag, pickup choice and order history in this browser when storage is available. Airport demo tickets also store the optional boarding time you enter.</p><p>Anyone using the same browser profile can view these tickets. No name, contact details or payment are required. This preview doesn’t send orders to a kitchen or use advertising trackers.</p><p>Partner inquiries are separate. If you submit one through the connected form, Griddlewild stores your business contact details and message for follow-up. A draft in the offline preview stays on your device. To request deletion of a submitted inquiry, contact Christian Ortel through the partner page.</p><p>Use the button below to remove demo data from this browser.</p><button data-action="clearAll" class="link danger">Clear demo data</button></div>');
}
document.addEventListener('click',e=>{
 const el=e.target.closest('button[data-action]'); if(!el||el.disabled)return;
 const {action:a,id}=el.dataset;
 try{
 switch(a){
  case 'menu':case 'standards':case 'pickup':case 'questions':go(a);break;
  case 'nav':mobileNav();break;
  case 'close':closePanel();break;
  case 'filter':renderMenu(id);break;
  case 'allergy':allergy();break;
  case 'item':item(id);break;
  case 'edit':item(bag[+id].id,+id);break;
  case 'plus':case 'minus':{
   const x=id===''?current:bag[+id];x.qty=Math.min(8,Math.max(1,x.qty+(a==='plus'?1:-1)));
   if(id==='')itemFooter();else{save();showBag(true)}
   $('.counter [data-action="'+a+'"][data-id="'+id+'"]:not(:disabled)')?.focus({preventScroll:true});break;
  }
  case 'add':putInBag();break;
  case 'remove':bag.splice(+id,1);save();showBag(true);break;
  case 'bag':showBag();break;
  case 'location':locations();break;
  case 'bagLocation':locations('bag');break;
  case 'checkoutLocation':locations('checkout');break;
  case 'setSpot':setSpot(id);break;
  case 'plan':checkout(true);break;
  case 'savePlan':planDraft=null;save();go('menu');break;
  case 'checkout':checkout();break;
  case 'slot':slotId=id;$$('.slot').forEach(b=>b.setAttribute('aria-pressed',b===el));$('#review').disabled=false;break;
  case 'review':review();break;
  case 'place':place();break;
  case 'ticket':ticket(id);break;
  case 'history':historyPanel();break;
  case 'cancelOrder':confirmPanel('Cancel order?','The pickup window for #'+displayedTicket+' will be released.','doCancel','Cancel order','backTicket');break;
  case 'backTicket':ticket(displayedTicket);break;
  case 'doCancel':Pickup.update(displayedTicket,-1);updateHeader();ticket(displayedTicket);break;
  case 'reorder':{
   const order=Pickup.orders().find(t=>t.id===id);if(!order)return historyPanel();
   if(bag.length+order.items.length>32)return toast('Make space in your bag first.');
   bag.push(...order.items);save();showBag();break;
  }
  case 'kitchen':kitchen();break;
  case 'example':{
   const open=Pickup.days('tampa').flatMap(d=>d.slots).find(s=>s.left);
   if(!open)return toast('No demo slots available. Close an active ticket first.');
   const t=Pickup.place({location:'tampa',slotId:open.id,items:[{id:'double',qty:1,removed:['pickles']},{id:'potatoes',qty:1,removed:[]}],utensils:true});
   updateHeader();kitchen();toast('Created sample ticket #'+t.id);break;
  }
  case 'kitchenFilter':kitchen(id);break;
  case 'advance':{
   const y=$('.panelBody').scrollTop;
   const t=Pickup.update(id,+el.dataset.next);
   updateHeader();kitchen();$('.panelBody').scrollTop=y;toast('#'+id+' · '+statusName(t.status));break;
  }
  case 'partners':case 'groups':go(a);break;
  case 'demo':how();break;
  case 'demoSlide':how(+id);break;
  case 'next':how(demoPage+1);break;
  case 'prev':how(demoPage-1);break;
  case 'privacy':showPrivacy();break;
  case 'clearAll':confirmPanel('Clear demo data?','Your bag, location and all demo orders will be removed from this browser.','doClearAll','Clear all','privacy');break;
  case 'clearOrders':confirmPanel('Clear order history?','This removes your past and active demo tickets from this browser. Your bag stays intact.','doClearOrders','Clear history','history');break;
  case 'doClearOrders':Pickup.clear();updateHeader();historyPanel();break;
  case 'doClearAll':{
   Pickup.clear();bag=[];spot='tampa';slotId='';dayId='';boarding='';utensils=false;
   try{localStorage.removeItem(bagKey)}catch{}
   updateHeader();closePanel();toast('Demo data cleared');break;
  }
 }
 }catch(err){toast(err.message);console.error(err)}
});
document.addEventListener('change',e=>{
 const t=e.target;
 if(t.closest('.toppings')){
  current.removed=$$('.toppings input:not(:checked)').map(x=>x.value);
 }
 if(t.id==='day'){dayId=t.value;slotId='';slots()}
 if(t.id==='utensils')utensils=t.checked;
});
document.addEventListener('input',e=>{
 const t=e.target;
 if(t.id==='boarding'){boarding=t.value;slots()}
});
window.addEventListener('storage',e=>{
 if(e.key!=='griddlewild.pickup.v1'&&e.key!==null)return;
 updateHeader();
 if(showing==='history')historyPanel();else if(showing==='ticket')ticket(displayedTicket);
 else if(showing==='kitchen')kitchen(kitchenFilter);else if(showing==='checkout'||showing==='plan')slots();
});
renderMenu();updateHeader();
