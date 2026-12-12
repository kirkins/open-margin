const { test } = require('node:test');
const assert = require('node:assert/strict');
const { plan, filterRows, prepare, catalog, quote, SearchError } = require('../actors');
const {limit,start} = catalog.staples;
const {cap} = quote(['staples']);
const { staples } = require('../logic');

test('postal format, radii and immutable request', () => {
  for (const bad of ['','A1', '12345','X9Q 2A1','M5V 3L9&debug=1']) assert.equal(plan(bad,25),null);
  for (const bad of [0,11,'50',Infinity]) assert.equal(plan('M5V3L9',bad),null);
  const input = prepare('staples',plan(' k1p-1j1 ',50)).input;
  assert.equal(input.postalCode,'K1P 1J1');
  assert.ok(Object.isFrozen(input));
  assert.equal(input.mode,'full');
  assert.equal(input.clearanceOnly,true);
  assert.equal(input.onlyInStock,true);
  assert.equal(input.maxItems,limit);
  assert.equal(input.maxStores,5);
  assert.equal(input.maxProducts,40);
});
test('charge limit covers the listed start and maximum row events', () => {
  const query = new URLSearchParams(start.split('?')[1]);
  assert.deepEqual(query.getAll('maxTotalChargeUsd'),['0.02']);
  assert.equal(Number(cap)*100000,500 + limit*75);
  assert.equal(query.get('restartOnError'),'false');
  assert.equal(query.get('memory'),'512');
});
test('filter by newest valid SKU-store observation before testing stock and clearance', () => {
  const row = {sku:'3125541',title:'Example',storeId:'67',city:'London',quantity:1,stockStatus:'in_stock',
    salePrice:49.96,currency:'CAD',priceScope:'retailer_online',observedAt:'2026-11-07T17:23:53Z',clearance:true};
  const latest = {...row,quantity:0,stockStatus:'out_of_stock',observedAt:'2026-11-07T18:00:00Z'};
  const other = {...row,storeId:'9'};
  const out = filterRows([latest,row,other,{...row,sku:'4',clearance:null},
    {...row,sku:'5',changeType:'gone'},null,{...row,currency:'USD'}], 'staples');
  assert.deepEqual(out,{items:[staples(other)],duplicates:1,skipped:5});
  assert.throws(()=>filterRows(null,'staples'),SearchError);
  const many = Array.from({length:25},(_,i)=>({...row,sku:String(i)}));
  assert.equal(filterRows(many,'staples').items.length,20);
});
