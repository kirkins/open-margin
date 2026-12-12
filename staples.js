'use strict';

// The browser never takes an endpoint, price limit or actor ID from the UI.
const staplesSearch = (() => {
  const actor = 'automatic/staples-ca-store-stock';
  const limit = 20;
  const cap = '0.02';
  const start = '/acts/automatic~staples-ca-store-stock/runs?maxTotalChargeUsd=' + cap +
    '&memory=512&timeout=300&restartOnError=false';
  class SearchError extends Error {}

  function plan(postal, radius) {
    const match = /^([ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z])[ -]?(\d[ABCEGHJ-NPRSTV-Z]\d)$/
      .exec(postal.trim().toUpperCase());
    if (!match || ![10,25,50].includes(radius)) return null;
    return Object.freeze({
      postalCode: match[1] + ' ' + match[2], radiusKm: radius,
      clearanceOnly: true, onlyInStock: true, maxProducts: 40, maxStores: 5,
      maxItems: limit, sortBy: 'discount', mode: 'full'
    });
  }

  function identifier(value) {
    if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(value))
      throw new SearchError('Apify returned an invalid run or dataset ID.');
    return value;
  }

  function filterRows(rows, parse) {
    if (!Array.isArray(rows)) throw new SearchError('The dataset was unreadable.');
    const latest = new Map();
    let duplicates = 0;
    for (const row of rows.slice(0,limit)) {
      const item = parse(row);
      if (!item) continue;
      const key = JSON.stringify([item.sku, String(row.storeId)]);
      const previous = latest.get(key);
      if (previous) {
        duplicates++;
        if (Date.parse(previous.item.date) > Date.parse(item.date)) continue;
      }
      latest.set(key, {item, eligible: row.clearance === true && row.quantity > 0 && row.changeType !== 'gone'});
    }
    const items = [...latest.values()].filter(r=>r.eligible).map(r=>r.item);
    return {items, duplicates, skipped:rows.length-duplicates-items.length};
  }

  const errors = {
    400:'Check the actor settings and spending limit in Apify.',
    401:'Apify rejected the token. Check its validity and expiry.',
    402:'Check your available Apify credit.',
    403:'Check actor Run permission and access to default run storages.',
    429:'Apify rate limit reached. No automatic retry.'
  };
  async function request(path, input, token, signal) {
    const headers = {Authorization:'Bearer ' + token};
    if (input) headers['Content-Type'] = 'application/json';
    const response = await fetch('https://api.apify.com/v2' + path, {
      method: input ? 'POST' : 'GET', headers, body: JSON.stringify(input),
      credentials:'omit', redirect:'error', referrerPolicy:'no-referrer', cache:'no-store',
      signal: AbortSignal.any([signal, AbortSignal.timeout(30000)])
    });
    if (!response.ok) throw new SearchError(errors[response.status] || 'Apify returned HTTP ' + response.status + '.');
    // Do not echo server messages or allow a reflected credential into any result.
    const raw = await response.text();
    signal.throwIfAborted();
    try {
      return JSON.parse(raw, (key,value) => {
        if (key.includes(token) || (typeof value === 'string' && value.includes(token))) throw Error();
        return value;
      });
    } catch { throw new SearchError('Apify returned an unreadable or unsafe response.'); }
  }

  function wait(signal) {
    return new Promise((resolve,reject) => {
      signal.throwIfAborted();
      const stop = () => { clearTimeout(timer); reject(signal.reason); };
      const timer = setTimeout(() => { signal.removeEventListener('abort',stop); resolve(); }, 2500);
      signal.addEventListener('abort',stop,{once:true});
    });
  }

  async function run(input, token, signal, progress) {
    signal.throwIfAborted();
    const expected = plan(input.postalCode, input.radiusKm);
    if (!expected || JSON.stringify(input)!==JSON.stringify(expected) || typeof token !== 'string' || !/^[!-~]+$/.test(token))
      throw new SearchError('Review the location and token before starting.');
    const deadline = Date.now() + 350000;
    let job = (await request(start,expected,token,signal))?.data;
    const id = identifier(job?.id);
    while (['READY','RUNNING','TIMING-OUT','ABORTING'].includes(job.status)) {
      progress(job.status==='READY' ? 'Waiting in Apify’s queue…' : 'Checking store inventory…',id);
      await wait(signal);
      if (Date.now()>deadline) throw new SearchError('Stopped waiting for Apify.');
      job = (await request('/actor-runs/'+id,undefined,token,signal))?.data;
      if (job?.id !== id) throw new SearchError('The run ID changed unexpectedly.');
    }
    progress('Checking run status…',id);
    const failures = {FAILED:'The actor failed.',ABORTED:'Apify aborted the run.','TIMED-OUT':'The actor timed out.'};
    if (job.status!=='SUCCEEDED')
      throw new SearchError(Object.hasOwn(failures,job.status)?failures[job.status]:'Unknown run status.');
    const dataset = identifier(job.defaultDatasetId);
    progress('Reading the result dataset…',id);
    const rows = await request('/datasets/'+dataset+'/items?clean=true&format=json&limit='+limit,undefined,token,signal);
    const filtered = filterRows(rows,margin.staples);
    const partial = rows.length >= limit || /stopped|partial|missing|failed|unavailable|unread|skipped|limit/i.test(job.statusMessage);
    return {...filtered, id, dataset, partial, received:rows.length};
  }
  return {actor,limit,cap,start,plan,run,filterRows,SearchError};
})();

if (typeof module !== 'undefined') module.exports = staplesSearch;
