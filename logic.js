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
  // Whitelist fields from one product × store observation. Never retain supplied URLs.
  function staples(row) {
    const text = (v, limit) => typeof v === 'string' && v.trim() && v.length <= limit;
    const identifier = v => ['number','string'].includes(typeof v) && /^[\w-]{1,40}$/.test(v);
    if (row?.currency !== 'CAD' || row.priceScope !== 'retailer_online'
      || !text(row.title, 400) || !text(row.city, 100)
      || !identifier(row.sku) || !identifier(row.storeId)
      || !text(row.observedAt, 50) || !/^\d{4}-\d\d-\d\d(?:T.*)?$/.test(row.observedAt)
      || !Number.isFinite(Date.parse(row.observedAt))
      || new Date(row.observedAt.slice(0,10)).toJSON()?.slice(0,10) !== row.observedAt.slice(0,10)
      || !Number.isSafeInteger(row.quantity) || row.quantity < 0
      || row.stockStatus !== (row.quantity ? 'in_stock' : 'out_of_stock')
      || !['number','string'].includes(typeof row.salePrice) || !parse(row.salePrice)) return null;
    return { name: row.title.trim(), sku: String(row.sku), price: String(row.salePrice),
      city: row.city.trim(), date: row.observedAt,
      stores: ['Store ' + row.storeId + ' · ' + row.quantity + (row.quantity === 1 ? ' unit' : ' units')] };
  }

  return { staples, parse, expenses, landed, local, order, csv };
})();

if (typeof module !== 'undefined') module.exports = margin;
