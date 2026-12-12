// Integer cents for money. An empty field always means "unknown".
const margin = (() => {
  const expenses = { fees: 'Selling fees', shipping: 'Shipping', tax: 'Purchase tax',
    travel: 'Travel', returns: 'Returns allowance', other: 'Other costs' };
  const landed = { freight: 'Freight', agent: 'Agent fees', duty: 'Duty & tax', other: 'Other costs' };

  function parse(raw, digits = 2) {
    const value = String(raw ?? '').trim();
    if (!/^(?:\d+\.?\d*|\.\d+)$/.test(value)) return null;
    const [whole, fraction = ''] = value.split('.');
    if (fraction.length > digits) return null;
    const result = Number(whole + fraction.padEnd(digits, '0'));
    return Number.isSafeInteger(result) && result <= 999999999 ? result : null;
  }

  function total(fields, values) {
    const amounts = Object.keys(fields).map(key => parse(values[key]));
    return amounts.includes(null) ? null : amounts.reduce((a,b) => a + b, 0);
  }

  function local(values) {
    const costs = total(expenses, values);
    const buy = parse(values.buy), sale = parse(values.sale), target = parse(values.target);
    const available = sale === null || costs === null ? null : sale - costs;
    return {
      costs,
      net: available === null || buy === null ? null : available - buy,
      ceiling: available === null || target === null ? null : available - target
    };
  }

  function order(offer, values, quantity, rate) {
    const sku = offer.variants[values.variant ?? 0];
    const price = parse(sku.price ?? values.quote);
    const qty = /^\d+$/.test(quantity) ? parse(quantity, 0) : null;
    const fx = parse(rate, 6);
    const costs = total(landed, values);
    let issue = '';
    if (!qty || qty < offer.moq) issue = 'Enter a whole quantity of at least ' + offer.moq + '.';
    else if (!sku.stock) issue = 'Out of stock in this snapshot.';
    else if (qty > sku.stock) issue = 'Quantity exceeds recorded stock.';
    else if (!price) issue = 'Enter a positive unit quote for this variant.';
    const goods = issue ? null : qty * price;
    const cash = goods === null || costs === null ? null : goods + costs;
    // Convert the order once, then distribute the rounded cash amount.
    const converted = cash !== null && fx ? Number((BigInt(cash) * BigInt(fx) + 500000n) / 1000000n) : null;
    const cad = Number.isSafeInteger(converted) && converted <= 1e14 ? converted : null;
    return { sku, price, qty, issue, goods, costs, cash, cad,
      unit: cash === null ? null : Math.round(cash / qty),
      unitCAD: cad === null ? null : Math.round(cad / qty) };
  }

  function csv(rows) {
    const keys = [...new Set(rows.flatMap(row => Object.keys(row)))];
    function cell(value) {
      let s = String(value ?? '').replace(/[\r\n\t]/g, ' ');
      // Keep signed numeric results numeric. Protect user text from formulas.
      if (typeof value === 'string' && /^[\s\p{C}]*[=+\-@＝＋－＠]/u.test(s)) s = "'" + s;
      return '"' + s.replaceAll('"', '""') + '"';
    }
    return [keys, ...rows.map(row => keys.map(k => row[k]))]
      .map(row => row.map(cell).join(',')).join('\r\n') + '\r\n';
  }

  const text = (v, limit=160) => typeof v === 'string' && v.length<=limit ? v.trim() : '';
  const identifier = v => ['number','string'].includes(typeof v) && /^[\w-]{1,40}$/.test(v);
  const price = v => ['number','string'].includes(typeof v) && parse(v) ? String(v) : null;
  function dated(v) {
    return /^\d{4}-\d\d-\d\d(?:T\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d))?$/.test(text(v,50))
      && Number.isFinite(Date.parse(v)) && new Date(v.slice(0,10)).toJSON()?.slice(0,10)===v.slice(0,10);
  }

  // Only product/store destinations. Rebuild Shopping links from known fields.
  function safeLink(source, raw) {
    let url;
    try { url = new URL(text(raw,2500)); } catch { return ''; }
    if (url.protocol!=='https:' || url.username || url.password || url.port) return '';
    const {hostname:host, pathname:path, searchParams:params} = url;
    if (source==='google' && ['www.google.com','www.google.ca'].includes(host)
        && path==='/search' && params.get('gl')==='ca' && params.has('prds')) {
      const query = new URLSearchParams({ibp:'oshop',q:params.get('q') || '',prds:params.get('prds'),hl:'en',gl:'ca',udm:'28'});
      return url.origin+path+'?'+query;
    }
    if (source==='walmart' && host==='www.walmart.ca' && /^\/en\/ip\/(?:[\w%-]+\/)?[\w-]+\/?$/.test(path))
      return url.origin+path;
    if ((source==='staples' && host==='www.staples.ca' && /^\/products\/[\w%-]+\/?$/.test(path))
      || (source==='store' && host==='stores.staples.ca' && /^\/[\w%/-]+\.html$/.test(path))
      || (source==='bestbuy' && host==='www.bestbuy.ca' && /^\/en-ca\/product\/(?:[\w%-]+\/)?\d+\/?$/.test(path))
      || (source==='amazon' && host==='www.amazon.ca' && /^\/dp\/[A-Z0-9]{10}\/?$/.test(path)))
      return url.origin+path;
    return '';
  }

  function stockRow(row, source) {
    const best = source==='bestbuy';
    const units = best ? row?.stockQuantity : row?.quantity;
    if (row?.currency!=='CAD' || row.priceScope!==(best?'national_online':'retailer_online')
      || !text(row.title,400) || !text(row.city,100) || !identifier(row.sku) || !identifier(row.storeId)
      || !dated(row.observedAt) || !Number.isSafeInteger(units) || units<0
      || row.stockStatus!==(units?'in_stock':'out_of_stock') || !price(row.salePrice)) return null;
    const distance = parse(row.distanceKm,3), pct = parse(row.discountPct);
    return {
      source, name:text(row.title,400), sku:String(row.sku), price:price(row.salePrice),
      city:text(row.city,100), date:row.observedAt, storeId:String(row.storeId), units,
      stores:['Store '+row.storeId+' · '+units+(units===1?' unit':' units')],
      brand:text(row.brand), model:text(row.modelNumber), upc:text(row.upc,32),
      storeName:text(row.storeName), address:text(row.address,240), province:text(row.province,32),
      pickup:text(best?row.pickupStatus:row.pickupMessage,300),
      distance:distance===null ? null : distance/1000,
      regular:price(row.regularPrice), discount:pct!==null && pct<=10000 ? pct/100 : null,
      productLink:safeLink(source,row.url), storeLink:best?'':safeLink('store',row.storeUrl),
      clearance:(best ? row.isClearance : row.clearance)===true, scope:row.priceScope
    };
  }
  const staples = row => stockRow(row,'staples');
  const bestbuy = row => stockRow(row,'bestbuy');

  function walmart(row) {
    if (row?.priceScope!=='online_listing' || row.currency!=='CAD' || !price(row.price)
      || !text(row.title,600) || !identifier(row.productId) || !dated(row.observedAt)) return null;
    const discount = parse(row.referenceSavingsPct);
    const status = row.availability;
    return {source:'walmart',scope:'online_listing',name:text(row.title,600),brand:text(row.brand),
      sku:String(row.productId),offerId:text(row.offerId,80),seller:text(row.sellerName),
      price:price(row.price),regular:price(row.referencePrice),date:row.observedAt,
      discount:discount!==null && discount<=10000 ? discount/100 : null,
      clearance:row.isClearance===true,onPage:row.foundOnClearancePage===true,
      available:typeof row.inStock==='boolean' ? row.inStock :
        status==='IN_STOCK' ? true : status==='OUT_OF_STOCK' ? false : null,
      availability:text(row.availabilityText),city:text(row.observedLocation?.city,100),
      sponsored:row.isSponsored===true,productLink:safeLink('walmart',row.url)};
  }

  function comparison(row,source) {
    const amazon = source==='amazon';
    if (row?.currency!=='CAD' || !price(row.price) || !text(row.title,600) || !dated(row.scrapedAt)
      || (amazon ? row.marketplace!=='amazon.ca' || !/^[A-Z0-9]{10}$/.test(text(row.asin))
        : source!=='google' || row.searchQuery?.countryCode!=='ca')) return null;
    return {
      source, name:text(row.title,600), date:row.scrapedAt, price:price(row.price),
      ref:amazon?row.asin:text(row.offerId,64), merchant:amazon?'':text(row.merchant),
      sponsored:amazon && row.isSponsored===true, condition:text(row.condition), delivery:text(row.delivery),
      productLink:safeLink(source,amazon?'https://www.amazon.ca/dp/'+row.asin:row.productLink)
    };
  }

  // Strict comma-delimited actor exports, with doubled quotes and embedded newlines.
  function readCSV(raw) {
    const records = [];
    let header, row = [], value = '', quoted = false, ended = false;
    const input = raw.replace(/^\uFEFF/,'')+'\n';
    for (let n=0;n<input.length;n++) {
      const ch = input[n];
      if (quoted) {
        if (ch!=='"') value+=ch;
        else if (input[n+1]==='"') { value+='"'; n++; }
        else { quoted = false; ended = true; }
      } else if (ch===',' || ch==='\n' || ch==='\r') {
        if (row.length>=512 || records.length>=50000) throw Error();
        row.push(value);
        value = '';
        ended = false;
        if (ch===',') continue;
        if (row.length!==1 || row[0]) {
          if (!header) {
            header = row;
            if (new Set(header).size!==header.length) throw Error();
          } else {
            if (row.length!==header.length) throw Error();
            const item = Object.fromEntries(header.map((k,i)=>[k,row[i]]));
            for (const k of ['quantity','stockQuantity']) if (/^\d+$/.test(item[k])) item[k]=Number(item[k]);
            records.push(item);
          }
        }
        row = [];
      } else if (ended || (ch==='"' && value)) throw Error();
      else if (ch==='"') quoted = true;
      else value+=ch;
    }
    if (quoted || !header) throw Error();
    return records;
  }

  return { staples, bestbuy, walmart, comparison, safeLink, readCSV, parse, expenses, landed, local, order, csv };
})();

if (typeof module !== 'undefined') module.exports = margin;
