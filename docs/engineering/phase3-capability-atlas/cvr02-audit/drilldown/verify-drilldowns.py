import json, re, os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parent
repo=Path(os.environ.get('CVR_REPO',root/'repo'))
url=os.environ.get('ATLAS_QA_URL','http://127.0.0.1:4281/')
data=lambda name:json.loads((repo/'data'/f'{name}.json').read_text())
records=[r for r in data('capability-assessments')['records'] if r['targetKind']=='v2-leaf' and not r.get('controlProbeId')]
coverage=data('capability-assessment-coverage')['cells']
catalog=data('catalog')
labels={'native':'Native','configurable':'Configurable','integration-dependent':'Integration-dependent','custom-build-required':'Custom-build required','unsupported':'Explicitly unsupported','unverified':'Unverified'}
lifecycle={'released':'Released','beta-preview':'Beta / preview','unknown':'Unknown'}
evidence={'documented-direct':'Documented direct','documented-conditional':'Documented conditional'}
results=[]; walkthrough=[]; errors=[]; blocked=[]
norm=lambda s:' '.join(s.split())
def check(checks,name,actual,expected):
    checks.append(dict(check=name,passed=actual==expected,expected=expected,actual=actual))
def contains(checks,name,actual,expected):
    checks.append(dict(check=name,passed=norm(expected) in norm(actual),expected=expected,actual=actual if norm(expected) not in norm(actual) else expected))
def scoped_record(page,r):
    checks=[]
    href='#atlas-v2/'+r['targetId']+'/'+r['agentId']
    page.goto(url+href)
    page.locator('.atlas-v2-detail').wait_for()
    detail=page.locator('.atlas-v2-detail')
    contains(checks,'exact typed identity',detail.inner_text(),f"Exact target: v2-leaf / {r['targetId']} · agent {r['agentId']}")
    name=next(a['name'] for a in catalog['agents'] if a['id']==r['agentId'])
    contains(checks,'agent heading',detail.locator('#atlas-detail-heading').inner_text(),name+' ·')
    path=detail.locator('.atlas-path-detail').filter(has_text='Path identity: '+r['pathKey'])
    check(checks,'exact scoped path cardinality',path.count(),1)
    if path.count()!=1:return checks
    ptext=path.inner_text()
    for field in ['product','version','plan','platform','geography','deployment']:
      scope=path.locator('dl.atlas-v2-scope').first
      value=scope.locator('div').filter(has=page.get_by_text(field.title(),exact=True)).locator('dd').all_inner_texts()
      check(checks,'scope '+field,value,[r['scope'][field] or 'Not specified'])
    for field in ['permissions','prerequisites']:
      contains(checks,field,ptext,field.title()+': '+('; '.join(r['scope'][field]) or 'Not specified'))
    card=path.locator('article.atlas-v2-record').filter(has=page.get_by_role('heading',name=r['pathTitle'],exact=True))
    check(checks,'exact record cardinality',card.count(),1)
    if card.count()!=1:return checks
    t=card.inner_text()
    for key in ['pathTitle','pathSummary','evidenceNote','checkedAt','reviewRef']:
      contains(checks,key,t,r[key])
    contains(checks,'limitations',t,'Limitations: '+('; '.join(r['limitations']) or 'Not specified'))
    contains(checks,'recorded mode',t,'Recorded mode: '+labels[r['mode']])
    contains(checks,'lifecycle',t,lifecycle[r['lifecycle']])
    contains(checks,'evidence quality',t,evidence[r['evidenceState']])
    contains(checks,'assertion',t,r['assertion']+' assertion')
    for key,label in [('sourcePublishedAt','Source publication'),('observedEventDate','Observed event')]:
      contains(checks,key,t,label+'\n'+(r[key] or 'Not specified'))
    actual=card.locator('a').evaluate_all('(a)=>a.map(x=>x.getAttribute("href"))')
    expected=[ref['url'] for ref in r['evidenceRefs']]
    check(checks,'source URLs',actual,expected)
    for ref in r['evidenceRefs']:contains(checks,'source locator '+ref['sourceId'],t,ref['locator'])
    c=[c for c in coverage if c['targetKind']=='v2-leaf' and not c.get('controlProbeId') and (c['agentId'],c['targetId'])==(r['agentId'],r['targetId'])]
    check(checks,'coverage cardinality',len(c),1)
    if len(c)==1:contains(checks,'review disposition',detail.inner_text(),'Research coverage: '+c[0]['status'].replace('-',' '))
    return checks

