'use strict';

// Only a reduced, revalidated projection can survive a reload in this tab.
// Never serialize a job, response, location form, private link or run/dataset ID.
const finder = (() => {
  const key = 'open-margin.last.v1';
  const sources = ['staples','bestbuy','walmart'];
  const label = k=>searches.catalog[k].name;
  const sample = {kind:'demo',date:samples.localDate,items:samples.local.map((p,n)=>({
    ...p,source:'staples',city:'London, Ontario',date:samples.localDate,clearance:true,
    brand:n?'HP':'Razer',productLink:p.url,units:n?5:1
  }))};
  let latest, currentList;
  const clean = (v,max=160) => typeof v==='string' && v.length<=max
    && !/apify_api_|https?:\/\/|[a-z]\d[a-z][ -]?\d[a-z]\d/i.test(v) ? v : '';
  const number = (v,max) => typeof v==='number' && v>=0 && v<=max ? v : null;
  const date = v=>typeof v==='string' && /^\d{4}-\d\d-\d\d(?:T[\d:.+-]+Z?)?$/.test(v) && Number.isFinite(Date.parse(v));
  function project(i) {
    if (!sources.includes(i?.source) || !clean(i.name,600) || !date(i.date)
        || typeof i.price!=='string' || !cents(i.price)) return null;
    const online = i.source==='walmart';
    const sku = typeof i.sku==='string' && /^[A-Za-z0-9-]{1,32}$/.test(i.sku) ? i.sku : '';
    const common = {source:i.source,name:i.name,sku,brand:clean(i.brand),date:i.date,price:i.price,
      city:clean(i.city,100),regular:typeof i.regular==='string' && cents(i.regular)?i.regular:null,
      clearance:i.clearance===true,discount:number(i.discount,100),partial:i.partial===true,restored:true};
    if (online) return {...common,scope:'online_listing',seller:clean(i.seller),onPage:i.onPage===true,
      available:typeof i.available==='boolean'?i.available:null,sponsored:i.sponsored===true};
    if (!Number.isSafeInteger(i.units) || i.units<0) return null;
    const storeId = typeof i.storeId==='string' && /^\d{1,10}$/.test(i.storeId) ? i.storeId : '';
    return {...common,storeId,model:clean(i.model),units:i.units,distance:number(i.distance,500),
      scope:i.source==='bestbuy'?'national_online':'retailer_online',
      stores:[(storeId?'Store '+storeId+' · ':'')+i.units+(i.units===1?' unit':' units')]};
  }
  try {
    const last = JSON.parse(sessionStorage.getItem(key));
    if (['file','search'].includes(last?.kind) && date(last.date) && Array.isArray(last.items)) {
      const items = last.items.slice(0,500).map(project).filter(Boolean);
      if (items.length) latest = {kind:last.kind,date:last.date,items,restored:true,limited:last.limited===true};
    }
  } catch { /* A tab without storage can still browse in memory. */ }

  function clear() {
    latest = currentList = undefined;
    try { sessionStorage.removeItem(key); } catch { toast('Check browser settings to clear tab storage.'); }
    markDesk();
  }
  function markDesk() {
    try { sessionStorage.removeItem(key+'.open'); } catch {}
  }
  function resume() {
    try { if (latest && sessionStorage.getItem(key+'.open')) { open(latest); return true; } }
    catch {}
    return false;
  }
  function replace(items,kind,receipt='',limited=false,notes=[]) {
    latest = {items,kind,receipt,limited,notes,date:new Date().toISOString()};
    try {
      sessionStorage.removeItem(key);
      const compact = items.map(project).filter(Boolean);
      if (compact.length!==items.length) latest.memory = true;
      else sessionStorage.setItem(key,JSON.stringify({items:compact,kind,date:latest.date,limited}));
    } catch { latest.memory = true; }
    open(latest);
  }

  function links() {
    const back = currentList===sample;
    return (back?`<button data-act="sample">‹ Back to demo results</button>`:'') +
      (latest?`<button data-act="last">${back?'View last results':'‹ Back to results'} (${latest.items.length}) · Free</button>`:'');
  }
  function lastButton() {
    return latest?`<button id="last" class="outline full">View last results (${latest.items.length}) · Free</button>`:'';
  }
  function open(list=latest) {
    if (!list) return clearance.open();
    modal.close();
    currentList = list;
    const demo = list===sample, rows = list.items;
    const keys = sources.filter(k=>rows.some(i=>i.source===k));
    const hasStores = keys.some(k=>k!=='walmart');
    try {
      if (demo) markDesk();
      else sessionStorage.setItem(key+'.open','1');
    } catch {}
    document.body.classList.remove('welcome');
    $('#top').innerHTML = `<button class="brand" data-act="home"><img src="./art/mark.svg" alt="">Open Margin</button>
      <button data-act="desk">${hasDesk?'Resume desk':'Sample desk'} ${icon('arrow')}</button>`;
    $('#desk').innerHTML = `<section id="finder">
      <div class="page-title"><div><h1>${demo?'London clearance':list.kind==='file'?'Imported results':'Search results'}</h1>
        <div class="meta">${icon('date')}${demo?'Nov 7, 2026 · London, ON · Demo':esc(new Date(list.date).toLocaleString())}
          ${list.limited?'<span class="warning">Partial coverage</span>':''}</div></div>
        <div class="actions">
          ${demo && latest?'<button data-act="last">View last results · Free</button>':''}
          <button data-act="search" class="primary">${icon('search')}New search · Review cost</button>
        </div>
      </div>
      <p>${demo?'Explore dated examples. Open an item to check the stores or try the optional margin calculator.':
        'Filter and open these results for free. Check prices and availability with the retailer.'}</p>
      ${list.restored?'<small class="caution">Restored from this tab. Addresses, links and private run details were omitted.</small>':''}
      ${list.memory?'<small class="caution">Memory only. This list will disappear on reload.</small>':''}
      ${list.receipt || ''}
      <div class="filters card">
        <label>Filter this list · Free<input id="filter" type="search" placeholder="Item, brand or SKU" autocomplete="off"></label>
        <label>Retailer<select id="retailer"><option value="">All retailers</option>
          ${keys.map(k=>`<option value="filter-${k}">${label(k)}${k==='walmart'?' online':''}</option>`).join('')}</select></label>
        <label>Availability<select id="stock"><option value="">All offers</option>${hasStores?'<option value="store">In store</option><option value="multi">2+ at a store</option>':''}
          ${keys.includes('walmart')?'<option value="online">Online in stock</option>':''}</select></label>
      </div>
      <div class="row selection"><b id="shown" role="status"></b><button id="reset-filter">Reset filters</button></div>
      <div id="matches"></div>
      ${demo?'':`<div class="row batch"><button id="all">Select visible</button>
        <button class="outline" disabled id="accept">Add selected to desk</button></div>`}
      <footer><button data-act="upload">${icon('upload')} Load JSON / CSV</button>
        <button data-act="history">Saved searches</button>
        ${demo?'':'<button id="forget-results">Clear last results</button>'}</footer>
    </section>`;
    window.scrollTo(0,0);
    const selected = new Set();
    const all = $('#all'), accept = $('#accept');
    let visible;
    function count() {
      if (demo) return;
      all.disabled = !visible.length;
      all.textContent = visible.length && visible.every(i=>selected.has(i)) ? 'Deselect visible':'Select visible';
      accept.disabled = !selected.size;
      accept.textContent = selected.size ? 'Add to desk ('+selected.size+')':'Add selected to desk';
    }
    function filter() {
      const term = $('#filter').value.toLowerCase().trim(), shop = $('#retailer').value, stock = $('#stock').value;
      visible = rows.filter(i=>(!shop || 'filter-'+i.source===shop)
        && [i.name,i.brand,i.sku,i.model,i.kind,i.storeId].join(' ').toLowerCase().includes(term)
        && (!stock || (stock==='online' ? i.available===true : i.units>=(stock==='multi'?2:1))));
      $('#shown').textContent = visible.length+' of '+rows.length+' results · CAD';
      $('#matches').innerHTML = visible.map(i=>card(i,selected.has(i),demo,list.notes?.[rows.indexOf(i)])).join('') ||
        '<p>No matches in this list. Reset filters to see all results for free.</p>';
      $('#matches').querySelectorAll('article').forEach((el,n)=>{
        const i = visible[n];
        const check = el.querySelector('input');
        if (check) check.onchange = ()=>{ check.checked ? selected.add(i) : selected.delete(i); count(); };
        el.querySelector('[data-inspect]').onclick = ()=>{
          if (demo) { state.view='local'; state.local=i.id; render(); window.scrollTo(0,0); }
          else add([i]);
        };
        el.querySelector('[data-back]').onclick = ()=>{ el.querySelector('details').open=false; el.querySelector('summary').focus(); };
      });
      count();
    }
    $('#filter').oninput = $('#retailer').onchange = $('#stock').onchange = filter;
    $('#reset-filter').onclick = ()=>{ $('#filter').value=$('#retailer').value=$('#stock').value=''; filter(); };
    if (!demo) {
      all.onclick = ()=>{
        const remove = visible.every(i=>selected.has(i));
        visible.forEach(i=>remove ? selected.delete(i) : selected.add(i));
        filter();
      };
      accept.onclick = ()=>{ if (selected.size) add([...selected]); };
      $('#forget-results').onclick = ()=>{ clear(); clearance.open(); };
    }
    filter();
  }
  function card(i,checked,demo,note) {
    const online = i.source==='walmart';
    const availability = online ? onlineStatus(i) : i.stores.join(' / ');
    return `<article class="card">
      <details><summary>
        ${demo?`<img src="./art/${i.id}.svg" alt="">`:''}
        <span class="item-copy"><small>${label(i.source)} · ${online?'Online offers only':esc(i.city)}
          ${i.distance!=null?' · '+i.distance+' km':''}</small>
          <b>${esc(i.name)}</b><small>${esc(availability)}${i.sku?' · '+(online?'Item ':'SKU ')+esc(i.sku):''}</small></span>
        <span class="cost">${money(cents(i.price))}<small>Online price</small></span>${icon('arrow')}
      </summary>
      <div class="more">
        ${online?onlineDetails(i):stockDetails(i)}
        ${note || ''}
        <div class="row"><button data-back>‹ Back to results</button>
        <button class="outline" data-inspect>${icon('calc')}${demo?'Try calculator':'Add to desk & calculate'}</button></div>
      </div></details>
      ${demo?'':`<label><input type="checkbox" value="${currentList.items.indexOf(i)}" ${checked?'checked':''}> Select for desk</label>`}
    </article>`;
  }
  return {open,replace,clear,links,lastButton,resume,markDesk,demo:()=>open(sample),has:()=>!!latest};
})();
