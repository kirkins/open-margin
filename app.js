'use strict';

const paths = {
  key:'M14 3a6 6 0 1 1-1 11L10 17H7v3H3v-4l7-7a6 6 0 0 1 4-6ZM17 7h.1',
  search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6',
  store:'M3 10v11h18V10M2 9l2-6h16l2 6a2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0ZM9 21v-6h6v6',
  box:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M8 4.5l9 5V13',
  bookmark:'M5 4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v18l-7-5-7 5z',
  check:'M4 12l5 5L20 6', close:'M6 6l12 12M6 18L18 6',plus:'M5 12h14M12 5v14',
  pin:'M20 10c0 5-8 12-8 12s-8-7-8-12a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  date:'M3 6q0-2 2-2h14q2 0 2 2v13q0 2-2 2H5q-2 0-2-2zM7 2v4m10-4v4M3 10h18',
  calc:'M6 2h12q2 0 2 2v16q0 2-2 2H6q-2 0-2-2V4q0-2 2-2zM8 6h8v3H8zM8 13h.1M12 13h.1M16 13v5M8 18h.1M12 18h.1',
  external:'M7 17L19 5M8 5h11v11',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5M12 7.5v.1',
  scan:'M3 8V4h5m8 0h5v4M3 16v4h5m8 0h5v-4M7 9v6m3-6v6m4-6v6m3-6v6',
  upload:'M12 16V3m-5 5 5-5 5 5M3 16v5h18v-5',download:'M12 3v13m-5-5 5 5 5-5M3 16v5h18v-5',
  arrow:'M5 12h14m-6-6 6 6-6 6', minus:'M5 12h14',
  lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 15v2',
  headphones:'M3 16v-4a9 9 0 1 1 18 0v4M3 14h5v7H5q-2 0-2-2zM21 14h-5v7h3q2 0 2-2z',
  game:'M8 5h8q4 0 5 6l1 6q-1 5-6 0l-1-1H9l-1 1q-5 5-6 0l1-6q1-6 5-6M6 11h4M8 9v4m7-1h.1M18 10h.1',
  printer:'M6 8V3h12v5M6 17H2V8h20v9h-4M6 14h12v7H6zM17 11h1'
};
const icon = key => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[key]}"/></svg>`;
const $ = s => document.querySelector(s);
const modal = $('dialog');
const esc = v => String(v ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;');
const money = (c, symbol = '$') => c == null ? '—' : (c < 0 ? '−' : '') + symbol +
  (Math.abs(c)/100).toLocaleString('en-CA',{minimumFractionDigits:2,maximumFractionDigits:2});
const yuan = c => money(c, '¥');
const cents = margin.parse;
const link = (url, name) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${name}${icon('external')}</a>`;

const storageKey = 'open-margin.v2';
const initial = () => ({ view:'local', local:'controller', sourcing:samples.offers[0].id,
  own:[], saved:[], forms:{}, quantity:'1', rate:'' });
let state = initial(), persistent = true, hasDesk = false;
try {
  const latest = localStorage.getItem(storageKey);
  const stored = JSON.parse(latest ?? localStorage.getItem('open-margin.v1'));
  // Preserve preview selections when moving to per-variant and per-quantity expenses.
  if (!latest && stored?.forms) {
    for (const {id} of samples.offers) {
      const previous = stored.forms[id];
      if (!previous) continue;
      const variant = previous.variant ?? 0;
      stored.forms[id + ':' + variant + ':' + stored.quantity] = previous;
      stored.forms[id] = variant;
    }
  }
  if (stored && Array.isArray(stored.own) && Array.isArray(stored.saved)
    && stored.forms && ['local','sourcing'].includes(stored.view)
    && stored.own.every(p=>/^u[\da-f-]+$/.test(p.id) && p.own && !p.variants && !p.url && !p.ask)
    && [...samples.local,...stored.own].some(p=>p.id===stored.local)
    && samples.offers.some(p=>p.id===stored.sourcing)
    && samples.offers.every(p=>p.variants[stored.forms[p.id] ?? 0])
    && stored.saved.every(id=>[...samples.local,...stored.own,...samples.offers].some(p=>p.id===id))) {
    state = stored;
    hasDesk = true;
  }
} catch { persistent = false; }

const sourcing = () => state.view === 'sourcing';
const items = () => [...samples.local, ...state.own, ...samples.offers];
const find = id => items().find(i => i.id === id);
const current = () => find(state[state.view]);
function form(item) {
  if (!item.variants) return state.forms[item.id] ??= {buy:item.price ?? '', match:'Unsure'};
  const variant = state.forms[item.id] ?? 0;
  const key = item.id + ':' + variant + ':' + state.quantity;
  return state.forms[key] ??= {variant};
}
const order = item => margin.order(item, form(item), state.quantity, state.rate);
const bookmarked = item => state.saved.includes(item.id);
const compare = item => item.id === 'printer' ? 'Amazon CA via Google Shopping' : 'Amazon.ca';
function persist() {
  try {
    localStorage.setItem(storageKey,JSON.stringify(state));
    localStorage.removeItem('open-margin.v1');
    persistent = true;
  } catch { persistent = false; }
  $('#privacy').textContent = persistent ? 'Saved locally · Live search is optional' : 'Session only · Storage unavailable';
  $('#storage').textContent = persistent ? 'On this device' : 'Session only · storage unavailable';
}
let timer;
function toast(message) {
  $('#toast').textContent = message;
  clearTimeout(timer);
  timer = setTimeout(() => $('#toast').textContent = '',3500);
}

function render() {
  finder.markDesk();
  document.body.classList.remove('welcome');
  hasDesk = true;
  const item = current(), imp = sourcing();
  $('#top').innerHTML = `
    <button class="brand" data-act="home" aria-label="Open Margin · Back to welcome" title="Back to welcome"><img src="./art/mark.svg" alt="">Open Margin</button>
    <nav aria-label="Workspace">
      <button data-view="local" aria-pressed="${!imp}">${icon('store')}Local clearance</button>
      <button data-view="sourcing" aria-pressed="${imp}">${icon('box')}Import sourcing</button>
    </nav>
    <div class="actions"><span class="storage">${icon('lock')}<span id="storage"></span></span>
    <button class="outline" data-act="list">${icon('bookmark')}Shortlist <span class="count">${state.saved.length}</span></button></div>`;
  const meta = imp ? ['1688 · Bluetooth audio','Nov 22, 2026','CNY']
    : item.own ? [item.city || (item.source==='walmart'?'Walmart.ca':'Manual entry'),item.date?.slice(0,10),'CAD']
    : ['London, Ontario','Nov 7, 2026','CAD'];
  $('#desk').innerHTML = `
    <div class="back-results">${finder.links()}</div>
    <div class="page-title">
      <div><h1>${imp ? 'Supplier comparison' : 'Buying desk'}</h1>
      <div class="meta">${icon(imp?'headphones':'pin')}${esc(meta[0])}
        ${meta[1] ? `<i></i>${icon('date')}${esc(meta[1])} <span class="badge">${item.runId?'Apify run':item.restored?'Restored':item.own?'Imported':'Sample'}</span>` : ''}
      </div></div>
      ${imp ? field('quantity','Order quantity',state.quantity,'Units','') :
        `<div class="actions tools"><button class="outline" data-act="upload">${icon('upload')}Load JSON / CSV</button>
        <button class="outline" data-act="add">${icon('plus')}Add item</button>
        <button class="primary" data-act="search">${icon('search')}New search</button></div>`}
    </div>
    <div class="workspace">
      ${imp ? suppliers(item) : localPanel(item)}
      <section class="card calculator" aria-label="Calculator">
        <div class="row"><h2>${icon('calc')}${imp?'Landed cost':'Margin calculator'}</h2><span class="currency">${meta[2]}</span></div>
        ${imp ? importForm(item) : localForm(item)}
        <div class="results" aria-live="polite" id="results"></div>
        <button class="${bookmarked(item)?'saved':'primary'} full" data-act="save" aria-pressed="${bookmarked(item)}">
          ${icon(bookmarked(item)?'check':'bookmark')}${bookmarked(item)?'Shortlisted':'Add to shortlist'}</button>
      </section>
    </div>
    <footer><span>${icon('lock')}<span id="privacy">Saved locally · Live search is optional</span></span><button data-act="history">Saved searches</button><button data-act="about">Data &amp; privacy</button></footer>`;
  refresh();
}

function localPanel(i) {
  const buttons = samples.local.map((p,n)=>`<button data-item="${p.id}" aria-pressed="${i===p}">
      ${icon(n?'printer':'game')}${p.name}</button>`).join('');
  const own = state.own.length ? `<button data-item="${state.own[0].id}" aria-pressed="${!!i.own}">My items (${state.own.length})</button>` : '';
  return `<section class="card evidence" aria-label="Item evidence">
    ${i.own?'':`<div class="switch">${buttons}${own}</div>`}
    ${i.own ? myItem(i) : `
    <div class="product">
      <div class="art ${i.id}"><img src="./art/${i.id}.svg" alt=""></div>
      <div><h2>${i.name}</h2><p>${i.kind}</p><span class="sku">${icon('scan')} Staples SKU ${i.sku}</span></div>
    </div>
    <div class="prices">
      <div>${link(i.url,'Staples.ca')}<strong>${money(cents(i.price))}</strong><small>Online price</small></div>
      <div>${link(i.compareUrl,i.id==='printer'?'Google Shopping':'Amazon.ca')}<strong>${money(cents(i.ask))}</strong>
        <small>${i.id==='printer'?'Amazon CA · ':''}Asking price</small></div>
    </div>
    <div class="gap row"><div><b>Listed price gap</b><small>Before costs · No verified sale</small></div>
      <strong>${form(i).match==='Reject'?'Excluded':money(cents(i.ask)-cents(i.price))}</strong></div>
    ${stock(i)}
    <div class="match">
      <div class="row"><h3>${icon('scan')}Model match</h3><span class="warning">Title only</span></div>
      <p>${i.check}</p>
      <div class="choices" role="group" aria-label="Model match">
        ${['Accept','Unsure','Reject'].map((m,n)=>`<button data-match="${m}" aria-pressed="${form(i).match===m}">${icon(['check','minus','close'][n])}${m}</button>`).join('')}
      </div>
      <details><summary>Comparison evidence</summary>
        <p>${compare(i)} · ${i.compareName} · CAD · ${samples.localDate}. No shared identifier verified.
        Your review affects the displayed gap only. Asking prices never populate resale estimates.</p>
      </details>
    </div>`}
    ${asks(i)}
  </section>`;
}

const retailer = i => i.source==='walmart'?'Walmart':i.source==='bestbuy'?'Best Buy':'Staples';
function onlineStatus(i) {
  return i.available===true?'In stock online':i.available===false?'Out of stock online':'Online availability unknown';
}
function onlineDetails(i) {
  return `<small>Walmart.ca · ${onlineStatus(i)} · No store counts or pickup checks</small>
    <small>${evidenceText([i.seller && 'Seller '+i.seller,i.availability,i.city && 'Site location '+i.city,i.sponsored && 'Sponsored'])}</small>
    <small>${i.clearance?'Clearance label reported':i.onPage?'From clearance page · Individual clearance unverified':'Clearance unverified'}</small>
    ${stockDetails(i)}`;
}
const evidenceText = parts => parts.filter(Boolean).map(esc).join(' · ');
function stockDetails(i) {
  const product = margin.safeLink(i.source,i.productLink);
  const store = margin.safeLink('store',i.storeLink);
  const model = evidenceText([i.brand,i.model,i.upc && 'UPC '+i.upc]);
  const location = evidenceText([i.storeName,i.address,i.province,i.distance!=null && i.distance+' km']);
  const regular = evidenceText([i.regular && (i.source==='walmart'?'Reference ':'Regular ')+money(cents(i.regular)),i.discount!=null && i.discount+'% off']);
  return `<small>${model}</small><small>${regular}</small><small>${location}</small>
    ${i.pickup?`<small>Pickup · ${esc(i.pickup)}</small>`:''}
    <small>Observed ${esc(i.date)}</small>
    <span class="destinations">${product?link(product,'Product'):''}${store?link(store,'Store'):''}</span>`;
}
function offerDetails(o) {
  const product = margin.safeLink(o.source,o.productLink);
  const details = evidenceText([o.merchant,o.ref && (o.source==='amazon'?'ASIN ':'Offer ')+o.ref,
    o.sponsored && 'Sponsored',o.condition,o.delivery]);
  return `<b>${esc(searches.catalog[o.source]?.name)} · CAD ${money(cents(o.price))}</b><br>${esc(o.name)}
    <small>Canada · ${esc(o.date)}</small><small>${details}</small>
    ${product?`<span class="destinations">${link(product,'View listing')}</span>`:''}`;
}
function revealOffer() {
  $('.ask-panel').scrollIntoView({block:'nearest'});
}
function asks(item) {
  const o = form(item).offer;
  return `<div class="ask-panel">
    <div class="row"><h3>${icon('search')} Canadian offers</h3>
      <button class="outline" data-act="compare">Compare asks</button></div>
    ${o?`<div class="quote">${offerDetails(o)}
      ${item.price?`<small><b>Listed gap ${money(cents(o.price)-cents(item.price))} CAD</b> · Before costs vs recorded online price</small>`:''}
      <small>Model match confirmed by you · ${link('https://console.apify.com/view/runs/'+encodeURIComponent(o.runId),'Apify run')}</small>
      <small>Dataset ${esc(o.datasetId)}${o.partial?' · Partial results possible':''}</small>
      <button data-act="unmatch">Remove comparison</button></div>`
      :'<small>Optional paid search · Amazon.ca or Google Shopping</small>'}
    <small>Asking prices don’t verify sales or change your estimate.</small>
  </div>`;
}

function stock(i) {
  return `<div class="stock">${icon('store')}<div><b>${esc(i.stores.join('  /  '))}</b>
    <small>Recorded stock only. Check availability and in-store price.</small></div></div>`;
}

function myItem(i) {
  return `<div class="own"><label>My items<select id="own">
      ${state.own.map(p=>`<option value="${p.id}" ${p===i?'selected':''}>${esc(p.name)} ${p.stores?' · '+retailer(p):''} ${p.stores? ' · '+esc(p.stores[0]):''}</option>`).join('')}
    </select></label>
    <h2>${esc(i.name)}</h2>
    ${i.source==='walmart'?`<p>Online offer · CAD ${money(cents(i.price))}</p>${onlineDetails(i)}`:i.stores ? `<p>${retailer(i)} SKU ${esc(i.sku || 'unavailable')} · ${i.source==='bestbuy'?'National online':'Online'} price ${money(cents(i.price))} CAD</p>${stock(i)}
      <div class="facts">${stockDetails(i)}</div>` : `<p>${esc(i.notes)}</p>`}
    <p>Check the exact model, condition and selling costs before relying on your estimate.</p>
    ${i.runId ? `<div class="quote">${link('https://console.apify.com/view/runs/'+encodeURIComponent(i.runId),'Run '+esc(i.runId))}
      <small>Dataset ${esc(i.datasetId)} · ${retailer(i)} ${i.source==='walmart'?'online offer':i.clearance?'clearance':'stock search'}${i.partial?' · Partial results possible':''}</small></div>` : ''}
    <button class="outline" data-act="remove">Remove item</button></div>`;
}

function field(key,label,value,placeholder='—',prefix='$') {
  return `<label>${label}<span class="input">${prefix}<input type="text" inputmode="${key==='quantity'?'numeric':'decimal'}"
    data-key="${key}" autocomplete="off" maxlength="18" placeholder="${placeholder}" value="${esc(value)}"></span></label>`;
}
function costs(fields,v,unit,prefix) {
  return `<div class="row expenses"><b>${unit}</b><button data-act="zero">Set blank costs to ${prefix}0</button></div>
    <div class="fields">${Object.entries(fields).map(([key,label])=>field(key,label,v[key],'—',prefix)).join('')}</div>`;
}
function localForm(i) {
  const v = form(i);
  return `<div class="fields first">${field('buy','Buy price',v.buy)}${field('sale','Expected resale',v.sale,'Your estimate')}</div>
    ${i.price ? '<small>Buy price starts at the online listing. Edit for checkout.</small>' : ''}
    ${costs(margin.expenses,v,'Costs per item','$')}
    <div class="target">${field('target','Target profit',v.target,'Your goal')}</div>`;
}

function suppliers(item) {
  return `<section class="card suppliers"><div class="row"><h2>Supplier offers</h2><span class="currency">CNY</span></div>
    <p>Listed ranges cover different variants. Choose an offer to price a specific SKU at the quantity above.</p>
    <div class="offer heading"><span>Offer</span><span>Listed range</span><span>Landed / unit</span></div>
    ${samples.offers.map(i=>`<button class="offer" data-item="${i.id}" aria-pressed="${item===i}">
      <span><b>${i.name}</b><small>${i.city} · ${i.variants.length} variants</small></span>
      <span>${yuan(cents(i.min))}–${money(cents(i.max),'')}</span>
      <b id="unit${i.id}"></b></button>`).join('')}
    <div class="note">${icon('info')}<span>Products differ. Confirm SKU, stock, order terms and freight before buying. No verified sales or quality checks.</span></div>
  </section>`;
}
function importForm(i) {
  const v = form(i), o = order(i);
  return `<div class="row source"><b>${i.name}</b>${link(i.url,'1688 · '+i.id)}</div>
    <label>SKU variant<select id="variant">
      ${i.variants.map((s,j)=>`<option value="${j}" ${o.sku===s?'selected':''}>${s.name} · ${s.price?yuan(cents(s.price)):'Quote needed'}</option>`).join('')}
    </select></label>
    <small>Minimum order ${i.moq} · Recorded stock ${o.sku.stock.toLocaleString('en-CA')}</small>
    ${o.sku.price===null ? field('quote','Unit quote · SKU price missing',v.quote,'Enter quote','¥') : ''}
    <div class="row subtotal"><b>Goods subtotal</b><b id="goods"></b></div>
    <small id="issue" role="status"></small>
    ${costs(margin.landed,v,'Costs per order','¥')}
    <div class="target">${field('rate','CAD per CNY · optional',state.rate,'FX rate','')}</div>`;
}

function result(label,value) {
  return `<div><span>${label}</span><strong>${value}</strong></div>`;
}
function refresh() {
  const i = current(), v = form(i);
  let body, help;
  if (sourcing()) {
    const o = order(i);
    for (const p of samples.offers) $('#unit'+p.id).textContent = yuan(order(p).unit);
    $('#goods').textContent = yuan(o.goods);
    $('#issue').textContent = o.issue;
    body = result('Order total · CNY',yuan(o.cash)) + result('Landed / unit',yuan(o.unit));
    help = o.cash===null ? 'Complete quantity, unit price and all order costs.'
      : !state.rate ? 'Enter an FX rate to see CAD estimates.' : o.cad===null ? 'Check your FX rate or order size.'
      : 'CAD ' + money(o.cad) + ' total · ' + money(o.unitCAD) + ' per unit';
  } else {
    const o = margin.local(v);
    body = result('Max buy price',o.ceiling < 0 ? 'No room' : money(o.ceiling)) + result('Est. net / item',money(o.net));
    help = o.costs===null || cents(v.sale)===null ? 'Enter resale and all costs to estimate your net.'
      : o.ceiling===null ? 'Enter target profit for your maximum buy price.'
      : o.ceiling<0 ? 'Even a free item falls '+money(-o.ceiling)+' short of target.'
      : o.net===null ? 'Enter a buy price for estimated net.'
      : 'Your estimates only · No verified sale';
  }
  let invalid = '';
  for (const input of document.querySelectorAll('[data-key]')) {
    const k = input.dataset.key, fx = k==='rate', qty = k==='quantity';
    const value = cents(input.value, fx?6:qty?0:2);
    const bad = qty ? (!value || !/^\d+$/.test(input.value)) :
      input.value!=='' && (value===null || ((fx || k==='quote') && !value));
    input.setAttribute('aria-invalid',String(bad));
    if (bad) invalid = qty ? 'Use a positive whole quantity.' : fx ? 'Enter a positive FX rate with up to six decimals.' :
      k==='quote' ? 'Enter a positive quote with up to two decimals.' :
      'Check highlighted amounts. Use nonnegative amounts up to 9,999,999.99 with two decimals.';
  }
  $('#results').innerHTML = body + '<small>'+(invalid || help)+'</small>';
  persist();
}

function dialog(title,content) {
  modal.innerHTML = `<div class="row"><h2 id="modalTitle">${title}</h2>
    <button aria-label="Close" data-act="close">${icon('close')}</button></div>${content}`;
  if (!modal.open) modal.showModal();
  modal.querySelector('input,select,button:last-child')?.focus();
}
function newItem() {
  dialog('Add your item',`<form id="manual">
    <label>Item name<input id="name" required maxlength="160" placeholder="Brand and model"></label>
    <label>Condition or notes (optional)<textarea id="notes" maxlength="500"></textarea></label>
    <p>Enter your purchase and resale estimates in CAD on the buying desk.</p>
    <button class="primary full">Add to desk</button></form>`);
  $('#name').focus();
  $('#manual').onsubmit = e => {
    e.preventDefault();
    if ($('#name').value.trim()) add([{name:$('#name').value.trim(),notes:$('#notes').value.trim()}]);
    else $('#name').value = '';
  };
}
function add(entries) {
  const rows = entries.map(item=>({...item,id:'u'+crypto.getRandomValues(new Uint32Array(4)).join('-'),own:true}));
  state.view = 'local';
  state.own.unshift(...rows);
  state.local = rows[0].id;
  modal.close();
  render();
  window.scrollTo(0,0);
  toast(rows.length===1?'Item added':rows.length+' items added');
}
function upload() {
  dialog('Load store stock',`<p>Choose a Staples Canada or Best Buy Canada Store Stock export. Missing an earlier list? Download that run’s dataset as JSON in Apify Console and open it here. Filtering your file is free.</p>
    <label>JSON array or CSV · Up to 5 MB<input type="file" accept=".json,.csv,application/json,text/csv" id="file"></label>
    <p id="report" role="status">Files stay on this device. Load up to 500 valid rows at once.</p>
    <button class="primary full" disabled id="load">Browse results</button>`);
  const file = $('#file'), report = $('#report'), load = $('#load');
  file.onchange = async () => {
    load.disabled = true;
    const selected = file.files[0];
    if (!selected) return;
    if (selected.size>5000000) { report.textContent='File exceeds 5 MB.'; return; }
    file.disabled = true;
    try {
      const raw = await selected.text();
      const rows = /\.csv$/i.test(selected.name) ? margin.readCSV(raw) : JSON.parse(raw);
      if (!Array.isArray(rows)) throw Error();
      const valid = rows.map(row=>row?.priceScope==='national_online'?margin.bestbuy(row):margin.staples(row)).filter(Boolean);
      report.textContent = valid.length+' valid CAD rows · '+(rows.length-valid.length)+' incomplete or unsupported rows skipped.';
      if (!valid.length) report.textContent += ' Check CAD currency, online sale price, date and stock fields.';
      else if (valid.length>500) report.textContent += ' Choose a smaller export.';
      else { load.disabled = false; load.onclick = () => finder.replace(valid,'file'); }
    } catch { report.textContent = 'Choose a valid JSON array or CSV of store rows.'; }
    finally { file.disabled = false; }
  };
}

const decimal = n => n===null ? null : n/100;
function exportRow(id) {
  const i = find(id), v = form(i);
  const base = { item:i.name, source:i.variants?'1688':(i.source || i.sku)?retailer(i)+' Canada':'Manual',
    observed:i.variants?samples.offerDate:i.own?i.date:samples.localDate, url:i.url || margin.safeLink(i.source,i.productLink),
    currency:i.variants?'CNY':'CAD', verified_sale:'No' };
  if (i.variants) {
    const o = order(i);
    return { ...base, offer:id, variant:o.sku.name, moq:i.moq, stock:o.sku.stock,
      quantity:o.qty, unit_cny:decimal(o.price), basis:o.sku.price?'Listed SKU':'Manual quote',
      goods_cny:decimal(o.goods), freight_cny:v.freight, agent_cny:v.agent, duty_tax_cny:v.duty,
      other_cny:v.other, total_cny:decimal(o.cash), landed_unit_cny:decimal(o.unit),
      cad_per_cny:state.rate, total_cad:decimal(o.cad), landed_unit_cad:decimal(o.unitCAD),
      checks:o.issue || 'Verify exact variant, quantity, stock, price and all order costs' };
  }
  const o = margin.local(v);
  const ask = v.offer;
  return { ...base, brand:i.brand, model:i.model, upc:i.upc, price_scope:i.scope, regular_cad:i.regular,
    seller:i.seller, online_availability:i.source==='walmart'?onlineStatus(i):'',
    discount_pct:i.discount, store_id:i.storeId, store_name:i.storeName, store_address:i.address,
    store_url:margin.safeLink('store',i.storeLink), distance_km:i.distance, pickup:i.pickup, units:i.units,
    confirmed_source:ask && searches.catalog[ask.source]?.name, confirmed_title:ask?.name,
    confirmed_ask_cad:ask?.price, confirmed_observed:ask?.date, confirmed_region:ask?'Canada':'',
    confirmed_url:ask && margin.safeLink(ask.source,ask.productLink), comparison_run:ask?.runId,
    comparison_dataset:ask?.datasetId, comparison_merchant:ask?.merchant,
    run_id:i.runId, dataset_id:i.datasetId, coverage:i.runId?(i.partial?'Potentially partial':'Limited search'):'',
    city:i.city ?? (i.own?'':'London, Ontario'), sku:i.sku, stores:i.stores?.join(' / '),
    online_cad:i.price, comparison:i.ask?compare(i):'', ask_cad:i.ask, comparison_url:i.compareUrl,
    title_match_review:i.ask?v.match:'', buy_cad:v.buy, expected_cad:v.sale, fees_cad:v.fees,
    shipping_cad:v.shipping, tax_cad:v.tax, travel_cad:v.travel, returns_cad:v.returns, other_cad:v.other,
    target_cad:v.target, max_buy_cad:o.ceiling<0?null:decimal(o.ceiling), net_cad:decimal(o.net), notes:i.notes,
    checks:[i.check,'Verify stock, condition and checkout price.',o.ceiling<0?'Target unreachable.':''].filter(Boolean).join(' ') };
}
function shortlist() {
  dialog('Shortlist',state.saved.length ? `<p>Tracks your latest edits and the current order quantity.</p>
    ${state.saved.map(id=>{
      const i = find(id), o = i.variants ? order(i) : margin.local(form(i));
      return `<div class="row listed"><button data-open="${id}"><b>${esc(i.name)}</b>
        <small>${i.variants?o.sku.name+' · '+yuan(o.unit)+' / unit': 'Max buy · CAD '+(o.ceiling<0?'No room':money(o.ceiling))}</small></button>
        <button data-drop="${id}" aria-label="Remove from shortlist">${icon('close')}</button></div>`;
    }).join('')}
    <button class="primary full" data-act="export">${icon('download')}Export CSV</button>`
    : '<p>Use “Add to shortlist” below a calculator to save items and export your estimates.</p>');
}
function download() {
  const csv = margin.csv(state.saved.map(exportRow));
  const url = URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'open-margin.csv';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}

function drop(id) { state.saved = state.saved.filter(k=>k!==id); }
function about() {
  dialog('Data &amp; privacy',`<p>The sample Staples Canada store counts and online prices were recorded on November 7, 2026 in London, Ontario. Amazon.ca and Google Shopping are title leads only. External links open current sites.</p>
  <p>1688 offers were recorded on November 22, 2026. Order expenses are in CNY. The same quantity and optional CAD exchange rate apply to all offers. Each quantity and SKU has its own order costs.</p>
  <p>Local store searches send your postal code to Apify for Staples or Best Buy. Walmart searches are online only. The latest list keeps basic product and public store details in this tab until cleared. Confirmed comparisons send only the product query to the selected actors. Apify retains the run and results. The token stays in memory for that search. The samples and file imports need no token.</p>
  <p>Desk entries and shortlists stay in this browser when storage is available. Use a private device. Opt-in saved searches include your postal code, search terms and observed local prices and units. Clearing the desk removes them along with your items, comparisons, shortlist and estimates.</p>
  <button class="outline" data-act="clear">Clear desk…</button>`);
}
function confirmDelete(all) {
  dialog(all?'Clear this desk?':'Remove this item?',`<p>${all?'All personal entries, saved searches, comparisons and estimates will be removed.':'This item and its saved estimates will be removed.'}</p>
    <button class="primary full" data-act="${all?'reset':'delete'}">Confirm removal</button>`);
}
document.addEventListener('click',e=>{
  const btn = e.target.closest('button');
  if (!btn || btn.id==='resume' || btn.closest('#welcome,form,#comparison') || e.composedPath().includes($('#lookup'))) return;
  const { act, view, item, match, open, drop:remove } = btn.dataset;
  if (!act && !view && !item && !match && !open && !remove) return;
  const i = current(), v = form(i);
  if (view) state.view = view;
  if (item) state[state.view] = item;
  if (match) v.match = match;
  if (open) {
    modal.close();
    state.view = find(open).variants ? 'sourcing' : 'local';
    state[state.view] = open;
  }
  if (remove) { drop(remove); render(); return shortlist(); }
  switch (act) {
    case 'close': return modal.close();
    case 'add': return newItem();
    case 'upload': return upload();
    case 'compare': return clearance.compareItem(i);
    case 'unmatch': delete v.offer; render(); return revealOffer();
    case 'history': return clearance.history();
    case 'desk': return render();
    case 'last': return finder.open();
    case 'sample': return finder.demo();
    case 'home':
    case 'search': return clearance.open();
    case 'list': return shortlist();
    case 'export': return download();
    case 'about': return about();
    case 'clear': return confirmDelete(true);
    case 'remove': return confirmDelete(false);
    case 'reset':
      finder.clear();
      if (!savedSearches.remove()) toast('Check browser storage to clear saved searches.');
      state = initial(); modal.close(); break;
    case 'delete':
      drop(i.id);
      state.own = state.own.filter(p=>p!==i);
      delete state.forms[i.id];
      state.local = state.own[0]?.id ?? 'controller';
      modal.close();
      break;
    case 'save':
      if (bookmarked(i)) { drop(i.id); toast('Removed from shortlist'); }
      else { state.saved.push(i.id); toast('Added to shortlist'); }
      break;
    case 'zero':
      for (const k of Object.keys(sourcing()?margin.landed:margin.expenses)) if (!v[k]) v[k]='0';
      break;
  }
  render();
  if (open || view) window.scrollTo(0,0);
  if (item && sourcing() && matchMedia('(max-width: 840px)').matches) $('.calculator').scrollIntoView();
  if (btn.matches('[data-match],[data-item],[data-view],[data-act="save"],[data-act="zero"]')) {
    const key = Object.keys(btn.dataset)[0];
    document.querySelector(`[data-${key}="${btn.dataset[key]}"]`)?.focus({preventScroll:true});
  }
});
document.addEventListener('change',e=>{
  if (e.target.id==='own') state.local = e.target.value;
  else if (e.target.id==='variant') {
    state.forms[current().id] = Number(e.target.value);
  } else return;
  render();
  $('#'+e.target.id).focus({preventScroll:true});
});
document.addEventListener('input',e=>{
  const k = e.target.dataset.key;
  if (!k) return;
  if (k==='quantity' || k==='rate') {
    state[k] = e.target.value;
    if (k==='quantity') {
      const values = form(current());
      document.querySelectorAll('.calculator input:not([data-key="rate"])').forEach(el=>{
        el.value = values[el.dataset.key] ?? '';
      });
    }
  } else form(current())[k] = e.target.value;
  refresh();
});

if (location.protocol !== 'file:' && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(()=>toast('Offline reload unavailable'));
}
