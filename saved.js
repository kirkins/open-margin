'use strict';

// Saved searches are separate from the desk. No run IDs, token or raw responses.
const savedSearches = (() => {
  const api = typeof module==='undefined' ? searches : require('./actors');
  const storage = 'open-margin.searches.v1';
  function area(values,keys) {
    const location = api.plan(values.postalCode,values.radiusKm);
    const sources = ['staples','bestbuy','walmart'].filter(key=>keys.includes(key));
    const mode = values.mode || 'clearance';
    const query = mode==='clearance' ? '' : values.query;
    if (!location || !sources.length || !['clearance','keywords','sku'].includes(mode)
        || (mode!=='clearance' && !api.terms(query))) throw Error();
    return {...location,sources,mode,query,id:JSON.stringify([location.postalCode,location.radiusKm,mode,query,sources])};
  }
  function list() {
    try {
      return (JSON.parse(localStorage.getItem(storage)) || []).map(entry=>({
        ...area(entry,entry.sources), rows:entry.rows.filter(row=>row && typeof row==='object').slice(0,200),
        checked:entry.checked, limited:entry.limited
      }));
    } catch { return []; }
  }
  function write(entries) {
    try {
      if (entries.length) localStorage.setItem(storage,JSON.stringify(entries));
      else localStorage.removeItem(storage);
      return true;
    } catch { return false; }
  }
  function remove(id) { return write(id ? list().filter(s=>s.id!==id) : []); }
  const identity = i=>JSON.stringify([i.source,i.storeId,i.sku,i.scope]);
  function merge(rows,items) {
    const prior = new Map(rows.map(row=>[identity(row),row]));
    const updated = items.map(({source,storeId,sku,scope,name,date,price,units})=>{
      const key = identity({source,storeId,sku,scope});
      const old = prior.get(key);
      prior.delete(key);
      // Repeated or older observations must not produce false deltas.
      if (old && Date.parse(old.date)>=Date.parse(date)) return {...old,stale:true,missing:false};
      const previous = old && {date:old.date,price:old.price,units:old.units};
      return {source,storeId,sku,scope,name,date,price,units,previous};
    });
    const missing = [...prior.values()].map(row=>({...row,missing:true}));
    return [...updated,...missing].slice(0,200);
  }
  function update(search,items,limited) {
    const all = list();
    const prior = all.find(s=>s.id===search.id);
    const rows = merge(prior?.rows || [],items);
    const entry = {...search,rows,limited,checked:new Date().toISOString()};
    const next = [entry,...all.filter(s=>s.id!==search.id)];
    return {entry,saved:next.length<=10 && write(next)};
  }
  return {area,list,remove,merge,update,identity};
})();

if (typeof module!=='undefined') module.exports = savedSearches;
