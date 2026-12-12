"""Two-source searches and saved history. Intercept everything outside loopback."""
import csv
import secrets
import sys
import threading
from pathlib import Path
from urllib.parse import urlsplit, parse_qs
from playwright.sync_api import sync_playwright
from browser import Handler, PREFIX, ThreadingHTTPServer


def exercise(browser,url,width):
    context = browser.new_context(viewport={'width':width,'height':640 if width==320 else 860},
                                  is_mobile=width<600,has_touch=width<600)
    p = context.new_page()
    p.set_default_timeout(5000)
    key = 'mock-'+secrets.token_hex(12)
    errors, calls, logs = [], [], []
    turn = 0
    slugs = ['staples-ca-store-stock','bestbuy-ca-store-stock','amazon-search-scraper','google-shopping-scraper']
    caps = ['0.02','0.015','0.02','0.016']
    dates = ['2026-11-07T17:23:53Z','2026-11-08T18:00:00Z']
    base = dict(sku='1234',storeId='9',city='Toronto',title='Tablet',currency='CAD',
                stockStatus='in_stock',observedAt=dates[0],regularPrice=500,discountPct=20,salePrice=400,
                distanceKm=1.6,brand='Test',storeName='Store Name',address='Street',province='ON')
    staples = dict(base,quantity=2,priceScope='retailer_online',clearance=True,pickupMessage='Ready now',
                   url='https://www.staples.ca/products/1234-en-tablet?ref=t',
                   storeUrl='https://stores.staples.ca/on/toronto/office-supplies-ca-9.html')
    best = dict(base,stockQuantity=3,priceScope='national_online',isClearance=True,modelNumber='ABC-100',
                pickupStatus='InStock',upc='0001234',url='https://www.bestbuy.ca/en-ca/product/tablet/1234')
    amazon = dict(title='Tablet <img src=x>',price=420,currency='CAD',marketplace='amazon.ca',
                  asin='B000000001',isSponsored=True,scrapedAt=dates[1])
    google = dict(title='Tablet',price=430,currency='CAD',searchQuery={'countryCode':'ca'},
                  productLink='https://www.google.com/search?ibp=oshop&gl=ca&prds=catalogid%3A123',
                  merchant='Store A',condition='New',offerId='123',scrapedAt=dates[1])

    def intercept(route):
        req = route.request
        if req.url.startswith(url):
            return route.continue_()
        if not req.url.startswith('https://api.apify.com/v2/'):
            errors.append('outside connection')
            return route.abort()
        if (key in req.url or key in (req.post_data or '') or req.headers.get('authorization')!='Bearer '+key
                or 'cookie' in req.headers or 'referer' in req.headers):
            errors.append('wrong authorization or ambient data')
        parsed = urlsplit(req.url)
        calls.append((req.method,parsed.path,parse_qs(parsed.query),req.post_data_json))
        if req.method=='POST':
            i = slugs.index(parsed.path.split('~')[1].split('/')[0])
            if turn==1 and i==0:
                return route.fulfill(status=403,body=key)
            status = 'RUNNING' if turn==2 and i==0 else 'SUCCEEDED'
            return route.fulfill(json={'data':dict(id=f'run{i}',defaultDatasetId=f'data{i}',status=status)})
        if not parsed.path.endswith('/items'):
            errors.append('unexpected status or retry')
            return route.abort()
        i = int(parsed.path.split('/')[-2][-1])
        if turn:
            updated = dict(best,salePrice=395,stockQuantity=4,observedAt=dates[1])
        else:
            updated = best
        rows = [[staples],[updated,updated,dict(best,sku='88',isClearance=False)],
                [amazon,dict(amazon,marketplace='amazon.com'),dict(amazon,currency='USD')],
                [google,dict(google,searchQuery={'countryCode':'gb'}),dict(google,currency='USD')]]
        return route.fulfill(json=rows[i])

    def shot(name):
        assert p.evaluate("""() => [document.documentElement,...document.querySelectorAll('dialog[open]')]
                .every(el=>el.scrollWidth<=el.clientWidth)"""),name
        if len(sys.argv)>1:
            p.screenshot(path=str(Path(sys.argv[1])/f'{name}-{width}.png'))

    def verify(count):
        assert len(calls)==count,calls
        assert key not in p.content() and key not in ''.join(logs)
        assert key not in p.evaluate("JSON.stringify([localStorage,sessionStorage])")
        assert not errors,errors

    def approve(indices,save=False):
        before = len(calls)
        p.fill('#access',key)
        click('#review')
        assert p.is_disabled('#start')
        requests = p.locator('#lookup pre').all_text_contents()
        assert len(requests)==len(indices)
        for req,i in zip(requests,indices):
            assert slugs[i] in req and 'maxTotalChargeUsd='+caps[i] in req
        if save:
            assert not p.is_checked('#remember')
            p.check('#remember')
        elif p.locator('#remember').count():
            assert p.is_checked('#remember')
        p.check('#consent')
        verify(before)
        shot('approve-'+str(indices[0]))
        p.eval_on_selector('#start','el=>{el.click();el.click()}')
        if turn==2:
            p.get_by_text('Results ready').wait_for()
            click('#stop')
        p.wait_for_selector('#matches')
        posts = [c for c in calls[before:] if c[0]=='POST']
        assert len(posts)==len(indices)
        for i in indices:
            post = next(c for c in posts if slugs[i] in c[1])
            assert post[2]==dict(maxTotalChargeUsd=[caps[i]],memory=['512'],timeout=['300'],restartOnError=['false'])
            assert post[3]['maxItems']==(20 if i<2 else 5)
            if i==1:
                assert post[3]['storeTypes']==['regular'] and post[3]['includeOutOfStock'] is False
                assert post[3]['postalCode']=='M5V 3L9' and post[3]['radiusKm']==10
            if i==2:
                assert post[3]['keywords']==['ABC-100'] and post[3]['marketplace']=='amazon.ca'
            if i==3:
                assert post[3]['queries']==['ABC-100'] and post[3]['countryCode']=='ca'
        for method,path,params,_ in calls[before:]:
            if method=='GET':
                assert params['limit']==(['20'] if int(path.split('/')[-2][-1])<2 else ['5'])

    context.route('**/*',intercept)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda msg:logs.append(msg.text))
    p.goto(url)
    p.wait_for_function('navigator.serviceWorker.ready.then(()=>true)')
    click = p.click
    click('[value="staples"]')
    assert p.is_disabled('#review')
    click('[value="bestbuy"]')
    assert 'staples' not in p.text_content('#permissions')
    click('[value="staples"]')
    assert '0.035' in p.inner_text('.price-note') and '0.7%' in p.inner_text('.price-note')
    p.fill('#postal','M5V3L9')
    p.select_option('#radius','10')
    approve([0,1],save=True)
    assert p.locator('#matches input').count()==2
    click('#matches article:first-child summary')
    click('#matches article:last-child summary')
    assert '20% off' in p.inner_text('#matches') and 'Ready now' in p.inner_text('#matches')
    assert '1.6 km' in p.inner_text('#matches') and 'ABC-100' in p.inner_text('#matches')
    assert p.get_attribute('#matches a','href')=='https://www.staples.ca/products/1234-en-tablet'
    shot('two-stores')
    p.check('#matches input[value="1"]')
    click('#accept')
    assert 'Best Buy' in p.inner_text('.own') and 'National online' in p.inner_text('.own')
    assert 'Store 9' in p.inner_text('.own') and 'InStock' in p.inner_text('.own')
    p.fill('[data-key="sale"]','444')
    verify(4)
    click('[data-act="compare"]')
    assert p.input_value('#query')=='Test ABC-100'
    p.fill('#access',key)
    p.keyboard.press('Escape')
    assert not p.locator('#access').count()
    click('[data-act="compare"]')
    assert not p.input_value('#access')
    p.fill('#query','ABC-100')
    click('[value="google"]')
    assert '0.036' in p.inner_text('.price-note') and '0.72%' in p.inner_text('.price-note')
    shot('compare-setup')
    approve([2,3])
    assert p.locator('#matches input').count()==2 and not p.locator('#matches img').count()
    assert 'Sponsored' in p.inner_text('#matches') and 'Store A' in p.inner_text('#matches')
    assert p.is_disabled('#accept')
    p.check('#matches input[value="1"]')
    shot('comparison')
    click('#accept')
    assert p.input_value('[data-key="sale"]')=='444' and 'Store A' in p.inner_text('.ask-panel')
    click('[data-act="save"]')
    p.reload()
    assert 'Store A' in p.inner_text('.ask-panel')
    click('[data-act="list"]')
    with p.expect_download() as download:
        click('[data-act="export"]')
    path = download.value.path()
    assert key not in path.read_text() and 'M5V 3L9' not in path.read_text()
    with path.open(encoding='utf-8-sig') as f:
        entry = next(csv.DictReader(f))
        assert entry['source']=='Best Buy Canada' and entry['model']=='ABC-100'
        assert entry['confirmed_ask_cad']=='430' and entry['expected_cad']=='444'
    click('[data-act="close"]')
    click('[data-act="unmatch"]')
    assert 'Store A' not in p.inner_text('.ask-panel')
    verify(8)
    turn=1
    click('[data-act="history"]')
    click('[data-repeat]')
    assert p.input_value('#postal')=='M5V 3L9' and not p.input_value('#access')
    assert p.input_value('#radius')=='10'
    approve([0,1])
    click('#matches article:first-child summary')
    assert 'permission' in p.inner_text('#finder') and '1 prior' in p.inner_text('#finder')
    assert '−$5.00 CAD · +1 unit' in p.inner_text('#matches')
    shot('partial')
    p.reload()
    click('[data-act="history"]')
    click('#lookup details summary')
    assert 'unknown' in p.inner_text('#lookup') and '−$5.00 CAD' in p.inner_text('#lookup')
    shot('history')
    verify(11)
    turn=2
    click('[data-repeat]')
    approve([0,1])
    click('#matches article:first-child summary')
    assert 'Stopped waiting' in p.inner_text('#finder') and 'No newer' in p.inner_text('#matches')
    click('[data-act="history"]')
    click('[data-forget]')
    assert 'No searches' in p.inner_text('#lookup')
    assert 'M5V 3L9' not in p.evaluate('JSON.stringify(localStorage)')
    click('#dismiss')
    context.set_offline(True)
    p.reload()
    click('[data-act="upload"]')
    content = ('title,city,sku,storeId,stockQuantity,stockStatus,currency,salePrice,priceScope,observedAt\n'
               '"USB, ""tablet""",Toronto,55,88,2,in_stock,CAD,35,national_online,2026-11-10\n')
    p.set_input_files('#file',dict(name='stock.csv',mimeType='text/csv',buffer=content.encode()))
    click('#load')
    click('#matches article:first-child summary')
    click('#matches article:first-child [data-inspect]')
    assert 'USB, "tablet"' in p.inner_text('.own') and 'Best Buy' in p.inner_text('.own')
    verify(14)
    context.close()
    print(f'PASS {width}px dual store and comparison searches, consent, partials, saved history, offline CSV')


if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),Handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        chrome=pw.chromium.launch(channel='chrome',headless=True,
                 args=['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
        try:
            for width in [1366,390,320]:
                exercise(chrome,f'http://127.0.0.1:{server.server_port}{PREFIX}',width)
        finally:
            chrome.close()
            server.shutdown()
