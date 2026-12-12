"""Optional browser checks using installed Chrome and Python Playwright."""
import csv
import json
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PREFIX = '/open-margin/'
ASSETS = set((ROOT / 'site-files.txt').read_text().splitlines())


class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if not self.path.startswith(PREFIX) or self.path[len(PREFIX):] not in ASSETS | {''}:
            return self.send_error(404)
        self.path = self.path[len(PREFIX)-1:]
        return super().do_GET()

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, *args):
        pass


def exercise(browser, url, width):
    mobile = width < 600
    context = browser.new_context(viewport={'width': width, 'height': 640 if width==320 else 844 if mobile else 920},
                                  is_mobile=mobile, has_touch=mobile)
    p = context.new_page()
    p.set_default_timeout(4000)
    errors = []
    p.on('pageerror', lambda err: errors.append(str(err)))
    context.on('request', lambda r: errors.append(r.url) if not r.url.startswith(url) else None)
    p.goto(url)
    p.wait_for_function("navigator.serviceWorker.ready.then(r => r.scope === location.href)")
    cached = p.evaluate("""async () => (await Promise.all((await caches.keys()).map(async key =>
        (await (await caches.open(key)).keys()).map(req => req.url)))).flat()""")
    assert set(cached) == {url + name for name in (ASSETS - {'sw.js'}) | {''}}
    context.set_offline(True)
    p.reload()
    click = p.click

    def fill(key, value):
        p.fill(f'[data-key="{key}"]', value)

    def shot(name):
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'), name
        if len(sys.argv) > 1:
            p.screenshot(path=str(Path(sys.argv[1]) / f'{name}-{width}.png'), full_page=True)

    def contains(selector, text):
        assert text in p.inner_text(selector), p.inner_text(selector)

    contains('#demo','Nov 7, 2026')
    assert p.is_visible('#access') and not p.input_value('#access')
    shot('welcome')
    click('#demo')
    shot('demo-results')
    click('#matches article:first-child summary')
    click('#matches article:first-child [data-inspect]')
    contains('.gap', '$70.03')
    shot('local')
    click('[data-match="Reject"]')
    contains('.gap', 'Excluded')
    click('[data-match="Accept"]')
    fill('sale', '85')
    fill('target', '10')
    fill('shipping', '6.37')
    contains('#results', '—')
    click('[data-act="zero"]')
    contains('#results', '$68.63')
    contains('#results', '$28.67')
    click('[data-act="save"]')
    click('[data-item="printer"]')
    contains('.gap', '$65.02')
    contains('.stock', 'Store 9')
    contains('#results', '—')
    shot('printer')
    click('[data-act="home"]')
    contains('#resume','Resume desk')
    click('#resume')
    contains('.gap','$65.02')
    p.reload()
    assert not p.locator('#welcome').count()
    contains('.gap','$65.02')
    contains('.count','1')
    click('[data-item="controller"]')
    contains('#results', '$28.67')
    click('[data-act="add"]')
    p.fill('#name', '=1+1 <img src=x>')
    p.fill('#notes', '@note')
    click('#manual button')
    contains('.own', '<img src=x>')
    assert not p.locator('.own img').count()
    fill('buy', '10')
    fill('sale', '5')
    click('[data-act="zero"]')
    contains('#results', '−$5.00')
    click('[data-act="save"]')
    click('[data-act="upload"]')

    def upload(content):
        p.set_input_files('#file', {'name': 'stock.json', 'mimeType':'application/json',
                                    'buffer':content.encode()})

    upload('bad json')
    p.get_by_text('Choose a valid JSON array', exact=False).wait_for()
    row = dict(sku='3125541', title='Controller <img src=x>', storeId='67', city='London',
               quantity=1, stockStatus='in_stock', salePrice=49.96, currency='CAD',
               priceScope='retailer_online', observedAt='2026-11-07T17:23:53.665124+00:00',
               image='https://example.invalid/x')
    upload(json.dumps([row, dict(row,currency='USD'), None]))
    p.get_by_text('1 valid CAD rows',exact=False).wait_for()
    click('#load')
    click('#matches article:first-child summary')
    click('#matches article:first-child [data-inspect]')
    contains('.own','Store 67')
    assert not p.locator('.own img').count()
    assert p.input_value('[data-key="buy"]') == '49.96'
    shot('loaded')
    click('[data-view="sourcing"]')
    shot('sourcing')
    fill('quantity', '2')
    p.select_option('#variant','4')
    contains('#goods','¥15.00')
    fill('rate','0.2')
    fill('freight','3')
    click('[data-act="zero"]')
    contains('#results','¥9.00')
    contains('#results','CAD $3.60')
    fill('quantity','3')
    contains('#results','—')
    fill('quantity','2')
    contains('#results','¥9.00')
    click('[data-act="home"]')
    click('#resume')
    contains('#results','¥9.00')
    click('[data-act="save"]')
    click('[data-item="950407086235"]')
    contains('#issue','quote')
    fill('quote','10')
    contains('#goods','¥20.00')
    p.select_option('#variant','4')
    contains('#issue','Out of stock')
    p.reload()
    contains('#issue','Out of stock')
    click('[data-act="list"]')
    shot('shortlist')
    with p.expect_download() as download:
        click('[data-act="export"]')
    with download.value.path().open(encoding='utf-8-sig') as file:
        rows = list(csv.DictReader(file))
    assert len(rows) == 3
    assert rows[0]['net_cad']=='28.67' and rows[0]['title_match_review']=='Accept'
    assert rows[1]['item'].startswith("'=") and rows[1]['notes']=="'@note"
    assert rows[2]['total_cny']=='18' and rows[2]['total_cad']=='3.6'
    click('[data-open="controller"]')
    contains('#results','$28.67')
    click('[data-act="about"]')
    click('[data-act="clear"]')
    click('[data-act="reset"]')
    contains('.count','0')
    # An earlier preview kept one set of inputs per offer.
    previous = dict(view='sourcing',local='controller',sourcing='996250693948',quantity='2',rate='',
                    saved=['996250693948'],own=[],forms={'996250693948': dict(variant=4,freight='3')})
    p.evaluate("""old => {
        localStorage.removeItem('open-margin.v2');
        localStorage.setItem('open-margin.v1',JSON.stringify(old));
    }""",previous)
    p.reload()
    contains('#goods','¥15.00')
    assert p.input_value('[data-key="freight"]') == '3'
    assert p.evaluate("localStorage.getItem('open-margin.v1')") is None
    assert not errors, errors
    context.close()
    print(f'PASS {width}px offline, calculator, imports, shortlist and CSV')


if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1', 0), Handler) as server, sync_playwright() as playwright:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        chrome = playwright.chromium.launch(channel='chrome', headless=True)
        try:
            for size in [1366,390,320]:
                exercise(chrome, f'http://127.0.0.1:{server.server_port}{PREFIX}', size)
        finally:
            chrome.close()
            server.shutdown()
