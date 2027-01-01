"""Actual built Technology Landscape QA. Local HTTP server, no external source navigation."""
import argparse, hashlib, json, functools, http.server, threading, subprocess
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect

ROOT=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser(description=__doc__)
p.add_argument('--chromium',required=True); p.add_argument('--baseline',required=True); p.add_argument('--output',required=True)
a=p.parse_args();out=Path(a.output);out.mkdir(parents=True,exist_ok=True)
data=json.loads((ROOT/'data/technology-landscape.json').read_text())
tax=json.loads((ROOT/'data/capability-taxonomy-v2.json').read_text())
baseline=json.loads(Path(a.baseline).read_text())
findings=data['findings']; domains=[d['id'] for d in tax['domains']]
by_id={f['id']:f for f in findings}
widths=[(320,740),(375,812),(768,900),(1024,800),(1440,1000)]
handler=functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(ROOT/'dist'))
httpd=http.server.ThreadingHTTPServer(('127.0.0.1',0),handler)
threading.Thread(target=httpd.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{httpd.server_port}/'
result={'head':subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip(),'tree':subprocess.check_output(['git','rev-parse','HEAD^{tree}'],cwd=ROOT,text=True).strip(),'checks':[],'errors':[],'externalRequests':[],'screenshots':[]}
def record(label,fn):
 try: result['checks'].append({'name':label,'pass':True,'observed':fn()})
 except Exception as e: result['checks'].append({'name':label,'pass':False,'error':str(e)[:1000]});print('FAIL',label,str(e)[:500],flush=True)
def screenshot(page,name):
 path=out/(name+'.png');page.screenshot(path=str(path),animations='disabled')
 result['screenshots'].append({'name':path.name,'sha256':hashlib.sha256(path.read_bytes()).hexdigest()})
def start(page,route):
 page.goto(url+route)
 page.locator('.landscape-takeaways').wait_for(state='visible',timeout=30000) if route=='#landscape' else page.locator('main').wait_for()
def over(page): return page.evaluate('document.documentElement.scrollWidth <= innerWidth')
all_routes={}
try:
 with sync_playwright() as w:
  for width,height in widths:
   b=w.chromium.launch(executable_path=a.chromium,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
   result['browserVersion']=b.version
   page=b.new_page(viewport={'width':width,'height':height})
   page.on('pageerror',lambda e:result['errors'].append(str(e)))
   page.on('request',lambda r: result['externalRequests'].append(r.url) if urlparse(r.url).hostname not in (None,'127.0.0.1','localhost') else None)
   start(page,'#landscape')
   def overview():
    assert over(page)
    expect(page.locator('main h2.detail-heading')).to_have_text('What different agents make possible')
    assert page.locator('[data-landscape-domain]').count()==12
    assert page.locator('[data-landscape-category]').count()==3
    assert page.locator('[data-takeaway-id]').count()==4
    expect(page.locator('.landscape-featured h3')).to_have_text(findings[0]['headline'])
    first=page.locator('[data-takeaway-id]').first.locator('h4').bounding_box()
    assert first and first['y']<height,('first takeaway below initial viewport',first)
    assert page.locator('.landscape-inventory').evaluate('(e)=>!e.open')
    return {'domains':12,'categoryPanels':3,'takeaways':4,'firstTakeawayY':first['y'],'overflow':False}
   record(f'overview {width}',overview)
   if width in (375,1440): screenshot(page,f'overview-{width}')
   def pilot():
    card=page.locator('.landscape-featured')
    assert card.locator('[data-agent-id]').count()==3
    for name in ('dots','hermes','town'):
     assert card.locator(f'[data-agent-id="{name}"]').count()==1
    expect(card).to_contain_text('morning calendar review')
    expect(card).to_contain_text('pre-run script')
    expect(card).to_contain_text('chosen time')
    card.locator('.landscape-evidence summary').focus();page.keyboard.press('Enter')
    assert card.locator('.landscape-evidence').evaluate('(e)=>e.open')
    assert card.locator('[data-record-id]').count()==4
    if width==1440:
     card.locator('.landscape-comparison').scroll_into_view_if_needed();screenshot(page,'scheduling-comparison')
     card.locator('.landscape-evidence').scroll_into_view_if_needed();screenshot(page,'evidence-detail')
    if width==375:
     card.locator('.landscape-comparison').scroll_into_view_if_needed();screenshot(page,'scheduling-mobile')
    assert over(page)
    return {'namedExamples':3,'recordRefs':4,'keyboardDisclosure':True}
   record(f'pilot {width}',pilot)
   def legacy():
    page.goto(url+'#atlas-v2/agent/dots')
    aside=page.locator('aside[aria-label="Capability themes"]');aside.wait_for()
    html=aside.evaluate('(e)=>e.outerHTML')
    assert hashlib.sha256(html.encode()).hexdigest()==baseline[str(width)]['asideSHA256']
    assert aside.locator('.sidebar-link').count()==18
    assert over(page)
    return {'sidebarMatchesBaseline':True,'links':18}
   record(f'legacy sidebar {width}',legacy)
   # Every finding and exact source-link reference checked at desktop. Domain
   # selector routes/direct reopen, all 252 per-agent-domain coverage rows.
   if width==1440:
    for domain in domains:
     def domain_check(domain=domain):
      page.goto(url+'#landscape/'+domain)
      panel=page.locator(f'[data-landscape-domain="{domain}"]')
      panel.wait_for()
      expect(panel.locator('.landscape-finding').first).to_be_visible(timeout=30000)
      assert panel.evaluate('(e)=>e.open')
      expected=[f for f in findings if f['domainId']==domain]
      assert panel.locator('[data-finding-id]').count()==len(expected)
      for f in expected:
       card=panel.locator(f'[data-finding-id="{f["id"]}"]')
       expect(card.locator('h3')).to_have_text(f['headline'])
       assert card.locator('[data-agent-id]').count()==len(f['examples'])
       card.locator('.landscape-evidence summary').click()
       refs=[x for ex in f['examples'] for x in ex['refs']]
       observed=card.locator('[data-record-id]').evaluate_all('(els)=>els.map(e=>({id:e.dataset.recordId,path:e.dataset.scopedPath,href:e.querySelector("a.landscape-link").getAttribute("href"),sources:[...e.querySelectorAll(".landscape-source-list a")].map(a=>a.href)}))')
       assert sorted(x['id'] for x in observed)==sorted(r['recordId'] for r in refs)
       for ref in observed:
        assert ref['path'] and ref['href'].startswith('#atlas-v2/') and len(ref['sources']) and all(s.startswith('https://') for s in ref['sources'])
        all_routes[ref['id']]=ref['href']
       card.locator('.landscape-evidence summary').click()
      panel.locator('.landscape-domain-coverage summary').click()
      assert panel.locator('[data-agent-domain]').count()==21
      assert over(page)
      return {'findings':len(expected),'evidenceRefs':sum(len(ex['refs']) for f in expected for ex in f['examples']),'coverageRows':21}
     record(f'domain {domain}',domain_check)
    for rid,route in all_routes.items():
     def route_check(rid=rid,route=route):
      page.goto(url+route)
      heading=page.locator('#atlas-detail-heading');heading.wait_for()
      assert 'unavailable' not in heading.inner_text().lower()
      assert page.url.endswith(route) or page.url.split('#')[-1]==route[1:]
      assert over(page)
      return {'ref':rid,'heading':heading.inner_text()}
     record(f'exact evidence route {rid}',route_check)
    for route in ('#agent/dots','#capability/memory','#atlas-v2/compare','#atlas-v2/controls','#workflow','#use-cases'):
     def regression(route=route):
      page.goto(url+route);page.locator('main').wait_for();assert over(page)
      return {'route':route}
     record(f'prior route {route}',regression)
   b.close()
finally:
 httpd.shutdown()
 result['passed']=sum(x['pass'] for x in result['checks']);result['failed']=len(result['checks'])-result['passed'];result['exactEvidenceRoutes']=len(all_routes)
 (out/'browser-results.json').write_text(json.dumps(result,indent=2)+'\n')
 print(json.dumps({k:result[k] for k in ('head','tree','passed','failed','exactEvidenceRoutes','errors','externalRequests','screenshots')},indent=2))
if result['failed'] or result['errors'] or result['externalRequests'] or result['exactEvidenceRoutes']!=76: raise SystemExit(1)
