"""Mock-only stock finder walkthrough. Chrome DNS cannot reach external sites."""
import json
import secrets
import sys
import threading
from pathlib import Path
from urllib.parse import urlsplit, parse_qs
from playwright.sync_api import sync_playwright
from browser import Handler, PREFIX, ThreadingHTTPServer


def exercise(browser,url,width):
    context = browser.new_context(viewport={'width':width,'height':640 if width==320 else 844},
                                  is_mobile=width<600,has_touch=width<600)
    p = context.new_page()
    p.set_default_timeout(6000)
    token = 'mock-'+secrets.token_hex(12)
    calls, errors = [], []
    failed = False
    glue = dict(sku='1234567',title='School glue',city='London',brand='Stick',quantity=2,
                stockStatus='in_stock',currency='CAD',salePrice=3.25,priceScope='retailer_online',
                observedAt='2026-11-07T14:00:00Z',distanceKm=0.25,storeId='067',userId='privateUser',
                pickupMessage='Ready today',address='Private Street',clearance=True,private='rawField')
    pen = dict(glue,sku='7654321',title='Blue pen',brand='Writing',quantity=1,storeId='9')
    walmart = dict(productId='5ZW1TWC2CEKP',offerId='privateOffer',title='School glue',sellerName='Shop',
                   price=4.25,currency='CAD',priceScope='online_listing',availability='IN_STOCK',
                   observedAt=glue['observedAt'],foundOnClearancePage=True,isClearance=None,
                   observedLocation=dict(city='Ottawa',postalCode='K1A 0B1',storeId='privateStore'),
                   url='https://www.walmart.ca/en/ip/Test/5ZW1TWC2CEKP')

    def intercept(route):
        req = route.request
        if req.url.startswith(url):
            return route.continue_()
        if not req.url.startswith('https://api.apify.com/v2/'):
            errors.append('outside call')
            return route.abort()
        if token in req.url or token in (req.post_data or '') or req.headers.get('authorization')!='Bearer '+token:
            errors.append('token handling')
        path = urlsplit(req.url)
        calls.append((req.method,path.path,parse_qs(path.query),req.post_data_json))
        if req.method=='POST':
            if failed:
                return route.fulfill(status=402,body=token)
            retailer = path.path.split('~')[1].split('-')[0]
            return route.fulfill(json={'data':dict(status='SUCCEEDED',id=retailer+'Run',
                                                   defaultDatasetId=retailer+'Dataset')})
        source = path.path.split('/')[-2].split('Dataset')[0]
        if source=='staples':
            rows = [glue,pen] if calls[-2][3]['clearanceOnly'] else [dict(glue,clearance=False)]
        elif source=='bestbuy':
            rows = [dict(glue,priceScope='national_online',stockQuantity=4,isClearance=False)]
        else:
            rows = [walmart,dict(walmart,currency='USD')]
        return route.fulfill(json=rows)

    def shot(name):
        assert p.evaluate("""() => [document.documentElement,...document.querySelectorAll('dialog[open]')]
                .every(el=>el.scrollWidth<=el.clientWidth)"""),name
        if len(sys.argv)>1:
            p.screenshot(path=str(Path(sys.argv[1])/f'{name}-{width}.png'),full_page=True)

    def verify(n):
        assert len(calls)==n,calls
        assert token not in p.content()
        assert token not in p.evaluate('JSON.stringify([sessionStorage,localStorage])')
        session = p.evaluate('JSON.stringify(sessionStorage)')
        for field in ['privateStore','Private Street','N6A 1A1','staplesRun','Dataset','rawField',
                      'privateOffer','K1A 0B1','privateUser','Ready today','https://','postalCode','runId','datasetId']:
            assert field not in session,field
        assert not errors,errors

    def submit(n):
        if p.is_visible('#postal'):
            p.fill('#postal','N6A 1A1')
        p.fill('#access',token)
        click('#review')
        assert p.is_disabled('#start')
        p.check('#consent')
        verify(n)
        click('#start')
        p.wait_for_selector('#done' if failed else '#finder')

    context.route('**/*',intercept)
    p.on('pageerror',lambda err:errors.append(str(err)))
    p.goto(url)
    p.wait_for_function('navigator.serviceWorker.ready.then(()=>true)')
    click = p.click
    assert not p.is_checked('[value="walmart"]')
    submit(0)
    assert 'School glue' in p.inner_text('#matches') and 'Razer' not in p.inner_text('#desk')
    assert not p.locator('.calculator').count()
    click('article:first-child summary')
    assert 'Private Street' in p.inner_text('#matches')
    shot('school-glue')
    click('article:first-child [data-back]')
    p.fill('#filter','writing')
    assert p.locator('article').count()==1
    p.fill('#filter','1234567')
    assert 'School glue' in p.inner_text('#matches')
    click('#reset-filter')
    p.select_option('#stock','multi')
    assert p.locator('article').count()==1
    click('article summary')
    click('article [data-inspect]')
    assert 'Razer' not in p.inner_text('#desk')
    assert 'Back to results (2)' in p.inner_text('.back-results')
    shot('return-from-desk')
    p.reload()
    click('[data-act=last]')
    assert p.locator('article').count()==2 and 'Private Street' not in p.inner_text('#matches')
    click('[data-act=search]')
    assert 'View last results (2)' in p.inner_text('#last')
    p.fill('#access',token)
    click('#last')
    context.set_offline(True)
    p.reload()
    assert p.locator('article').count()==2
    assert 'Store 067' in p.inner_text('#matches') and 'Store 9' in p.inner_text('#matches')
    p.fill('#filter','1234567')
    assert p.locator('article').count()==1 and 'School glue' in p.inner_text('#matches')
    click('article summary')
    shot('restored')
    verify(2)
    context.set_offline(False)
    click('[data-act=search]')
    failed=True
    submit(2)
    click('#done')
    assert p.locator('article').count()==2
    verify(3)
    failed=False
    click('[data-act=search]')
    click('#find')
    p.fill('#term','school glue')
    click('[value=walmart]')
    assert '0.035' in p.inner_text('.price-note')
    shot('keywords')
    click('[value=walmart]')
    submit(3)
    assert calls[3][3]['searchQuery']=='school glue' and not calls[3][3]['clearanceOnly']
    assert p.locator('article').count()==1
    click('[data-act=search]')
    click('#find')
    p.select_option('#by','sku')
    assert p.is_disabled('[value=walmart]')
    click('[value=staples]')
    click('[value=bestbuy]')
    p.fill('#term','1234567')
    submit(5)
    assert calls[5][3]['products']==['1234567'] and not calls[5][3]['clearanceOnly']
    assert '4 units' in p.inner_text('#matches')
    for mode in ['browse','find']:
        click('[data-act=search]')
        click('[value=staples]')
        click('[value=walmart]')
        assert not p.is_visible('#postal')
        if mode=='find':
            click('#find')
            p.fill('#term','school glue')
        before=len(calls)
        submit(before)
        expected = dict(maxItems=20,maxPages=1)
        if mode=='find':
            expected['searchQueries']=['school glue']
        assert calls[before][3]==expected
        assert calls[before][2]['maxTotalChargeUsd']==['0.015']
        assert 'walmart-ca-clearance' in calls[before][1]
        p.select_option('#retailer','filter-walmart')
        assert not p.locator('#stock option[value=store]').count()
        p.select_option('#stock','online')
        click('article summary')
        assert 'Individual clearance unverified' in p.inner_text('#matches')
        assert 'units' not in p.inner_text('article')
        shot('online')
        verify(before+2)
        p.reload()
        p.fill('#filter','5ZW1TWC2CEKP')
        assert p.locator('article').count()==1
    click('#forget-results')
    assert not p.locator('#last').count()
    assert p.evaluate('sessionStorage.length')==0
    click('#load-old')
    assert 'earlier list' in p.inner_text('dialog[open]')
    p.set_input_files('#file',dict(name='old.json',mimeType='application/json',buffer=json.dumps([glue,pen]).encode()))
    click('#load')
    assert p.locator('article').count()==2
    verify(11)
    p.evaluate("""() => {
      const key = 'open-margin.last.v1', last = JSON.parse(sessionStorage.getItem(key));
      Object.assign(last.items[0],{name:'<img src=x>',id:'bad',productLink:'javascript:alert(1)',units:-2});
      last.items[1].name='<img src=x>';
      sessionStorage.setItem(key,JSON.stringify(last));
    }""")
    p.reload()
    assert p.locator('article').count()==1 and not p.locator('article img').count()
    click('#forget-results')
    p.add_init_script("Object.defineProperty(window,'sessionStorage',{get(){throw Error('blocked')}})")
    p.reload()
    click('[data-act=search]')
    click('#load-old')
    p.set_input_files('#file',dict(name='old.json',mimeType='application/json',buffer=json.dumps([glue,pen]).encode()))
    click('#load')
    assert 'Memory only' in p.inner_text('#finder')
    click('[data-act=search]')
    click('#last')
    assert p.locator('article').count()==2 and len(calls)==11
    assert not errors,errors
    context.close()
    print(f'PASS {width}px return, refresh, free filters, keywords, SKU, Walmart, import and tab storage')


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