with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--single-process'])
 ctx=b.new_context(viewport={'width':1440,'height':1100})
 ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else (blocked.append(r.request.url),r.abort()))
 page=ctx.new_page(); page.on('pageerror',lambda e:errors.append(str(e)))
 for i,r in enumerate(records):
  try: checks=scoped_record(page,r)
  except Exception as ex: checks=[dict(check='execution',passed=False,actual=str(ex),expected='detail rendered')]
  results.append(dict(recordId=r['id'],agent=r['agentId'],target=r['targetId'],path=r['pathKey'],mode=r['mode'],checks=checks,passed=all(c['passed'] for c in checks)))
  if (i+1)%20==0: print('records',i+1,'pass',sum(x['passed'] for x in results),flush=True)
 (root/'drilldown-results.json').write_text(json.dumps(dict(records=results,walkthrough=walkthrough,errors=errors,blocked=blocked),indent=2))
 def case(name,fn):
  try:page.goto(url);page.reload();fn();walkthrough.append(dict(name=name,passed=True))
  except Exception as e:walkthrough.append(dict(name=name,passed=False,error=str(e)));print(name,str(e),flush=True)
 def show(domain):
  d=page.locator('[data-domain='+domain+']')
  if d.get_attribute('open') is None:d.locator('summary').click()
  return d
 def screenshot(name,loc=None):
  if loc:loc.scroll_into_view_if_needed()
  page.screenshot(path=root/(name+'.png'))
 def start(cat,agent='all'):
  page.goto(url+'#capability')
  page.get_by_label('Category',exact=True).select_option(cat)
  page.get_by_label('Agent',exact=True).select_option(agent)
 def memory_example():
  start('self-hosted'); d=show('memory');row=d.locator('[data-capability=long-term-memory]')
  expect(row.locator('[data-agent=khoj] [data-mode=native]')).to_be_visible()
  expect(row.locator('[data-agent=openclaw] [data-mode=configurable]')).to_be_visible()
  screenshot('oss-memory-all',row)
  for mode,agent,other in [('native','khoj','openclaw'),('configurable','openclaw','khoj')]:
   page.get_by_label('Implementation mode',exact=True).select_option(mode)
   expect(row.locator('[data-agent='+agent+'] [data-mode='+mode+']')).to_be_visible();expect(row.locator('[data-agent='+other+']')).to_have_count(0)
   screenshot('oss-memory-'+mode,row)
   link=row.locator('[data-agent='+agent+'] a');link.click();expect(page.locator('#atlas-detail-heading')).to_be_visible()
   r=next(x for x in records if x['agentId']==agent and x['targetId']=='long-term-memory')
   expect(page.locator('.atlas-v2-detail')).to_contain_text(r['scope']['version'])
   screenshot('oss-'+agent+'-detail',page.locator('.atlas-path-detail').first)
   page.get_by_role('link',name='Back to domain browser').first.click()
   expect(link).to_be_focused();expect(page.get_by_label('Implementation mode',exact=True)).to_have_value(mode)
   expect(page.get_by_label('Agent',exact=True)).to_have_value('all');expect(page.get_by_label('Category',exact=True)).to_have_value('self-hosted')
 case('OSS Memory mode and detail/back/focus',memory_example)
 def managed():
  start('managed','dots');d=show('integration');row=d.locator('[data-capability=app-connectors]')
  expect(row.locator('[data-agent=dots] [data-mode=integration-dependent]')).to_be_visible()
  screenshot('managed-dots-integration',d)
  row.locator('a').click();expect(page.locator('#atlas-detail-heading')).to_contain_text('ChatGPT')
  screenshot('managed-dots-app-connectors',page.locator('.atlas-path-detail').first)
  page.get_by_role('link',name='Back to domain browser').first.click();expect(row.locator('a')).to_be_focused()
  page.get_by_label('Implementation mode',exact=True).select_option('unverified')
  expect(d.locator('[data-mode=unverified]').first).to_be_visible()
 case('Managed Dots Integration positive and unverified',managed)
 def emerging():
  start('emerging');d=show('memory')
  for agent in ['instinct','fo']:
   expect(d.locator('[data-agent='+agent+'] [data-mode=unverified]').first).to_be_visible()
  screenshot('emerging-memory',d)
  for mode in ['custom-build-required','unsupported']:
   page.get_by_label('Implementation mode',exact=True).select_option(mode)
   expect(page.locator('[data-domain]')).to_have_count(13)
   expect(page.locator('.atlas-domain-chip')).to_have_count(0)
 case('Emerging unknown vs peer and actual empty modes',emerging)
 def facet():
  page.goto(url+'#atlas-v2/agent/hermes')
  d=show('model-provider-facet')
  expect(d.locator('[data-mode=unverified]')).to_have_count(1);d.locator('a').click()
  expect(page.locator('.atlas-v2-detail')).to_contain_text('Outside frozen research scope')
  expect(page.locator('.atlas-path-detail')).to_have_count(0)
  screenshot('generic-facet-unknown',page.locator('.atlas-v2-detail'))
  page.goto(url+'#atlas-v2/controls');expect(page.get_by_role('region',name='Scrollable control probe comparison')).to_be_visible()
  page.goto(url+'#atlas-v2/controls/model-provider-edit/hermes')
  expect(page.locator('.atlas-v2-detail')).to_contain_text('Control action: edit · model-provider-edit')
  expect(page.locator('.atlas-path-detail')).to_contain_text('Named agent and provider access')
  expect(page.locator('.atlas-path-detail a')).to_have_attribute('href','https://hermesagent.com/docs/user-guide/profiles')
  screenshot('control-facet-hermes',page.locator('.atlas-path-detail').first)
 case('Generic facet unknown and no control inference',facet)
 def unknowns():
  page.goto(url+'#atlas-v2/content-ingestion/dots')
  expect(page.locator('.atlas-v2-detail')).to_contain_text('checked no qualifying evidence')
  expect(page.locator('.atlas-path-detail')).to_have_count(0)
  screenshot('dots-checked-no-qualifying',page.locator('.atlas-v2-detail'))
 case('Dots reviewed no qualifying detail',unknowns)
 def regression():
  page.goto(url+'#atlas-v2/agent/hermes');expect(page.locator('aside .sidebar-link')).to_have_count(18)
  page.get_by_role('button',name='Canonical profile').click();expect(page.locator('[data-capability]')).to_have_count(18)
  page.get_by_role('button',name='Compare',exact=True).click();expect(page.get_by_role('region',name='Scrollable side-by-side capability comparison')).to_be_visible()
  page.get_by_role('button',name='Controllability',exact=True).click();expect(page.get_by_role('region',name='Scrollable control probe comparison')).to_be_visible()
  for width in (320,375):
   page.set_viewport_size({'width':width,'height':900});page.goto(url+'#atlas-v2/long-term-memory/khoj');expect(page.locator('#atlas-detail-heading')).to_contain_text('Khoj')
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
   screenshot('mobile-'+str(width)+'-khoj-detail',page.locator('#atlas-detail-heading'))
   page.get_by_role('link',name='Back to domain browser').first.click();expect(page.locator('[data-domain=memory]')).to_have_attribute('open','')
 case('Historical navigation, compare, controllability, mobile direct details',regression)
 (root/'drilldown-results.json').write_text(json.dumps(dict(records=results,walkthrough=walkthrough,errors=errors,blocked=blocked),indent=2))
 print('RECORDS',sum(x['passed'] for x in results),'/',len(results),'CHECKS',sum(c['passed'] for x in results for c in x['checks']),'/',sum(len(x['checks']) for x in results),'WALK',walkthrough,'ERRORS',errors,'BLOCKED',blocked)
 b.close()
