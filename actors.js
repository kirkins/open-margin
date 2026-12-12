'use strict';

const searches = (() => {
  const data = typeof module==='undefined' ? margin : require('./logic');
  // Free plan event prices, 2026-12-12. Integer 1/100000 USD units.
  const usd = units => String(units/100000);
  function actor(name,slug,base,row,limit) {
    const cost = base+limit*row;
    const start = '/acts/automatic~'+slug+'/runs?maxTotalChargeUsd='+usd(cost)
      +'&memory=512&timeout=300&restartOnError=false';
    return Object.freeze({name,actor:'automatic/'+slug,base,row,limit,cost,start});
  }
  const catalog = Object.freeze({
    staples:actor('Staples','staples-ca-store-stock',500,75,20),
    bestbuy:actor('Best Buy','bestbuy-ca-store-stock',500,50,20),
    walmart:actor('Walmart','walmart-ca-clearance',500,50,20),
    amazon:actor('Amazon.ca','amazon-search-scraper',1500,100,5),
    google:actor('Google Shopping','google-shopping-scraper',500,220,5)
  });
  function quote(keys) {
    const cost = keys.reduce((sum,key)=>sum+catalog[key].cost,0);
    return {cap:usd(cost), percent:cost/5000};
  }
  class SearchError extends Error {}

  function plan(postal, radius) {
    if (typeof postal!=='string') return null;
    const match = /^([ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z])[ -]?(\d[ABCEGHJ-NPRSTV-Z]\d)$/
      .exec(postal.trim().toUpperCase());
    if (!match || ![10,25,50].includes(radius)) return null;
    return Object.freeze({postalCode:match[1]+' '+match[2], radiusKm:radius});
  }

  function terms(query) {
    return typeof query==='string' && query.trim() && query.length<=120 &&
      !/apify_api_|https?:\/\/|[\x00-\x1f]/i.test(query);
  }
  function validSku(key,sku) {
    return key==='staples' ? /^\d{3,12}$/.test(sku)
      : key==='bestbuy' && /^[A-Za-z]?\d{6,10}$/.test(sku);
  }

  // Only these frozen plans can be submitted. Each permits one start.
  const pending = new WeakSet();
  function prepare(key, values) {
    const source = catalog[key];
    const maxItems = source?.limit;
    let input;
    const {mode='clearance',query} = values;
    if (mode!=='clearance' && (!['keywords','sku'].includes(mode) || !terms(query)))
      throw new SearchError('Enter product keywords or a retailer SKU.');
    if (key==='staples' || key==='bestbuy') {
      const area = plan(values.postalCode,values.radiusKm);
      if (!area) throw new SearchError('Check the location.');
      input = {...area, clearanceOnly:mode==='clearance', maxProducts:40, maxStores:5, maxItems, sortBy:'discount', mode:'full',
        ...(key==='staples'?{onlyInStock:true}:{storeTypes:Object.freeze(['regular']),includeOutOfStock:false})};
      if (mode==='keywords') input.searchQuery = query;
      if (mode==='sku') {
        if (!validSku(key,query)) throw new SearchError('Check the retailer SKU format.');
        input.products = Object.freeze([query]);
      }
    } else if (key==='walmart' && mode!=='sku') {
      input = {maxItems,maxPages:1};
      if (mode==='keywords') input.searchQueries = Object.freeze([query]);
    } else if ((key==='amazon' || key==='google') && terms(values.query)) {
      const terms = Object.freeze([values.query.trim()]);
      input = key==='amazon'
        ? {keywords:terms,marketplace:'amazon.ca',maxItems,maxResultsPerQuery:maxItems,maxPages:1,sort:'relevance'}
        : {queries:terms,countryCode:'ca',languageCode:'en',maxItems,maxItemsPerQuery:maxItems,maxConcurrency:1};
    } else throw new SearchError('Choose a source and enter product keywords only.');
    const spec = Object.freeze({key,source,input:Object.freeze(input)});
    pending.add(spec);
    return spec;
  }

  function identifier(value) {
    if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(value))
      throw new SearchError('Apify returned an invalid run or dataset ID.');
    return value;
  }

  function filterRows(rows, key, input={clearanceOnly:true}) {
    if (!Array.isArray(rows)) throw new SearchError('The dataset was unreadable.');
    const latest = new Map();
    const stock = key==='staples' || key==='bestbuy';
    let duplicates = 0;
    for (const row of rows.slice(0,catalog[key].limit)) {
      const item = stock || key==='walmart' ? data[key](row) : data.comparison(row,key);
      if (!item) continue;
      const id = JSON.stringify(stock ? [item.sku,item.storeId] :
        key==='walmart' ? [item.sku,item.offerId,item.seller] :
        [item.ref || item.name,item.merchant,item.condition,item.price]);
      const previous = latest.get(id);
      if (previous) {
        duplicates++;
        if (Date.parse(previous.item.date)>Date.parse(item.date)) continue;
      }
      const clearance = !input.clearanceOnly || item.clearance;
      const exact = !input.products || input.products[0].toUpperCase()===item.sku.toUpperCase();
      latest.set(id,{item,eligible:!stock || (exact && clearance && item.units>0 && row.changeType!=='gone')});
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

  async function run(spec, token, signal, progress) {
    signal.throwIfAborted();
    if (!pending.delete(spec) || typeof token!=='string' || !/^[!-~]+$/.test(token)
        || JSON.stringify(spec.input).includes(token))
      throw new SearchError('Review the search and token before starting.');
    const {key,input,source:{start,limit}} = spec;
    const deadline = Date.now() + 350000;
    let job = (await request(start,input,token,signal))?.data;
    const id = identifier(job?.id);
    while (['READY','RUNNING','TIMING-OUT','ABORTING'].includes(job.status)) {
      progress(job.status==='READY' ? 'Waiting in Apify’s queue…' : 'Collecting results…',id);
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
    const filtered = filterRows(rows,key,input);
    const partial = filtered.skipped>0 || rows.length >= limit || /stopped|partial|missing|failed|unavailable|unread|skipped|limit/i.test(job.statusMessage);
    return {...filtered, id, dataset, partial, received:rows.length};
  }
  return {catalog,usd,quote,plan,terms,validSku,prepare,run,filterRows,SearchError};
})();

if (typeof module !== 'undefined') module.exports = searches;
