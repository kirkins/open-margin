'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {catalog,prepare,quote,run,SearchError,filterRows} = require('../actors');
const {bestbuy,staples,safeLink,readCSV,comparison} = require('../logic');
const {area,merge} = require('../saved');

const location = {postalCode:'m5v3l9',radiusKm:25};
const best = {sku:'19181772',title:'Tablet',brand:'Test',modelNumber:'ABC',storeId:'965',city:'Scarborough',
  priceScope:'national_online',salePrice:559.97,currency:'CAD',stockQuantity:21,stockStatus:'in_stock',
  isClearance:true,discountPct:null,distanceKm:12.71,pickupStatus:'InStock',
  observedAt:'2026-11-04T22:30:00+00:00',url:'https://www.bestbuy.ca/en-ca/product/tablet/19181772'};
test('Free reference costs in integer units and immutable run caps',()=>{
  assert.deepEqual(quote(['staples','bestbuy']),{cap:'0.035',percent:0.7});
  assert.deepEqual(quote(['amazon','google']),{cap:'0.036',percent:0.72});
  for (const [key,source] of Object.entries(catalog)) {
    const spec = prepare(key,{...location,query:'test'});
    const params = new URLSearchParams(source.start.split('?')[1]);
    assert.equal(params.get('maxTotalChargeUsd'),quote([key]).cap);
    assert.equal(params.get('restartOnError'),'false');
    assert.equal(source.cost,source.base+source.row*spec.input.maxItems);
    assert.throws(()=>spec.input.maxItems=200);
    assert.throws(()=>spec.source.start='');
  }
  assert.throws(()=>prepare('unknown',location),SearchError);
  for (const query of ['', ' ', 'https://example.invalid', 'apify_api_test','a'.repeat(121)])
    assert.throws(()=>prepare('amazon',{query}),SearchError);
});
test('unissued plans and replay attempts fail before fetch',async()=>{
  const spec = prepare('bestbuy',location);
  const signal = new AbortController().signal;
  await assert.rejects(run({...spec},'fake',signal),SearchError);
  await assert.rejects(run(spec,'',signal),SearchError);
  await assert.rejects(run(spec,'fake',signal),SearchError);
});
test('Best Buy requires its own scope, stock field and clearance flag',()=>{
  const item = bestbuy(best);
  assert.equal(item.units,21);
  assert.equal(item.discount,null);
  assert.equal(item.pickup,'InStock');
  assert.equal(item.distance,12.71);
  assert.equal(item.productLink,best.url);
  assert.equal(staples(best),null);
  for (const invalid of [{stockQuantity:null,quantity:5},{stockQuantity:0},{currency:'USD'},{priceScope:'retailer_online'}])
    assert.equal(bestbuy({...best,...invalid}),null);
  assert.equal(filterRows([{...best,isClearance:false,clearance:true}],'bestbuy').items.length,0);
  assert.equal(filterRows([best,{...best,observedAt:'2026-11-05',stockQuantity:0,stockStatus:'out_of_stock'}],'bestbuy').items.length,0);
});
test('Canadian listing evidence requires explicit currency, region, timestamp and price',()=>{
  const common = {currency:'CAD',title:'Sample',scrapedAt:best.observedAt,price:50};
  const a = {...common,asin:'B000000001',marketplace:'amazon.ca',url:'https://bad.invalid'};
  const g = {...common,searchQuery:{countryCode:'ca'},merchant:'Store'};
  assert.equal(comparison(a,'amazon').productLink,'https://www.amazon.ca/dp/B000000001');
  assert.equal(comparison(g,'google').merchant,'Store');
  for (const key of ['amazon','google']) {
    const row = key==='amazon'?a:g;
    for (const invalid of [{currency:'USD'},{price:null},{scrapedAt:''},{marketplace:'amazon.com',searchQuery:{countryCode:'us'}}])
      assert.equal(comparison({...row,...invalid},key),null);
  }
});
test('links restrict protocol, origin, path and query',()=>{
  for (const bad of ['javascript:alert(1)','https://www.bestbuy.ca.bad.invalid/en-ca/product/123',
    'https://name@www.bestbuy.ca/en-ca/product/123','https://www.bestbuy.ca:444/en-ca/product/1',
    'https://www.bestbuy.ca/redirect?next=123','http://www.bestbuy.ca/en-ca/product/1'])
    assert.equal(safeLink('bestbuy',bad),'');
  assert.equal(safeLink('bestbuy',best.url+'?tracker=5#hash'),best.url);
  assert.equal(safeLink('google','https://www.google.com/url?gl=ca&prds=1'),'');
});
test('CSV actor import preserves SKU zeros and quoted multiline titles',()=>{
  const input = '\uFEFFsku,title,stockQuantity\r\n001,"a, ""b""\nnext",0\r\n';
  assert.deepEqual(readCSV(input),[{sku:'001',title:'a, "b"\nnext',stockQuantity:0}]);
  for (const bad of ['a,b\n"unfinished','a,b\na','a,a\nx,y','a,b\n"x"z,y']) assert.throws(()=>readCSV(bad));
});
test('history compares only exact keys across visits, retains missing data and excludes other inputs',()=>{
  const search = area({...location,token:'fake'},['bestbuy','staples']);
  assert.deepEqual(search,area(location,['staples','bestbuy']));
  assert.notEqual(search.id,area(location,['bestbuy']).id);
  assert.notEqual(search.id,area({...location,radiusKm:50},search.sources).id);
  const item = bestbuy(best);
  const first = merge([],[{...item,unknown:'unknown'}]);
  assert.ok(!('unknown' in first[0]));
  const missed = merge(first,[]);
  assert.ok(missed[0].missing);
  const changed = {...item,date:'2026-11-05',price:'480',units:7};
  const [now] = merge(missed,[changed]);
  assert.deepEqual(now.previous,{date:item.date,price:item.price,units:item.units});
  assert.equal(merge([now],[item])[0].date,changed.date);
  assert.equal(merge([now],[changed])[0].stale,true);
  for (const fields of [{sku:'1'},{source:'staples'},{scope:'other'},{storeId:'2'}]) {
    const [unmatched,absent] = merge(first,[{...changed,...fields}]);
    assert.ok(!unmatched.previous && absent.missing);
  }
});

