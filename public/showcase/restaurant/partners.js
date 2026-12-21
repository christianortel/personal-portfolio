/* Two shareable destinations for a single kitchen and a multi-site group.
   Hash routes keep both available in the offline edition. */
(() => {
  'use strict';
  const business = $('#business');
  const title = document.title;
  const profile = 'https://linkedin.com/in/christianortel';
  const brand = $('.brand').outerHTML;
  const route = {
    partners:'kitchen', economics:'kitchen', pilot:'kitchen', inquire:'kitchen',
    groups:'group', rollout:'group', discuss:'group'
  };
  let currentRoute = '';
  const photo = name => name==='host' ? img('host') : $('#airport img').getAttribute('src');
  const contact = (label='Contact Christian Ortel on LinkedIn') =>
    `<a href="${profile}" target="_blank" rel="noopener noreferrer" class="link">${label}</a>`;

  function intro(group) {
    const deck = group
      ? ['Restaurant groups', 'A Florida menu', 'for more than one kitchen.', 'Explore how an existing restaurant group could test a second menu, train another crew and evaluate airport pickup.', 'Discuss a partnership', 'discuss', 'How expansion works', 'rollout']
      : ['Westshore, Tampa', 'A second menu', 'for your griddle.', 'We’re looking for one Tampa kitchen to test three mains and a side during a lunch hour, with pickup capped at 20 orders.', 'Discuss a pilot', 'inquire', 'Estimate your costs', 'economics'];
    return `<section class="tradeHero">
     <div class="tradeLead">
      <div class="kicker">${icon(group?'Building2':'ChefHat')}${deck[0]}</div>
      <h1 id="tradeTitle" tabindex="-1">${deck[1]} <em>${deck[2]}</em></h1>
      <p>${deck[3]}</p>
      <div class="tradeButtons"><a class="btn" href="#${deck[5]}">${deck[4]}</a><a class="link" href="#${deck[7]}">${deck[6]}</a></div>
     </div>
     <img src="${photo(group?'airport':'host')}" alt="${group?'A chicken bowl at a proposed airport pickup counter':'A cook lifting a cheddar-topped patty off a commercial griddle'}">
    </section>`;
  }

  function kitchenPage() {
    return `<section class="frame section splitCopy" id="pilot">
     <div><p class="kicker">The 90-day test</p><h2>One hour.<br><em>Four windows.</em></h2>
     <p>From 11:30 AM to 12:30 PM, we’d offer four 15-minute windows with space for five tickets each. Your team can pause an item when stock runs low or a label changes.</p>
     <button class="textBtn" data-action="kitchen">${icon('ReceiptText')} Try the kitchen demo</button></div>
     <div class="tradeList">
      <div><h3>We bring the menu</h3><p>Griddlewild supplies the recipes, portion guides, ingredient checks and pickup experience. We’d recruit lunch customers through local workplaces and gyms.</p></div>
      <div><h3>You run service</h3><p>A licensed host would source the ingredients and provide a griddle, oven, rice station and staffed pickup counter. Your team would handle payments, cooking, handoff and refunds.</p></div>
      <div><h3>We compare the whole shift</h3><p>After a ten-ticket rehearsal, compare pilot lunches to similar weekdays. Count extra labor, waste and changes to regular sales before deciding to continue.</p></div>
     </div>
    </section>
    <section id="economics" class="frame econSection">
     <h2>What could a lunch shift <em>add?</em></h2>
     <p>Start with our target of 100 full-price orders across ten lunch services. Switch between the proposed fee waiver during the pilot and an 8% scenario afterward.</p>
     ${Economics.html()}
    </section>
    <section class="crosslink"><div class="frame"><div><h2>More than one kitchen?</h2>
    <p>See how a group could test a second location or an airport format.</p></div>
    <a href="#groups" class="btn">For restaurant groups</a></div></section>`;
  }

  function groupPage() {
    return `<section id="rollout" class="frame section splitCopy">
     <div><p class="kicker">The operating model</p><h2>Can a second crew <em>repeat it?</em></h2>
     <p>Griddlewild is a prelaunch concept. We have test recipes, a kitchen simulation and a plan to measure demand. No restaurant or airport operator has signed on.</p>
     <button class="textBtn" data-action="kitchen">${icon('ReceiptText')} Try the kitchen demo</button></div>
     <div class="tradeList">
      <div><h3>Test the Westshore menu</h3><p>A single team would run the four dishes at full price. Record what guests reorder, what the kitchen spends and how often a bag is ready on time.</p></div>
      <div><h3>Repeat with a new crew</h3><p>Give a second team the same supplier checks, recipes, portion weights and packing instructions. Compare costs, handoff times and guest feedback without the founder on the line.</p></div>
      <div><h3>Adapt for travel</h3><p>With a concessionaire and airport approval, test the menu against real equipment, approved ordering channels and walking times. Taste each packed meal at 0, 10 and 20 minutes.</p><a href="#airport" class="link">Explore the airport preview</a></div>
     </div>
    </section>
    <section class="targets"><div class="frame section">
     <div class="kicker">Proposed pilot targets</div><h2>What we’d measure</h2>
     <div class="benchmarks">
      <div><strong>100</strong><p>Full-price orders over ten services by day 60</p></div>
      <div><strong>25%</strong><p>30-day repeat rate among at least 50 trackable first-time buyers</p></div>
      <div><strong>95%</strong><p>Orders ready within the promised pickup window</p></div>
      <div><strong>$4</strong><p>Host contribution per order after a modeled 8% fee</p></div>
     </div>
     <p>We’d also require a positive change in total shift contribution and zero unapproved ingredient substitutions. All figures are targets. We have no paid pilot results yet.</p>
    </div></section>
    <section class="frame section splitCopy">
     <div><p class="kicker">Strategic partnerships</p><h2>Ways to <em>work together.</em></h2>
      <p>Share a short overview with your culinary, finance and operations teams.</p>
      <button class="btn" data-print-brief>${icon('Download')} Print or save brief</button>
     </div>
     <div class="tradeList">
      <div><h3>Host a trial</h3><p>Start with a staffed pickup counter and an hour of available kitchen capacity. Review the <a class="link" href="#pilot">pilot responsibilities</a> and <a class="link" href="#economics">model your shift</a>.</p></div>
      <div><h3>Evaluate a brand partnership</h3><p>After a repeatable trial, define who owns sourcing, staff training, quality checks, local marketing and digital ordering. Commercial terms would need separate review.</p></div>
      <div><h3>Consider an acquisition</h3><p>A strategic review could cover rights to the brand, recipe documentation, software, supplier relationships and measured performance. Ownership and transfer rights would need verification.</p></div>
     </div>
    </section>`;
  }

  function brief() {
    return `<article id="printBrief">
      ${brand}
      <h1>Restaurant partnership brief</h1>
      <p><strong>Proposed Tampa pilot · Prelaunch</strong></p>
      <p>Griddlewild is a digital pickup concept for existing commercial kitchens. Our four test recipes use whole ingredients without added seed oils. Supplier and kitchen verification is pending.</p>
      <h2>Lunch menu</h2>
      <p>The Double, $15 · Citrus Chicken, $15 · The Skillet, $16 · Tallow Potatoes, $5. All prices are proposed and exclude tax.</p>
      <h2>One kitchen for 90 days</h2>
      <p>Griddlewild would supply recipes, ingredient controls, training, digital ordering and local outreach. A licensed Westshore host would handle sourcing, staff, payment, fulfillment and refunds. Test ten lunches with four 15-minute pickup windows and up to five orders per window.</p>
      <h2>Evidence before expansion</h2>
      <ul><li>100 full-price orders by day 60 and at least 50 trackable first-time buyers.</li><li>At least 25% return within 30 days and 95% of orders ready on time.</li><li>At least $4 contribution per order after a modeled 8% fee, positive change in total shift contribution and zero unapproved substitutions.</li></ul>
      <p>These are targets. No sales or restaurant partnerships have been confirmed. The pilot proposal waives the brand fee for 90 days.</p>
      <h2>What comes next</h2>
      <p>Verify performance with a second crew before discussing multi-location terms. An airport format would require an approved operator, site-specific timing and packaging tests.</p>
      <p><strong>Christian Ortel · Founder</strong><br>linkedin.com/in/christianortel</p>
    </article>`;
  }

  function inquiry(group) {
    return `<section class="inquiry" id="${group?'discuss':'inquire'}">
     <div class="frame section splitCopy">
      <div><div class="kicker">Contact Griddlewild</div>
       <h2>${group?'Tell us about <em>your group.</em>':'Let’s talk <em>lunch.</em>'}</h2>
       <p>${group?'Tell us which markets you serve and what you’d like to evaluate together.':'Tell us about your location, your equipment and when you have space for more orders.'}</p>
       ${contact()}
      </div>
      <form class="leadForm">
       <div class="twoFields">
        <label class="field">Your name<input required name="name" minlength="2" maxlength="80" autocomplete="name"></label>
        <label class="field">Work email<input type="email" required name="email" pattern="[^@ ]+@[^@ ]+[.][^@ ]+" title="Include your email domain, such as example.com" maxlength="160" autocomplete="email"></label>
        <label class="field">Organization<input required name="organization" minlength="2" maxlength="120" autocomplete="organization"></label>
        <label class="field">City or region<input required name="city" minlength="2" maxlength="100" autocomplete="address-level2"></label>
       </div>
       <label class="field">${group?'What would you like to explore?':'What does your lunch service look like?'}
        <textarea rows="4" name="message" minlength="10" maxlength="1000" required></textarea>
       </label>
       <p class="help" data-mode>Prepare a draft on this device to share with Christian. Nothing is sent automatically.</p>
       <label hidden class="topping" data-consent><input type="checkbox" name="consent">I agree to Griddlewild storing these details and contacting me about this inquiry.</label>
       <button class="btn" type="submit">Prepare introduction</button>
       <p role="status" class="formStatus"></p>
       <div class="draftBox" hidden><label class="field">Your introduction<textarea readonly rows="7"></textarea></label>
        <div class="tradeButtons"><button type="button" data-copy class="btn">Copy introduction</button>${contact('Open LinkedIn')}</div>
       </div>
      </form>
     </div>
    </section>`;
  }

  async function availability() {
    if (!/^https?:$/.test(location.protocol) || document.documentElement.dataset.portable) return false;
    try {
      const r=await fetch('/api/inquiries',{cache:'no-store',signal:AbortSignal.timeout(3500)});
      return r.ok && (await r.json()).available===true;
    } catch { return false; }
  }
  function wire(form, kind) {
    const button=$('[type="submit"]',form);
    const notice=$('.formStatus',form);
    const draft=$('.draftBox',form);
    const output=$('textarea',draft);
    let online=false, busy=false, edited=false;
    const consent=form.elements.consent;
    function mode(enabled){
      online=enabled;
      $('[data-consent]',form).hidden=!enabled;
      consent.required=enabled;
      button.textContent=enabled?'Send inquiry':'Prepare introduction';
      $('[data-mode]',form).textContent=enabled?'Use business contact information only. Submitting saves an inquiry with Griddlewild for follow-up.':'Prepare a draft on this device to share with Christian. Nothing is sent automatically.';
    }
    availability().then(active=>{if(active && !edited && form.isConnected) mode(true)});
    form.addEventListener('input',e=>{
      edited=true; draft.hidden=true;
      e.target.setCustomValidity(''); notice.textContent='';
    });
    $('[data-copy]',form).addEventListener('click',async()=>{
      try {
        await navigator.clipboard.writeText(output.value);
        notice.textContent='Copied. Paste your introduction into a LinkedIn message to Christian.';
      } catch {
        output.focus();output.select();
        notice.textContent='Text selected. Use your device’s Copy command.';
      }
    });
    form.addEventListener('submit',async e=>{
      e.preventDefault(); if(busy)return;
      edited=true;
      const fields={kind};
      for(const key of ['name','organization','email','city','message']){
        const field=form.elements[key];
        fields[key]=field.value.trim();
        if(fields[key].length<Math.max(field.minLength,1)){
          field.setCustomValidity('Please enter at least '+Math.max(field.minLength,1)+' characters.');
          field.reportValidity();return;
        }
      }
      const preview=()=>{
        output.value='Hi Christian,\n\nI’m '+fields.name+' from '+fields.organization+' in '+fields.city+'.\n\n'+fields.message+'\n\nYou can reach me at '+fields.email+'.';
        draft.hidden=false; output.focus();
      };
      if(!online){preview();notice.textContent='Draft ready. Copy this text to send it yourself.';return}
      busy=true;button.disabled=true;
      const formInputs=$$('input,textarea',form);
      formInputs.forEach(x=>x.disabled=true);
      notice.textContent='Saving your inquiry…';
      try{
        const response=await fetch('/api/inquiries',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...fields,consent:consent.checked}),signal:AbortSignal.timeout(10000)});
        const result=await response.json();
        if(response.status===201&&result.ok===true){
          form.innerHTML='<div class="detailBox stack" role="status" tabindex="-1"><h3>Inquiry received</h3><p>Your message has been saved for the Griddlewild team.</p><a class="link" href="#menu">Explore the menu</a></div>';
          $('.detailBox',form).focus();return;
        }
        notice.textContent=typeof result.error==='string'?result.error:'Unable to save this inquiry. Please try again.';
      }catch{
        notice.textContent='We couldn’t confirm receipt. You can retry or copy your message to LinkedIn.';
        preview();
      }finally{
        formInputs.forEach(x=>x.disabled=false);button.disabled=false;busy=false;
      }
    });
  }

  function changePage(){
    const id=location.hash.slice(1);
    const target=Object.hasOwn(route,id)?route[id]:'';
    const group=target==='group';
    const changed=currentRoute!==target;
    if(panel.open)closePanel();
    if(changed){
      currentRoute=target;
      $('#home').hidden=!!target;
      business.hidden=!target;
      $('header nav:not(.tradeNav)').hidden=!!target;
      $('.barEnd').hidden=!!target;
      $('.tradeNav').hidden=!target;
      $('.tradeContact').hidden=!target;
      $('.tradeContact').href=group?'#discuss':'#inquire';
      $('.skip').href=target?(group?'#groups':'#partners'):'#menu';
      $('.skip').textContent=target?'Skip to partnership details':'Skip to menu';
      document.title=target?(group?'Restaurant groups':'Kitchen partners')+' | Griddlewild':title;
      for(const link of $$('.tradeNav a')){
        if(link.hash===(group?'#groups':'#partners'))link.setAttribute('aria-current','page');
        else link.removeAttribute('aria-current');
      }
      business.replaceChildren();
      if(target){
        business.innerHTML='<div id="'+(group?'groups':'partners')+'">'+intro(group)+(group?groupPage():kitchenPage())+inquiry(group)+'</div>';
        if(!group)Economics.mount(business);
        wire($('.leadForm',business),target);
        if(group){
          business.insertAdjacentHTML('beforeend',brief());
          $('[data-print-brief]').addEventListener('click',()=>window.print());
        }
      }
    }
    const section=document.getElementById(id||'home');
    if(changed){
      if(target)$('#tradeTitle').focus({preventScroll:true});
      (section||document.getElementById('home')).scrollIntoView({behavior:'instant',block:'start'});
    }
  }
  addEventListener('hashchange',changePage);
  changePage();
})();
