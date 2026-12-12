"""Mock-only Staples browser checks. No real actor, key or external network."""
import csv
import json
import secrets
import sys
import threading
from pathlib import Path
from urllib.parse import parse_qs, urlsplit
from playwright.sync_api import sync_playwright
from browser import Handler, PREFIX, ThreadingHTTPServer


def exercise_search(browser, url, width):
    context = browser.new_context(viewport={'width':width,'height':640 if width==320 else 830},
                                  is_mobile=width<600, has_touch=width<600)
    page = context.new_page()
    page.set_default_timeout(6000)
    errors, calls, logs = [], [], []
    token = 'mock-' + secrets.token_hex(12)
    mode = 'success'
    row = dict(sku='3125541', title='=test <img src=x>', storeId='67', city='London',
               quantity=1, stockStatus='in_stock', salePrice=49.96, currency='CAD',
               priceScope='retailer_online', observedAt='2026-11-07T17:23:53Z',
               clearance=True, image='https://example.invalid/x')
    ads = [row,dict(row,quantity=3,observedAt='2026-11-07T18:00:00Z'),
           dict(row,storeId='9',title='Different store'), dict(row,currency='USD'),
           dict(row,sku='3',quantity=0,stockStatus='out_of_stock'),
           dict(row,clearance=False,sku='2'), None]
    job = dict(id='mockRun', status='SUCCEEDED', defaultDatasetId='mockDataset',
               statusMessage='Delivered rows. Some stores are missing.')

    def intercept(route):
        req = route.request
        if req.url.startswith(url):
            return route.continue_()
        if not req.url.startswith('https://api.apify.com/v2/'):
            errors.append('unexpected external URL')
            return route.abort()
        if token in req.url or token in (req.post_data or ''):
            errors.append('credential outside header')
        if req.headers.get('authorization') != 'Bearer ' + token:
            errors.append('wrong authorization')
        if 'cookie' in req.headers or 'referer' in req.headers:
            errors.append('ambient data')
        parsed = urlsplit(req.url)
        calls.append((req.method,parsed.path,parse_qs(parsed.query),req.post_data_json))
        if mode=='redirect':
            return route.fulfill(status=307, headers={'Location':'https://api.apify.com/never'})
        if mode=='denied':
            return route.fulfill(status=403, body=token)
        if mode=='reflect':
            return route.fulfill(json={'data':dict(job, statusMessage=token)})
        if mode=='invalid':
            return route.fulfill(json={'data':dict(job, defaultDatasetId='../../bad')})
        if mode=='failed':
            return route.fulfill(json={'data':dict(job,status='FAILED')})
        if mode=='network':
            return route.abort()
        if req.method=='POST' and mode in ('success','cancel'):
            return route.fulfill(json={'data':dict(job,status='RUNNING')})
        if parsed.path.endswith('/items'):
            if mode=='empty':
                return route.fulfill(json=[])
            if mode=='row-reflect':
                return route.fulfill(json=[dict(row, title=token)])
            return route.fulfill(json=ads)
        return route.fulfill(json={'data':job})

    # Only the loopback server is allowed through. Browser DNS is also blocked.
    context.route('**/*',intercept)
    page.on('pageerror',lambda err: errors.append('page error'))
    page.on('console',lambda msg:logs.append(msg.text))
    page.add_init_script("""{
      const original = window.fetch;
      window.optionsSeen = [];
      window.fetch = (url, options) => {
        const {cache, credentials, redirect, referrerPolicy} = options;
        window.optionsSeen.push([cache,credentials,redirect,referrerPolicy]);
        return original(url, options);
      };
    }""")
    page.goto(url)
    page.wait_for_function('navigator.serviceWorker.ready.then(() => true)')
    page.reload()
    click = page.click

    def check_private():
        assert token not in page.content()
        assert token not in ''.join(logs)
        assert token not in page.evaluate('JSON.stringify([localStorage, sessionStorage])')
        assert 'N6A 1A1' not in page.evaluate('JSON.stringify(localStorage)')
        assert page.evaluate("""async () => {
          for (const name of await caches.keys()) {
            for (const r of await (await caches.open(name)).keys()) {
              if (!r.url.startsWith(location.href) || r.headers.has('Authorization')) return false;
            }
          }
          return true;
        }""")
        for options in page.evaluate('optionsSeen'):
            assert options==['no-store','omit','error','no-referrer']
        assert not errors, errors

    def shot(name):
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert page.evaluate("!lookup.open || lookup.scrollWidth <= lookup.clientWidth")
        if len(sys.argv)>1:
            page.screenshot(path=str(Path(sys.argv[1])/f'{name}-{width}.png'))

    def review():
        if not page.is_visible('#welcome'):
            click('[data-act="search"]')
        assert not page.input_value('#access')
        page.fill('#access',token)
        page.fill('#postal','n6a1a1')
        click('#review')
        assert page.is_disabled('#start')
        assert 'maxTotalChargeUsd=0.02' in page.text_content('#lookup pre')
        assert 'N6A 1A1' in page.text_content('#lookup pre')
        page.check('#consent')

    def start():
        # Simulate a double tap on the original control.
        page.eval_on_selector('#start','el => { el.click(); el.click(); }')

    assert page.is_visible('#access') and page.is_visible('#demo')
    assert page.evaluate("document.querySelector('#demo').getBoundingClientRect().bottom <= innerHeight")
    assert page.get_attribute('#access','type')=='password'
    assert page.get_attribute('#access','autocomplete')=='off'
    shot('first-visit')
    click('.guide summary')
    assert page.get_attribute('.guide a','href')=='https://apify.com/sign-up?fpr=automatic&fp_sid=open-margin'
    assert 'commission' in page.inner_text('.guide')
    assert 'automatic/staples-ca-store-stock' in page.inner_text('.guide')
    assert 'Restricted access' in page.inner_text('.guide')
    shot('guide')
    click('#to-field')
    assert page.evaluate("document.activeElement.id==='access'")
    page.fill('#postal','bad')
    click('#review')
    assert 'postal code' in page.inner_text('#location-error')
    page.fill('#postal','N6A 1A1')
    click('#review')
    assert 'token' in page.inner_text('#location-error')
    page.fill('#access',token)
    click('#erase')
    assert not page.input_value('#access') and not page.is_visible('#erase')
    page.fill('#access',token)
    page.reload()
    assert not page.input_value('#access')
    review()
    shot('review')
    click('#edit')
    assert not page.input_value('#access')
    review()
    page.keyboard.press('Escape')
    assert not page.input_value('#access')
    check_private()
    page.fill('#access',token)
    click('#demo')
    click('#matches article:first-child summary')
    click('#matches article:first-child [data-inspect]')
    assert not page.locator('#access').count()
    assert 'Nov 7, 2026' in page.inner_text('.meta')
    shot('desk')
    click('[data-item="printer"]')
    click('[data-act="home"]')
    assert not page.input_value('#access')
    page.fill('#access',token)
    click('#resume')
    assert 'Store 9' in page.inner_text('.stock')
    page.reload()
    assert not page.locator('#access').count()
    assert 'Store 9' in page.inner_text('.stock')
    check_private()
    assert not calls
    review()
    assert not calls
    start()
    page.wait_for_selector('#matches')
    assert [r[:2] for r in calls]==[
        ('POST','/v2/acts/automatic~staples-ca-store-stock/runs'),
        ('GET','/v2/actor-runs/mockRun'),
        ('GET','/v2/datasets/mockDataset/items')]
    assert calls[0][2]=={'maxTotalChargeUsd':['0.02'],'timeout':['300'],'memory':['512'],'restartOnError':['false']}
    assert calls[0][3]==dict(postalCode='N6A 1A1',radiusKm=25,clearanceOnly=True,onlyInStock=True,
                             maxProducts=40,maxStores=5,maxItems=20,sortBy='discount',mode='full')
    assert calls[-1][2]['limit']==['20']
    assert 'Partial' in page.inner_text('#finder')
    assert page.locator('#matches input').count()==2
    assert not page.locator('#matches img').count()
    assert '3 units' in page.inner_text('#matches')
    click('#all')
    shot('matches')
    click('#accept')
    assert 'mockDataset' in page.inner_text('.own')
    click('[data-act="save"]')
    click('[data-act="list"]')
    with page.expect_download() as download:
        click('[data-act="export"]')
    path=download.value.path()
    assert token not in path.read_text()
    with path.open(encoding='utf-8-sig') as f:
        entry=next(csv.DictReader(f))
        assert entry['item'].startswith("'=") and entry['run_id']=='mockRun'
        assert entry['dataset_id']=='mockDataset' and entry['coverage']=='Potentially partial'
    click('[data-act="close"]')
    assert len(calls)==3
    check_private()
    mode='cancel'
    review()
    start()
    page.wait_for_selector('#run-link a[href$="mockRun"]')
    click('#stop')
    assert 'Stopped waiting' in page.inner_text('#lookup')
    click('#done')
    page.wait_for_timeout(2650)
    assert len(calls)==4
    click('[data-act="desk"]')
    for mode,expected,count in [('empty','No eligible rows',2),('denied','permission',1),
                                 ('failed','failed',1),('redirect','interrupted',1),
                                 ('reflect','unsafe',1),('row-reflect','unsafe',2),
                                 ('network','interrupted',1),('invalid','invalid',1)]:
        before=len(calls)
        review()
        start()
        page.wait_for_selector('#done')
        assert expected in page.inner_text('#lookup'),mode
        assert len(calls)==before+count, mode
        check_private()
        click('#done')
        click('[data-act="desk"]')
        assert 'mockDataset' in page.inner_text('.own')
    assert not errors
    context.close()
    print(f'PASS {width}px mock-only Staples flow, request limits, privacy, cancellation, recovery')


if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),Handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        chrome=pw.chromium.launch(channel='chrome',headless=True,
                 args=['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
        try:
            for width in [1366,390,320]:
                exercise_search(chrome,f'http://127.0.0.1:{server.server_port}{PREFIX}',width)
        finally:
            chrome.close()
            server.shutdown()
