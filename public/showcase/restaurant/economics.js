/* Griddlewild pilot assumptions. Use thousandths of a dollar so the
   proposed 8% fee on a $16.55 ticket stays precise through aggregation. */
(() => {
  'use strict';
  const dollars = new Intl.NumberFormat('en-US', {style:'currency', currency:'USD'});
  const usd = amount => dollars.format(amount);
  const ticket = 16550;
  const costs = [
    ['Food and packaging', 5520],
    ['Kitchen labor', 3000],
    ['Payment processing', 850],
    ['Reserve', 330]
  ];

  function calculate({orders = 10, days = 22, fee = 8, lost = 0} = {}) {
    if (!Number.isInteger(orders) || orders < 1 || orders > 20 ||
        ![22, 26].includes(days) || ![0, 8].includes(fee) ||
        !Number.isFinite(lost) || lost < 0 || lost > 99999 ||
        Math.abs(Math.round(lost * 100) - lost * 100) > 1e-7) {
      throw new RangeError('Check the order count, service days, fee and lost contribution.');
    }
    const brandFee = ticket * fee / 100;
    const contribution = costs.reduce((sum, [, cost]) => sum - cost, ticket - brandFee);
    const shift = contribution * orders - Math.round(lost * 100) * 10;
    return {
      orders, days, fee, lost, brandFee:brandFee / 1000, perOrder:contribution / 1000,
      shift:shift / 1000, monthly:shift * days / 1000
    };
  }

  const styles = `
    .gw-economics{container-type:inline-size;background:var(--pale,#ecf5ef);color:var(--ink);border-radius:22px;font-size:1rem;line-height:1.45}
    .gw-economics .eco-grid{display:grid;grid-template-columns:minmax(0,1fr);gap:22px;padding:clamp(16px,4cqi,40px)}
    .gw-economics .eco-controls{display:grid;align-content:center;gap:18px}
    .gw-economics .eco-line{display:flex;justify-content:space-between;align-items:baseline;gap:12px}
    .gw-economics label{display:block;font-weight:600;margin-bottom:6px}
    .gw-economics input,.gw-economics select{display:block;border:1px solid #a6c2b5;background:var(--paper);border-radius:11px;min-height:46px;width:100%;min-width:0;padding:8px 12px;accent-color:var(--ocean)}
    .gw-economics input[type=range]{margin:0;padding:0;cursor:pointer}
    .gw-economics select{appearance:none;padding-right:32px;background-image:linear-gradient(45deg,transparent 50%,currentColor 50%),linear-gradient(135deg,currentColor 50%,transparent 50%);background-position:calc(100% - 21px) 50%,calc(100% - 15px) 50%;background-size:6px 6px;background-repeat:no-repeat}
    .gw-economics small{display:block;color:var(--muted);font-size:.88rem;line-height:1.45;margin-top:6px}
    .gw-economics .eco-breakdown{font-variant-numeric:tabular-nums;background:var(--paper);padding:clamp(16px,3cqi,32px);border-radius:16px;min-width:0}
    .gw-economics .eco-breakdown .eco-line{margin:6px 0;font-size:.94rem}
    .gw-economics .eco-total{border-top:1px solid var(--line);padding-top:10px}
    .gw-economics .eco-summary{margin-top:18px}
    .gw-economics #eco-shift{font:normal clamp(2.1rem,7cqi,3.4rem)/1.2 var(--serif);letter-spacing:-.045em;display:block;overflow-wrap:anywhere;color:var(--ocean)}
    .gw-economics [data-negative] #eco-shift,.gw-economics #eco-error{color:#a43221}
    .gw-economics #eco-monthly{overflow-wrap:anywhere}
    .gw-economics .eco-dropdowns{display:grid;gap:16px}
    @container(min-width:410px){.gw-economics .eco-dropdowns{grid-template-columns:repeat(2,minmax(0,1fr))}}
    @container(min-width:730px){.gw-economics .eco-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:5cqi}}
  `;

  function html() {
    const base = calculate();
    const row = (label, value) => `<div class="eco-line"><span>${label}</span><span>${usd(value / 1000)}</span></div>`;
    return `<style>${styles}</style>
    <div class="gw-economics"><div class="eco-grid">
      <div class="eco-controls">
        <div>
          <div class="eco-line"><label for="eco-orders">Orders per lunch shift</label><strong id="eco-count">${base.orders}</strong></div>
          <input id="eco-orders" type="range" min="1" max="20" value="${base.orders}" aria-describedby="eco-capacity">
          <small id="eco-capacity">Four pickup windows, up to five tickets each.</small>
        </div>
        <div class="eco-dropdowns">
          <div><label for="eco-days">Days per month</label>
            <select id="eco-days"><option value="22">22 days</option><option value="26">26 days</option></select>
          </div>
          <div><label for="eco-fee">Brand fee</label>
            <select id="eco-fee"><option value="8">8% proposed</option><option value="0">0% trial</option></select>
          </div>
        </div>
        <div>
          <label for="eco-lost">Lost contribution per shift ($)</label>
          <input id="eco-lost" type="number" inputmode="decimal" step="0.01" min="0" max="99999" required value="0" aria-describedby="eco-why eco-error">
          <small id="eco-why">If two regular orders worth $6 each after costs would be lost, enter $12.</small>
          <small id="eco-error" role="alert" hidden>Use $0 to $99,999 with up to two decimal places.</small>
        </div>
        <small>Illustration only. Actual costs and demand need a kitchen trial. Assumes one shift per day and excludes fixed costs.</small>
      </div>
      <div class="eco-breakdown">
        ${row('Average pretax ticket',ticket)}
        ${costs.map(([label, cost]) => row(label,-cost)).join('')}
        <div class="eco-line"><span>Brand fee</span><span id="eco-fee-amount">${usd(-base.brandFee)}</span></div>
        <div class="eco-line eco-total"><strong>Per order</strong><strong id="eco-order">${usd(base.perOrder)}</strong></div>
        <div class="eco-summary" aria-live="polite" aria-atomic="true">
          <strong>Estimated extra contribution per shift</strong>
          <span id="eco-shift">${usd(base.shift)}</span>
          <strong id="eco-monthly">${usd(base.monthly)}</strong> per month
        </div>
        <small>We multiply the unrounded contribution by orders, then subtract lost contribution once per shift.</small>
      </div>
    </div></div>`;
  }

  function mount(root) {
    const box = root.matches?.('.gw-economics') ? root : root.querySelector('.gw-economics');
    if (!box || box.dataset.mounted) return;
    const find = id => box.querySelector('#eco-' + id);
    const lost = find('lost');
    function refresh() {
      const valid = lost.validity.valid;
      find('error').hidden = valid;
      lost.setAttribute('aria-invalid', String(!valid));
      const result = calculate({
        orders:Number(find('orders').value), days:Number(find('days').value),
        fee:Number(find('fee').value), lost:valid ? lost.valueAsNumber : 0
      });
      find('count').textContent = result.orders;
      find('fee-amount').textContent = result.brandFee ? usd(-result.brandFee) : usd(0);
      find('order').textContent = usd(result.perOrder);
      find('shift').textContent = valid ? usd(result.shift) : '—';
      find('monthly').textContent = valid ? usd(result.monthly) : '—';
      box.toggleAttribute('data-negative', valid && result.shift < 0);
    }
    box.addEventListener('input',refresh);
    box.addEventListener('change',refresh);
    box.dataset.mounted = 'true';
    refresh();
  }
  const api = Object.freeze({html, mount, calculate});
  if (typeof window !== 'undefined') window.Economics = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
