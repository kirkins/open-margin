'use strict';

// Isolate the paid flow from desk persistence. The credential exists only in
// the password field, then in the pending request chain until it settles.
const clearance = (() => {
  const panel = $('#lookup');
  const api = staplesSearch;
  const store = 'https://apify.com/' + api.actor;
  const consoleRuns = 'https://console.apify.com/actors/runs';
  const runLink = id => id ? link('https://console.apify.com/view/runs/'+id,'Run '+esc(id)) : link(consoleRuns,'Check Apify runs');
  let active;

  function clearField() {
    const field = $('#access');
    if (field) field.value = '';
  }
  function close() {
    clearField();
    active?.abort();
    active = undefined;
    panel.close();
    panel.replaceChildren();
  }
  panel.oncancel = e => { e.preventDefault(); active ? stop() : close(); };
  window.addEventListener('pagehide',close);

  function show(title,body) {
    clearField();
    panel.innerHTML = `<div class="row"><h2 id="lookupTitle" tabindex="-1">${title}</h2>
      <button id="dismiss" aria-label="Close">${icon('close')}</button></div>${body}`;
    $('#dismiss').onclick = close;
    if (!panel.open) panel.showModal();
    panel.scrollTop = 0;
    $('#lookupTitle').focus({preventScroll:true});
  }

  function setup(input) {
    if (!isSecureContext || location.protocol==='file:' || !AbortSignal.any || !AbortSignal.timeout) {
      show('Live search unavailable','<p>Use a current browser on HTTPS or localhost for live searches. The examples and file import work offline.</p>');
      return;
    }
    show('Find local clearance',`
      <div class="source-strip">${icon('store')}<b>Staples Canada</b><span class="badge">Via Apify</span></div>
      <p>Check up to 40 clearance products at up to five nearby stores. Review up to 20 in-stock listings, sorted by discount.</p>
      <div class="location">
        <label>Canadian postal code<input id="postal" autocomplete="off" spellcheck="false" placeholder="M5V 3L9" maxlength="10"></label>
        <label>Radius<select id="radius"><option value="10">10 km</option><option value="25" selected>25 km</option><option value="50">50 km</option></select></label>
      </div>
      <small id="location-error" role="alert"></small>
      <div class="quote"><div class="row"><b>One run · maximum</b><strong>US$${api.cap}</strong></div>
        <small>Uses your Apify account. Reading results costs extra. Your postal code goes to Apify and Staples only after confirmation.</small></div>
      <button class="primary full" id="review">Review search cost ${icon('arrow')}</button>
      <button id="examples" class="secondary">Back to desk · No token needed</button>`);
    $('#examples').onclick = close;
    if (input) {
      $('#postal').value = input.postalCode;
      $('#radius').value = input.radiusKm;
    }
    $('#postal').focus();
    $('#postal').onkeydown = e => { if (e.key==='Enter') $('#review').click(); };
    $('#review').onclick = () => {
      const next = api.plan($('#postal').value,Number($('#radius').value));
      if (next) return review(next);
      $('#location-error').textContent = 'Enter a Canadian postal code such as M5V 3L9.';
      $('#postal').focus();
    };
  }

  function review(input) {
    show('Review one search',`
      <div class="source-strip">${icon('pin')}<b>${input.postalCode} · ${input.radiusKm} km</b><button id="edit">Edit</button></div>
      <div class="quote">
        <div class="row"><b>Staples Canada · Run cap</b><strong>US$${api.cap}</strong></div>
        <small>Free plan estimate · US$0.005 to start, even if empty, plus US$0.00075 per row. At ${api.limit} rows that’s US$0.02. Rates can change.</small>
        <div class="row">${link(store+'/pricing','Check rates')}${link(store,'View actor')}</div>
      </div>
      <p><b>Extra charge</b> · After a successful run, Apify bills the dataset read separately. We earn from paid use of this actor.</p>
      <details><summary>Exact request to Apify</summary>
        <pre>POST https://api.apify.com/v2${esc(api.start)}\n\n${esc(JSON.stringify(input,null,2))}</pre>
        <small>Only this input goes to the actor. Apify stores your run and dataset. Apify sends the postal code to Staples for this lookup.</small>
      </details>
      <details class="guide"><summary>How to get a scoped Apify token</summary>
        <ol>
          <li>Optional · ${link('https://apify.com/sign-up?fpr=automatic&fp_sid=open-margin','Sign up for Apify')}. This referral may earn us a commission.</li>
          <li>Open ${link('https://console.apify.com/settings/integrations','Settings → API &amp; Integrations')} and choose <b>Create a new token</b>.</li>
          <li>Turn on ${link('https://docs.apify.com/account/api-tokens/limited-permissions','Limit token permissions')}. Under resource-specific permissions grant <b>Run</b> for <b>${api.actor}</b> only.</li>
          <li>Enable <b>Allow this token to access default run storages</b>. This grants both read and write access. Create and copy the token. Revoke it after use.</li>
        </ol>
      </details>
      <div class="token-row">
        <label for="access">Apify token</label><button id="erase">Clear token</button>
        <input id="access" type="password" placeholder="Paste a dedicated scoped token" autocomplete="off"
          autocapitalize="none" spellcheck="false" aria-describedby="memory">
      </div>
      <small id="memory">Use a trusted copy. Only api.apify.com receives the token. Held in memory for one search or until you close or reload.</small>
      <label class="consent"><input id="consent" type="checkbox">I authorize one run on my account and the separate dataset read.</label>
      <button class="primary full" id="start" disabled>Start one run · US$${api.cap} cap</button>`);
    const field = $('#access'), confirm = $('#consent'), start = $('#start');
    const validate = () => { start.disabled = !confirm.checked || !/^[!-~]+$/.test(field.value.trim()); };
    field.oninput = confirm.onchange = validate;
    $('#erase').onclick = () => { clearField(); confirm.checked=false; validate(); field.focus(); };
    $('#edit').onclick = () => setup(input);
    start.onclick = () => {
      validate();
      if (active || start.disabled) return;
      start.disabled = true;
      execute(input,field.value.trim());
    };
  }

  function stop() {
    const id = active.runId;
    active.abort();
    active = undefined;
    failure('Stopped waiting', 'Browser requests were cancelled. A submitted run can continue on Apify. Stop it in Console if needed.',id);
  }

  function failure(title,message,id) {
    show(title,`<p role="alert">${esc(message)}</p>
      <div class="quote">${runLink(id)}<small>Check run status and charges before starting another search. No automatic retries.</small></div>
      <button class="outline full" id="done">Return to desk</button>`);
    $('#done').onclick = close;
  }

  async function execute(input,token) {
    const controller = new AbortController();
    active = controller;
    show('Searching Staples',`
      <div class="source-strip">${icon('pin')}${input.postalCode} · ${input.radiusKm} km</div>
      <p id="phase" role="status">Starting one run…</p>
      <div id="run-link">${runLink()}</div>
      <p>Stopping here clears the token and stops waiting. A submitted run can still incur charges. Use Apify Console to abort it.</p>
      <button id="stop" class="outline full">Stop waiting &amp; clear token</button>`);
    $('#dismiss').onclick = $('#stop').onclick = stop;
    try {
      const result = await api.run(input,token,controller.signal,(message,id)=>{
        if (active!==controller) return;
        controller.runId = id;
        $('#phase').textContent = message;
        $('#run-link').innerHTML = runLink(id);
      });
      if (active===controller) results(result);
    } catch (error) {
      if (active!==controller) return;
      const reason = error instanceof api.SearchError ? error.message :
        'Apify did not respond as expected. Check your connection. The run may have started.';
      failure('Search interrupted',reason,controller.runId);
    } finally {
      if (active===controller) active = undefined;
    }
  }

  function results({items,id,dataset,received,duplicates,skipped,partial}) {
    show(items.length?'Review store matches':'No eligible rows',`
      <div class="source-strip">${icon('store')}<b>Staples Canada</b>${runLink(id)}</div>
      <p>${received} received · ${duplicates} duplicate${duplicates===1?'':'s'} · ${skipped} excluded</p>
      ${partial ? '<p class="caution">Partial results possible. A limit was reached or the actor reported incomplete coverage.</p>' : ''}
      <small>Showing clearance items with positive stock and CAD online prices. Confirm shelf stock and checkout price. Check charges in Apify.</small>
      ${items.length ? `<div class="row selection"><b>${items.length} eligible</b><button id="all">Select all</button></div>
      <div id="matches">${items.map((i,n)=>`<label><input type="checkbox" value="${n}">
        <span>${esc(i.name)}<small>${esc(i.city)} · ${esc(i.stores[0])}</small>
        <small>SKU ${esc(i.sku)} · ${esc(i.date.slice(0,10))}</small></span><b>${money(cents(i.price))}</b></label>`).join('')}</div>
      <button class="primary full" id="accept" disabled>Add selected to desk</button>`
      : '<p>No matching rows were returned. This limited sample cannot rule out nearby stock. Your desk is unchanged.</p><button class="outline full" id="done">Return to desk</button>'}
      <small class="dataset">Dataset ${esc(dataset)} · Token cleared</small>`);
    if (!items.length) { $('#done').onclick = close; return; }
    const boxes = [...panel.querySelectorAll('#matches input')];
    const selected = () => boxes.filter(box=>box.checked);
    function update() {
      const count = selected().length;
      $('#all').textContent = count===items.length?'Select none':'Select all';
      $('#accept').disabled = !count;
      $('#accept').textContent = count ? 'Add to desk ('+count+')' : 'Add selected to desk';
    }
    $('#matches').onchange = update;
    $('#all').onclick = () => {
      const check = selected().length!==items.length;
      boxes.forEach(box=>box.checked=check);
      update();
    };
    $('#accept').onclick = () => {
      const rows = selected().map(box=>({...items[box.value],runId:id,datasetId:dataset,partial}));
      if (!rows.length) return;
      close();
      add(rows);
    };
  }
  return {open:()=>setup()};
})();
