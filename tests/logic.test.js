const { test } = require('node:test');
const assert = require('node:assert/strict');
const { local, order, parse, csv, staples } = require('../logic');
const { local:items, offers } = require('../samples');

test('price gaps are observations only', () => {
  assert.deepEqual(items.map(i=>parse(i.ask)-parse(i.price)), [7003,6502]);
  assert.deepEqual(local({buy:items[0].price}), {costs:null,net:null,ceiling:null});
});
test('all expenses required, target and purchase independent', () => {
  const v = { sale:'90', fees:'4.10', shipping:'5', tax:'1', travel:'0', returns:'2.11', other:'0' };
  assert.deepEqual(local({...v,buy:'49.96'}), {costs:1221,net:2783,ceiling:null});
  assert.equal(local({...v,target:'20'}).ceiling,5779);
  assert.equal(local({...v,travel:'',target:'20'}).ceiling,null);
  assert.equal(local({...v,buy:'85'}).net,-721);
  assert.equal(local({...v,target:'100'}).ceiling,-2221);
});
test('validate decimal precision and bounds', () => {
  for (const v of ['',null,'1e2','-1','1.991','NaN','9,32','10000000',' ']) assert.equal(parse(v),null);
  assert.equal(parse('.1'),10);
  assert.equal(parse('0'),0);
});
test('variants match ranges, missing prices stay unknown', () => {
  assert.equal(offers.length,6);
  for (const i of offers) {
    for (const [variant,s] of i.variants.entries()) {
      assert.ok(s.name && Number.isInteger(s.stock));
      const o = order(i,{variant},'1','');
      assert.equal(o.goods,s.stock ? parse(s.price) : null);
      assert.equal(o.cash,null);
      if (s.price) assert.ok(s.price>=i.min && s.price<=i.max);
    }
  }
});
test('SKU price, minimum, stock, CNY expenses and optional conversion', () => {
  const [a,b] = offers;
  const v = {variant:4,freight:'2',agent:'1',duty:'0',other:'0'};
  const o = order(a,v,'2','0.2');
  assert.deepEqual([o.goods,o.cash,o.unit,o.cad,o.unitCAD],[1500,1800,900,360,180]);
  assert.equal(order(a,v,'2','').cad,null);
  assert.equal(order({...a,moq:3},v,'2').cash,null);
  for (const q of ['0','-1','1.2','','999999','1e2']) assert.equal(order(a,v,q).cash,null);
  assert.equal(order(b,{...v,quote:'5'},'1').cash,null);
  assert.equal(order(b,{...v,variant:0},'1').cash,null);
  assert.equal(order(b,{...v,variant:0,quote:'5'},'1').cash,800);
});
test('CAD stock import keeps fields only, rejects incomplete and inconsistent rows', () => {
  const row = {sku:'3125541',title:'<x>',storeId:'67',city:'London',quantity:1,stockStatus:'in_stock',
    salePrice:49.96,currency:'CAD',priceScope:'retailer_online',observedAt:'2026-11-07T17:23:53.665124+00:00',url:'ignored'};
  assert.equal(staples(row).url,undefined);
  assert.equal(staples(row).name,'<x>');
  for (const fields of [{currency:'USD'},{quantity:0},{salePrice:null},{salePrice:[1]},{title:1},
      {priceScope:'unknown'},{observedAt:'yesterday'},{observedAt:'2026-02-31'},{storeId:''}]) assert.equal(staples({...row,...fields}),null);
  assert.equal(staples(null),null);
});
test('CSV quotes literal delimiters, blocks formula text and preserves numeric losses', () => {
  const text = csv([{name:' \t=1+1',note:'a,"b"\nc',net:-1},{name:'@x',extra:'－1'}]);
  assert.equal(text, '"name","note","net","extra"\r\n"\'  =1+1","a,""b"" c","-1",""\r\n"\'@x","","","\'－1"\r\n');
});
