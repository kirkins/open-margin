'use strict';

// Isolate the paid flow from desk persistence. The credential exists only in
// the password field, then in the pending request chain until it settles.
const clearance = (() => {
  const panel = $('#lookup');
  const api = searches;
  const available = isSecureContext && location.protocol!=='file:' && AbortSignal.any && AbortSignal.timeout;
  const consoleRuns = 'https://console.apify.com/actors/runs';
  const runLink = id => id ? link('https://console.apify.com/view/runs/'+id,'Run '+esc(id)) : link(consoleRuns,'Check Apify runs');
  let active;

  function clearField() {
    const field = $('#access');
    if (field) {
      field.value = '';
      $('#erase').hidden = true;
    }
  }
  function close() {
    clearField();
    active?.controller.abort();
    active = undefined;
    panel.close();
    panel.replaceChildren();
  }
  panel.oncancel = e => { e.preventDefault(); active ? stop() : close(); };
  window.addEventListener('pagehide',()=>{ close(); closeComparison(); });
  window.addEventListener('pageshow',clearField);
  function closeComparison() {
    if (modal.id!=='comparison') return;
    clearField();
    modal.close();
    modal.removeAttribute('id');
    modal.replaceChildren();
  }

  function show(title,body) {
    panel.innerHTML = `<div class="row"><h2 id="lookupTitle" tabindex="-1">${title}</h2>
      <button id="dismiss" aria-label="Close">${icon('close')}</button></div>${body}`;
    $('#dismiss').onclick = close;
    if (!panel.open) panel.showModal();
    panel.scrollTop = 0;
    $('#lookupTitle').focus({preventScroll:true});
  }

  function desk() {
    clearField();
    render();
    window.scrollTo(0,0);
  }

  function sources(keys,chosen) {
    return `<div class="sources" role="group" aria-label="Search sources">
      ${keys.map(key=>{
        const {name,cost} = api.catalog[key];
        return `<label><input type="checkbox" name="source" value="${key}" ${chosen.includes(key)?'checked':''}>
          <span>${name}${key==='walmart'?' · Online only':''}<small>US$${api.usd(cost)} cap</small></span></label>`;
      }).join('')}</div>`;
  }
  function tokenBox() {
    return `<div class="token-row">
        <label for="access">Apify API token</label><button id="erase" hidden>Clear token</button>
        <div class="secret">${icon('key')}<input id="access" type="password" placeholder="Paste your scoped token" autocomplete="off"
          autocapitalize="none" spellcheck="false" aria-describedby="memory"></div>
      </div>
      <small id="memory">Memory only · Sent to Apify after consent. Use a trusted copy.</small>
      <details class="guide"><summary>Sign up or get a limited Apify token</summary>
        <ol>
          <li>Need an account? <a href="https://apify.com/sign-up?fpr=automatic&amp;fp_sid=open-margin" rel="sponsored noopener noreferrer" target="_blank">Sign up for Apify ${icon('external')}</a>. This referral may earn us a commission.</li>
          <li>In ${link('https://console.apify.com/settings/integrations','Apify Console')}, open <b>Settings → API &amp; Integrations</b> and choose <b>Create a new token</b>.</li>
          <li>Turn on ${link('https://docs.apify.com/account/api-tokens/limited-permissions','Limit token permissions')}. Grant <b>Run</b> only for <b id="permissions"></b>. Choose <b>Restricted access</b> under Running Actors.</li>
          <li>Enable <b>Allow this token to access default run storages</b>. This grants read and write access. Create and copy the token. Revoke it after use.</li>
        </ol>
        <button id="to-field">Back to token field</button>
      </details>`;
  }
  const reviewControls = `<small id="location-error" role="alert"></small>
    <button class="primary full" id="review">${icon('search')}Review search cost</button>
    <small class="price-note" aria-live="polite"></small>`;

  function setup(saved) {
    close();
    document.body.classList.add('welcome');
    $('#top').innerHTML = `
      <div class="brand"><img src="./art/mark.svg" alt="">Open Margin</div>
      <button id="resume">${hasDesk?'Resume desk':'Sample desk'} ${icon('arrow')}</button>`;
    $('#desk').innerHTML = `<section id="welcome" class="card" aria-labelledby="intro">
      <div class="row"><div class="shop">${icon('store')} Canada</div>
        <button id="saved">${icon('bookmark')} Saved searches</button></div>
      <h1 id="intro">Find stock near you</h1>
      <p>Check store quantities and online prices before you make the trip.</p>
      ${finder.lastButton()}
      <div class="switch" id="modes"><button id="browse" aria-pressed="true">Browse clearance</button>
        <button id="find" aria-pressed="false">Find an item</button></div>
      <div id="specific" hidden><div class="location"><label>Search by<select id="by"><option value="keywords">Keywords</option>
        <option value="sku">Store SKU</option></select></label>
        <label>Product<input id="term" maxlength="120" autocomplete="off" placeholder="School glue"></label></div>
        <small id="coverage"></small></div>
      ${sources(['staples','bestbuy','walmart'],saved?.sources || ['staples'])}
      <small id="online-note"></small>
      <div class="location" id="where">
        <label>Canadian postal code<input id="postal" autocomplete="off" spellcheck="false" placeholder="M5V 3L9" maxlength="10"></label>
        <label>Radius<select id="radius"><option value="10">10 km</option><option value="25" selected>25 km</option><option value="50">50 km</option></select></label>
      </div>
      ${tokenBox()}${reviewControls}
      <div class="divider">or</div>
      <button id="demo">
        <img src="./art/controller.svg" alt="">
        <span><b>Try demo · London, ON</b><small>Nov 7, 2026 · No token needed</small></span>${icon('arrow')}
      </button>
      <button id="load-old">${icon('upload')}Load JSON / CSV · Free</button>
    </section>`;
    window.scrollTo(0,0);
    $('#resume').onclick = () => desk();
    $('#demo').onclick = () => { clearField(); finder.demo(); };
    if ($('#last')) $('#last').onclick = () => { clearField(); finder.open(); };
    $('#load-old').onclick = () => { clearField(); upload(); };
    $('#saved').onclick = history;
    if (saved) {
      $('#postal').value = saved.postalCode;
      $('#radius').value = saved.radiusKm;
      if (saved.mode!=='clearance') {
        $('#by').value = saved.mode;
        $('#term').value = saved.query;
        $('#specific').hidden = false;
      }
    }
    bind();
  }

  function compareItem(item) {
    modal.id = 'comparison';
    dialog('Compare asking prices',`
      <p>${esc(item.name)} · Canada · CAD</p>
      <label>Product keywords<input id="query" autocomplete="off" maxlength="120"></label>
      <small>Use the exact model. Only these keywords go to your selected sources via Apify.</small>
      ${sources(['amazon','google'],['amazon'])}
      ${tokenBox()}${reviewControls}`);
    $('#query').value = (item.model ? [item.brand,item.model].join(' ') : item.name).trim().slice(0,120);
    modal.querySelector('[data-act=close]').onclick = closeComparison;
    modal.oncancel = e=>{ if (modal.id==='comparison') { e.preventDefault(); closeComparison(); } };
    bind(item);
  }

  function bind(item) {
    const field = $('#access'), keyword = item ? $('#query') : $('#postal'), error = $('#location-error');
    const reviewButton = $('#review');
    const boxes = [...document.querySelectorAll('[name=source]')];
    const keys = () => boxes.filter(b=>b.checked).map(b=>b.value);
    const mode = ()=>item || $('#specific').hidden ? 'clearance' : $('#by').value;
    if (!item) {
      $('#browse').onclick = $('#find').onclick = e=>{
        $('#specific').hidden = e.currentTarget.id==='browse';
        updated();
        if (!$('#specific').hidden) $('#term').focus();
      };
      $('#by').onchange = updated;
      $('#term').oninput = ()=>{ error.textContent=''; };
    }
    if (!available) {
      $('.guide').remove();
      $('#memory').textContent = 'Live search requires HTTPS or localhost in a current browser.';
      for (const el of [field,keyword,reviewButton,...boxes]) el.disabled = true;
      return;
    }
    $('#to-field').onclick = () => { $('.guide').open = false; field.focus(); };
    function updated() {
      $('#erase').hidden = !field.value;
      error.textContent = '';
      if (!item) {
        const sku = mode()==='sku';
        $('#browse').setAttribute('aria-pressed',mode()==='clearance');
        $('#find').setAttribute('aria-pressed',mode()!=='clearance');
        $('#coverage').textContent = sku ? 'Choose one retailer. Staples uses 3–12 digits. Best Buy uses 6–10 digits with an optional leading letter.' :
          'Includes regular prices. Local stores show positive stock only.';
        $('#term').placeholder = sku?'Retailer SKU':'School glue';
        const walmart = boxes.find(b=>b.value==='walmart');
        if (sku) walmart.checked = false;
        walmart.disabled = sku || !available;
        const local = keys().some(k=>k!=='walmart');
        $('#where').hidden = !local;
        $('#online-note').textContent = sku ? 'Walmart supports online keyword searches only for specific items.' :
          walmart.checked ? 'Walmart.ca chooses its location. Online offers only, no nearby units or pickup. Check individual clearance labels.' : '';
      }
      const selected = keys(), {cap,percent} = api.quote(selected);
      reviewButton.disabled = !available || !selected.length;
      $('#permissions').textContent = selected.map(k=>api.catalog[k].actor).join(' and ') || 'the actors you select above';
      $('.price-note').textContent = selected.length
        ? `US$${cap} · ${percent}% of US$5 Free · Reads extra`
        : 'Choose at least one source.';
    }
    field.oninput = keyword.oninput = updated;
    boxes.forEach(box=>box.onchange=updated);
    updated();
    $('#erase').onclick = () => { clearField(); field.focus(); };
    keyword.onkeydown = e => { if (e.key==='Enter') reviewButton.click(); };
    reviewButton.onclick = () => {
      const local = !item && keys().some(k=>k!=='walmart');
      const location = local ? api.plan(keyword.value,Number($('#radius').value)) : {};
      const query = item ? keyword.value.trim() : mode()==='clearance' ? '' : $('#term').value.trim();
      const values = location && {...location,mode:mode(),query};
      if (!values) {
        error.textContent = 'Enter a Canadian postal code such as M5V 3L9.';
        keyword.focus();
      } else if ((item || mode()!=='clearance') && !api.terms(query)) {
        error.textContent = 'Enter a product name or SKU. Leave out links and private information.';
      } else if (mode()==='sku' && (keys().length!==1 || !api.validSku(keys()[0],query))) {
        error.textContent = 'Choose one retailer and use its SKU format.';
      } else if (!validToken()) {
        error.textContent = 'Enter a scoped token or try the demo without one.';
        field.focus();
      } else if (!navigator.onLine) {
        error.textContent = 'You appear to be offline. Try the demo or reconnect to search.';
      } else {
        const selected = keys();
        try {
          if (!selected.length || query.includes(field.value.trim())) throw Error();
          const specs = selected.map(k=>api.prepare(k,values));
          review(specs,item,local ? savedSearches.area(values,selected) : null,values);
        } catch { error.textContent = 'Check your search. Use only product keywords for comparisons.'; }
      }
    };
  }

  function validToken() {
    return /^[!-~]+$/.test($('#access')?.value.trim() || '');
  }

  function review(specs,item,area,values) {
    const {cap,percent} = api.quote(specs.map(s=>s.key));
    const count = specs.length;
    const label = ['','one run','two runs','three runs'][count];
    const existing = area && savedSearches.list().some(s=>s.id===area.id);
    const heading = [area ? area.postalCode+' · '+area.radiusKm+' km' : 'Canada',
      values.query || 'Browse clearance'].map(esc).join(' · ');
    const walmart = specs.some(s=>s.key==='walmart');
    show('Review search cost',`
      <div class="source-strip">${icon(area?'pin':'search')}<b>${heading}</b><button id="edit">Edit</button></div>
      <p>${item?'One keyword search per source for this item only. Asking prices cannot establish a match or a sale.':''}
        ${area?`Postal code shared with selected local retailers. Up to five stores each, ${values.mode==='sku'?'one SKU':'up to 40 products'}. Best Buy checks regular stores only.`:''}
        ${walmart?'Walmart.ca · One page of online offers only. No postal code, local quantities or product detail requests.':''}
        Apify retains inputs and results. Selected sources receive your search terms.</p>
      <div class="quote">
        <div class="row"><b>Combined run cap</b><strong>US$${cap}</strong></div>
        <small>${percent}% of the US$5 Free monthly reference at full limits. Rates as of Dec 12, 2026 can change. Check your balance separately.</small>
        ${specs.map(({source:s})=>`<div class="rate">
          <div class="row">${link('https://apify.com/'+s.actor+'/pricing',s.name+' rates')}<b>US$${api.usd(s.cost)} cap</b></div>
          <small>US$${api.usd(s.base)} per start, even if empty + up to ${s.limit} rows × US$${api.usd(s.row)}</small>
        </div>`).join('')}
      </div>
      <p><b>Extra charges</b> · Apify bills one dataset read per successful run separately, outside these caps. We earn from paid use of these actors.</p>
      <details><summary>Exact requests to Apify</summary>
        ${specs.map(({source,input})=>`<pre>POST https://api.apify.com/v2${esc(source.start)}\n\n${esc(JSON.stringify(input,null,2))}</pre>`).join('')}
        <small>Then status checks and one dataset read per success. No automatic retries.</small>
      </details>
      ${area?`<label class="consent remember"><input id="remember" type="checkbox" ${existing?'checked':''}>
        <span>${existing?'Update saved search':'Save this search'} on this device<small>Keep postal code, radius, terms, sources and local store observations for manual comparisons. No token or schedule.</small></span></label>`:''}
      <label class="consent"><input id="consent" type="checkbox">I authorize ${label} on my account and separate dataset charges.</label>
      <button class="primary full" id="start" disabled>Start ${label} · US$${cap} cap</button>`);
    const confirm = $('#consent'), start = $('#start');
    const validate = () => { start.disabled = !confirm.checked || !validToken(); };
    confirm.onchange = validate;
    $('#edit').onclick = () => { close(); $(item?'#query':area?'#postal':'#review').focus(); };
    start.onclick = () => {
      validate();
      if (active || start.disabled) return;
      start.disabled = true;
      execute(specs,$('#access').value.trim(),item,$('#remember')?.checked ? area : null);
    };
  }

  function stop() {
    const {controller,jobs,item,save} = active;
    controller.abort();
    active = undefined;
    results(jobs,item,save,true);
  }

  async function execute(specs,token,item,save) {
    if (item) closeComparison();
    else clearField();
    const controller = new AbortController();
    const jobs = specs.map(spec=>({spec}));
    active = {controller,jobs,item,save};
    show('Searching Canada',`
      <div id="run-link">${jobs.map(({spec:s})=>`<div class="quote"><b>${s.source.name}</b>
        <small id="phase-${s.key}">Starting…</small><div id="run-${s.key}"></div></div>`).join('')}</div>
      <p>Stopping clears the token and ends browser requests. Submitted runs can continue and incur charges. Use Apify Console to abort them.</p>
      <button id="stop" class="outline full">Stop waiting &amp; clear token</button>`);
    $('#dismiss').onclick = $('#stop').onclick = stop;
    await Promise.all(jobs.map(async job=>{
      const progress = (message,id)=>{
        if (active?.controller!==controller) return;
        job.id = id;
        $('#phase-'+job.spec.key).textContent = message;
        $('#run-'+job.spec.key).innerHTML = runLink(id);
      };
      try {
        job.result = await api.run(job.spec,token,controller.signal,progress);
        progress('Results ready',job.id);
      } catch (error) {
        job.error = error instanceof api.SearchError ? error.message :
          'Apify did not respond as expected. Check your connection. The run may have started.';
        progress(job.error,job.id);
      }
    }));
    if (active?.controller!==controller) return;
    active = undefined;
    results(jobs,item,save,false);
  }

  function status({spec,id,result:r,error}) {
    const name = spec.source.name;
    if (!r) return `<div class="receipt">
      <div class="row"><b>${name}</b>${runLink(id)}</div>
      <small class="caution">${esc(error || 'Stopped waiting. A submitted run can continue. Abort it in Console if needed.')}</small>
    </div>`;
    return `<details class="receipt">
      <summary>${name} · ${r.items.length} eligible of ${r.received}${r.partial?' · Partial':''}</summary>
      <small>${r.duplicates} duplicate${r.duplicates===1?'':'s'} · ${r.skipped} excluded</small>
      <small>Dataset ${esc(r.dataset)} · ${runLink(id)}</small>
    </details>`;
  }
  function results(jobs,item,save,stopped) {
    const items = jobs.flatMap(({result:r})=>r?r.items.map(i=>({...i,runId:r.id,datasetId:r.dataset,partial:r.partial})):[]);
    const limited = jobs.some(j=>!j.result || j.result.partial);
    let summary = save ? '<p>Search not saved. No dataset was available.</p>' : '', records = new Map();
    if (save && jobs.some(job=>job.result && job.spec.key!=='walmart')) {
      const {entry,saved} = savedSearches.update(save,items.filter(i=>i.source!=='walmart'),limited);
      records = new Map(entry.rows.map(row=>[savedSearches.identity(row),row]));
      const absent = entry.rows.filter(r=>r.missing).length;
      summary = `<small class="history-note">${saved?'Saved locally.':'Could not save. Check storage or remove a saved search.'}
        ${absent?absent+' prior '+(absent===1?'match':'matches')+' absent. Current stock and prices unknown.':''}</small>`;
    }
    const title = stopped?'Stopped waiting':jobs.every(j=>!j.result)?'Search interrupted':
      !items.length?'No eligible rows':item?'Review asking prices':'Review store matches';
    const receipt = `${jobs.map(status).join('')}
      <small class="dataset">Token cleared · ${link(consoleRuns,'Check charges in Apify')}</small>
      ${limited && items.length?'<small class="caution">Partial coverage · Check source details for exclusions.</small>':''}
      ${summary}`;
    if (!items.length) {
      show(title,`${receipt}
        <p>This limited search cannot rule out other offers or stock. Previous results and desk items are unchanged. No automatic retries.</p>
        <button class="outline full" id="done">${item?'Return to desk':finder.has()?'Back to results · Free':'Return to search'}</button>`);
      $('#done').onclick = ()=>{ close(); if (!item && finder.has()) finder.open(); };
      return;
    }
    if (!item) {
      close();
      const notes = items.map(i=>{
        const record = records.get(savedSearches.identity(i));
        return record ? trend(record) : '';
      });
      finder.replace(items,'search',(stopped?'<b>Stopped waiting</b>':'')+receipt,limited,notes);
      return;
    }
    show(title,receipt+comparisonRows(items,item));
    const selected = () => panel.querySelector('#matches input:checked');
    $('#matches').onchange = () => { $('#accept').disabled = !selected(); };
    $('#accept').onclick = () => {
      if (!selected()) return;
      form(item).offer = items[selected().value];
      close();
      render();
      revealOffer();
    };
    $('#reject').onclick = close;
  }

  function comparisonRows(items,item) {
    return `<p>Compare <b>${esc(item.name)}</b> with the same model, condition and bundle. Asking prices give no evidence of demand or completed sales.</p>
      <div id="matches">${items.map((i,n)=>`<label><input type="radio" name="offer" value="${n}">
        <span>${offerDetails(i)}</span></label>`).join('')}</div>
      <small>Confirming replaces any saved comparison for this item. Your resale estimate stays unchanged.</small>
      <button class="primary full" id="accept" disabled>Confirm model match</button>
      <button class="full" id="reject">Discard these results</button>`;
  }

  function trend(row) {
    const prior = row.previous;
    if (row.missing) return '<small class="caution">Absent from latest results · Current price and units unknown</small>';
    if (row.stale) return '<small>No newer observation returned</small>';
    if (!prior) return '<small>First observation in this search</small>';
    const diff = cents(row.price)-cents(prior.price);
    const units = row.units-prior.units;
    return `<small class="trend">${diff>0?'+':''}${money(diff)} CAD · ${units>0?'+':''}${units} ${Math.abs(units)===1?'unit':'units'}
      vs ${esc(prior.date)} (${money(cents(prior.price))}, ${esc(prior.units)} units)</small>`;
  }

  function history() {
    clearField();
    const entries = savedSearches.list();
    show('Saved searches',`<p>Opt in at cost review. Keep up to 10 store searches and the last two readings for up to 200 matches each on this device. Repeat manually with a fresh token.</p>
      ${entries.length?`<small>CAD online prices and store units match by retailer, store, SKU and price scope. Gaps in results cannot establish sales or stockouts.</small>`:'<p>No searches saved here yet.</p>'}
      ${entries.map((entry,n)=>`<section class="receipt">
        <h3>${esc(entry.postalCode)} · ${entry.radiusKm} km${entry.query?' · '+esc(entry.query):''} · ${entry.sources.map(s=>api.catalog[s].name).join(' + ')}</h3>
        <small>Checked ${esc(new Date(entry.checked).toLocaleString())} · ${entry.limited?'Partial':'Limited'} results</small>
        <details><summary>Observations (${entry.rows.length})</summary>
          ${entry.rows.map(row=>`<div class="reading">
            <b>${esc(row.name)}</b>
            <small>${esc(api.catalog[row.source]?.name)} · SKU ${esc(row.sku)} · Store ${esc(row.storeId)}</small>
            <small>Last seen ${esc(row.date)} · ${money(cents(row.price))} · ${esc(row.units)} units</small>
            ${trend(row)}</div>`).join('')}
        </details>
        <div class="row"><button class="outline" data-repeat="${n}">Use search</button>
          <button data-forget="${n}">Delete search</button></div></section>`).join('')}
      <small id="saved-error" role="alert"></small>`);
    panel.querySelectorAll('[data-repeat]').forEach(btn=>btn.onclick=()=>setup(entries[btn.dataset.repeat]));
    panel.querySelectorAll('[data-forget]').forEach(btn=>btn.onclick=()=>{
      if (savedSearches.remove(entries[btn.dataset.forget].id)) history();
      else $('#saved-error').textContent = 'Could not remove this search. Check browser storage.';
    });
  }
  return {open:setup,compareItem,history};
})();

if (!finder.resume()) {
  if (hasDesk) render();
  else clearance.open();
}