test('local item search includes regular prices and validates retailer-specific SKUs',()=>{
  const query = prepare('staples',{...location,mode:'keywords',query:'school glue'}).input;
  assert.equal(query.searchQuery,'school glue');
  assert.equal(query.clearanceOnly,false);
  assert.throws(()=>prepare('staples',{...location,mode:'sku',query:'A123456'}),SearchError);
  assert.throws(()=>prepare('bestbuy',{...location,mode:'sku',query:'123'}),SearchError);
  const exact = prepare('bestbuy',{...location,mode:'sku',query:best.sku}).input;
  assert.deepEqual(exact.products,[best.sku]);
  assert.equal(exact.clearanceOnly,false);
  const regular = {...best,isClearance:false};
  assert.equal(filterRows([regular,{...regular,sku:'999999'}],'bestbuy',exact).items.length,1);
});
test('Walmart listing requests never include a postal code, store mode or product detail selection',()=>{
  assert.deepEqual(quote(['staples','bestbuy','walmart']),{cap:'0.05',percent:1});
  const listing = {maxItems:20,maxPages:1};
  assert.deepEqual(prepare('walmart',location).input,listing);
  assert.deepEqual(prepare('walmart',{...location,mode:'keywords',query:'glue'}).input,
    {...listing,searchQueries:['glue']});
  assert.throws(()=>prepare('walmart',{...location,mode:'sku',query:'123456'}),SearchError);
  const offer = {title:'Online',productId:'TEST1',offerId:'ABC',price:12,currency:'CAD',
    priceScope:'online_listing',foundOnClearancePage:true,observedAt:best.observedAt,
    quantity:10,observedLocation:{postalCode:'K1A 0B1',storeId:'545'}};
  const {items} = filterRows([offer,offer,{...offer,currency:'USD'},{...offer,offerId:'XYZ'}],'walmart',listing);
  assert.equal(items.length,2);
  assert.equal(items[0].clearance,false);
  assert.equal(items[0].available,null);
  assert.equal(items[0].units,undefined);
  assert.equal(items[0].storeId,undefined);
  assert.equal(items[0].postalCode,undefined);
});
