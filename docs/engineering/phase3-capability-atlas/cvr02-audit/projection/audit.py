from playwright.sync_api import sync_playwright
from pathlib import Path
import json, os, sys, time
exp=json.load(open('expected.json'))
modes=['all','native','configurable','integration-dependent','custom-build-required','unsupported','unverified']
groups=exp['groups']; ids=[g['id'] for g in groups]
agents=exp['agents']; cases=[]; diffs=[]; errors=[]; nonlocal_requests=[]
url='http://127.0.0.1:4389/'
casespec=[(a['id'],'all',a['id'],[a['id']]) for a in agents]+[(cat,cat,'all',[a['id'] for a in agents if a['category']==cat]) for cat in ['managed','self-hosted','emerging']]+[('all agents','all','all',[a['id'] for a in agents])]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--single-process'])
 page=b.new_page(viewport={'width':1440,'height':1100})
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.route('**/*',lambda route: route.continue_() if route.request.url.startswith(url) else (nonlocal_requests.append(route.request.url),route.abort()))
 for case,cat,choice,selected in casespec:
  page.goto(url+'#capability')
  atlas=page.locator('.atlas-v2')
  atlas.locator('[data-domain]').first.wait_for()
  atlas.get_by_label('Category',exact=True).select_option(cat)
  atlas.get_by_label('Agent',exact=True).select_option(choice)
  for mode in modes+['all']:
   atlas.get_by_label('Implementation mode',exact=True).select_option(mode)
   want={}
   for c in exp['cells']:
    if c['agent'] not in selected:continue
    marks=[m['mode']+':'+m['label'] for m in c['marks'] if mode=='all' or m['mode']==mode]
    if marks:want[c['id']]=sorted(marks)
   actual=atlas.evaluate("""el=>{const groups=[...el.querySelectorAll('[data-domain]')];return {groupIds:groups.map(g=>g.dataset.domain),headings:groups.map(g=>[g.dataset.domain,g.querySelector('summary .small-note').textContent]),cells:groups.flatMap(g=>[...g.querySelectorAll('[data-capability]')].flatMap(t=>[...t.querySelectorAll('[data-agent]')].map(a=>({key:[g.dataset.domain,t.dataset.capability,a.dataset.agent].join('/'),marks:[...a.querySelectorAll('[data-mode]')].map(m=>m.dataset.mode+':'+m.textContent).sort(),link:a.querySelector('a').getAttribute('href'),label:a.querySelector('a').getAttribute('aria-label'),text:a.querySelector('a').textContent}))))}}""")
   got={c['key']:c['marks'] for c in actual['cells']}
   errors_local=[]
   if actual['groupIds']!=ids:errors_local.append({'groups':actual['groupIds'],'expected':ids})
   if len(got)!=len(actual['cells']):errors_local.append({'duplicateCells':len(actual['cells'])-len(got)})
   for k in sorted(set(got)|set(want)):
    if got.get(k)!=want.get(k):errors_local.append({'identity':k,'expected':want.get(k),'actual':got.get(k)})
   for g,count in actual['headings']:
    visible=len({k.split('/')[1] for k in want if k.startswith(g+'/')})
    expected=f"{visible}/{len(next(x for x in groups if x['id']==g)['targets'])} shown"
    if count!=expected:errors_local.append({'heading':g,'expected':expected,'actual':count})
   for c in actual['cells']:
    domain,target,aid=c['key'].split('/')
    label=f'Open capability evidence: {aid} · {target}'
    href=f'#atlas-v2/facet/{target}/{aid}' if domain=='model-provider-facet' else f'#atlas-v2/{target}/{aid}'
    if c['label']!=label or c['link']!=href:errors_local.append({'link':c,'expectedLabel':label,'expectedHref':href})
    if choice=='all' and c['text'].strip()!=next(a['name'] for a in agents if a['id']==aid)+' →':errors_local.append({'categoryAttribution':c})
   if errors_local:diffs.append({'case':case,'mode':mode,'discrepancies':errors_local})
   cases.append({'case':case,'mode':mode,'selected':selected,'expectedCount':len(want),'actualCount':len(got),'discrepancies':len(errors_local),'actual':got,'headings':actual['headings']})
   if case in ('self-hosted','hermes') and mode in ('all','native','configurable') and len([c for c in cases if c['case']==case and c['mode']==mode])==1:
    mem=atlas.locator('[data-domain="memory"]')
    if not mem.get_attribute('open')=='':mem.locator('summary').click()
    page.locator('main').evaluate('(el)=>el.scrollIntoView({block:"start"})')
    page.screenshot(path=f'{case}-{mode}.png')
  print(case,'complete',flush=True)
 result={'caseCount':len(cases),'expectedCellObservations':sum(c['expectedCount'] for c in cases),'actualCellObservations':sum(c['actualCount'] for c in cases),'discrepancies':diffs,'pageErrors':errors,'blockedExternalRequests':nonlocal_requests,'cases':cases}
 Path('dom-audit.json').write_text(json.dumps(result,separators=(',',':')))
 print(json.dumps({k:v for k,v in result.items() if k!='cases'},indent=1)[:3000])
 b.close()
