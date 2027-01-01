"""Integrated Phase 3B.2–.3 real built-site UI review. No network navigation."""
import argparse,hashlib,json,functools,http.server,threading,subprocess,re
from pathlib import Path
from urllib.parse import urlparse,unquote
from playwright.sync_api import sync_playwright,expect
p=argparse.ArgumentParser();p.add_argument('--repo',required=True);p.add_argument('--output',required=True);p.add_argument('--chromium',required=True);p.add_argument('--fixture',required=True)
a=p.parse_args();repo=Path(a.repo);out=Path(a.output);out.mkdir(parents=True,exist_ok=True)
fixture=json.loads(Path(a.fixture).read_text());base=fixture['sidebar'];counts=fixture['competitiveCounts']
catalog=json.loads((repo/'data/catalog.json').read_text())
releases=json.loads((repo/'data/releases.json').read_text())['entries']
taxonomy=json.loads((repo/'data/capability-taxonomy-v2.json').read_text())
milestones=json.loads((repo/'data/technology-evolution.json').read_text())['milestones']
result={'head':subprocess.check_output(['git','rev-parse','HEAD'],cwd=repo,text=True).strip(),'tree':subprocess.check_output(['git','rev-parse','HEAD^{tree}'],cwd=repo,text=True).strip(),'checks':[],'errors':[],'externalRequests':[],'screenshots':[],'assets':{str(f.relative_to(repo/'dist')):hashlib.sha256(f.read_bytes()).hexdigest() for f in sorted((repo/'dist').rglob('*')) if f.is_file()}}
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self, *args): pass
httpd=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(repo/'dist')))
threading.Thread(target=httpd.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{httpd.server_port}/'
def check(label,fn):
 try:
  result['checks'].append({'name':label,'pass':True,'observed':fn()})
  print('PASS',label,flush=True)
 except Exception as e:
  result['checks'].append({'name':label,'pass':False,'error':str(e)[:1600]})
  print('FAIL',label,str(e)[:700],flush=True)
def no_overflow(page):
 assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),page.evaluate('({scroll:document.documentElement.scrollWidth,viewport:innerWidth})')
def snap(page,name):
 path=out/(name+'.png');page.screenshot(path=str(path),animations='disabled')
 result['screenshots'].append({'name':path.name,'sha256':hashlib.sha256(path.read_bytes()).hexdigest()})
def open_route(page,route):
 page.goto(url+route);page.locator('main').wait_for()
def competitive(page,width):
 open_route(page,'#competitive');page.locator('#ci-outcome-select').wait_for(timeout=30000)
 expect(page.locator('main h2.detail-heading')).to_have_text('What agents have in common, and how they differ')
 assert page.locator('#ci-outcome-select option').count()==24
 assert set(page.locator('[data-ci-example]').evaluate_all('(es)=>es.map(e=>e.dataset.ciExample)'))=={'grok-bot','hermes','lindy'}
 assert page.locator('.ci-outcome').is_visible() and page.locator('.ci-trend').is_visible()
 expect(page.locator('.ci-trend')).to_contain_text('historical question')
 assert page.locator('.ci-trend a').get_attribute('href')=='#evolution'
 assert page.locator('nav.view-nav button').count()==7
 assert page.locator('.ci-inventory').evaluate('(e)=>!e.open')
 assert page.locator('.ci-inventory [data-ci-domain]').count()==12
 assert page.locator('.ci-inventory [data-ci-kind="inventory"]').count()==56
 no_overflow(page)
 if width in (375,1440):
  page.locator('.ci-outcome').scroll_into_view_if_needed();snap(page,'competitive-default-'+str(width))
 return {'outcomes':24,'namedExamples':['grok-bot','hermes','lindy'],'domains':12,'leaves':56,'navigation':7}
def competitive_interactions(page,width):
 page.locator('select[aria-label="Agent category"]').select_option('emerging')
 expect(page.locator('[data-ci-example]')).to_have_count(1)
 expect(page.locator('[data-ci-example="lindy"]')).to_be_visible()
 expect(page.locator('.ci-outcome')).to_contain_text('a shared comparison is not established')
 page.locator('.ci-agent-picker summary').click()
 page.get_by_role('button',name='Clear',exact=True).click()
 expect(page.locator('[data-ci-example]')).to_have_count(0)
 expect(page.locator('.ci-outcome')).to_contain_text('No products selected')
 page.locator('.ci-agent-picker fieldset label').filter(has_text='Lindy').locator('input').check()
 expect(page.locator('[data-ci-example="lindy"]')).to_be_visible()
 expect(page.locator('.ci-agent-picker summary')).to_contain_text('1 of 7 selected')
 page.get_by_role('button',name='Reset comparison').click()
 expect(page.locator('[data-ci-example]')).to_have_count(3)
 expect(page.locator('.ci-agent-picker summary')).to_contain_text('21 of 21 selected')
 # Independently computed all-56 oracle vs actual DOM bucket totals; examples aren't prevalence.
 for row in counts:
  leaf=page.locator('.ci-inventory [data-ci-leaf="'+row['id']+'"]')
  count=leaf.locator('.ci-count').text_content()
  assert f"{row['released']}/21 released" in count,(row['id'],count)
  if row['preview']: assert f"{row['preview']} preview only" in count,(row['id'],count)
 page.locator('.ci-inventory summary').first.click()
 page.locator('[data-ci-domain="learning"] summary').first.click()
 row=page.locator('.ci-inventory [data-ci-leaf="skill-authoring"]')
 row.locator('summary').first.click()
 expect(row).to_contain_text('Missing evidence does not establish absence or unsupported capability')
 no_overflow(page)
 # Keyboard opens exact evidence; internal link resolves and browser back restores the originating view.
 ex=page.locator('[data-ci-example="hermes"]');ex.locator('.ci-evidence summary').focus();page.keyboard.press('Enter')
 assert ex.locator('.ci-evidence').evaluate('(e)=>e.open')
 link=ex.get_by_role('link',name='Open exact Capability Atlas evidence →').first
 href=link.get_attribute('href');assert href.startswith('#atlas-v2/') and '/hermes/' in href
 assert ex.locator('[data-ci-record]').count()>0
 if width==1440:
  ex.scroll_into_view_if_needed();snap(page,'competitive-hermes-evidence')
 link.click()
 expect(page.locator('#atlas-detail-heading')).to_contain_text('Hermes',timeout=20000)
 assert page.locator('.atlas-path-detail').count()==1
 assert page.evaluate('location.hash')==href
 assert page.locator('aside[aria-label="Capability themes"]').count()==1
 page.go_back();page.locator('#ci-outcome-select').wait_for(timeout=30000)
 no_overflow(page)
 return {'category':'emerging','clear':True,'individualSelection':True,'reset':True,'all56OracleCounts':True,'keyboardEvidence':True,'internalRoute':href,'historyBack':True}
def legacy(page,width):
 open_route(page,'#atlas-v2/agent/dots');aside=page.locator('aside[aria-label="Capability themes"]');aside.wait_for()
 assert hashlib.sha256(aside.evaluate('(e)=>e.outerHTML').encode()).hexdigest()==base[str(width)]['asideSHA256']
 assert aside.locator('.sidebar-link').count()==18
 no_overflow(page)
 return {'sidebarMatchesExactBaseline':True,'links':18}
def evolution(page,width):
 open_route(page,'#evolution');page.locator('.te-view #te-title').wait_for(timeout=20000)
 page.locator('[data-evolution-milestone]').first.wait_for(timeout=30000)
 expect(page.locator('#te-title')).to_have_text('Technology Evolution')
 expect(page.locator('.te-inventory .te-section-title')).to_contain_text('746 releases · 268 distinct changes')
 assert page.locator('select[aria-label="Evolution agent"] option').count()==22
 assert page.locator('select[aria-label="Evolution capability"] option').count()==19
 assert page.locator('nav.view-nav button').count()==7
 assert page.locator('.te-coverage').evaluate('(e)=>!e.open')
 page.locator('.te-coverage summary').click()
 assert set(page.locator('[data-evolution-coverage-agent]').evaluate_all('(es)=>es.map(e=>e.dataset.evolutionCoverageAgent)'))=={a['id'] for a in catalog['agents']}
 expect(page.locator('.te-coverage')).to_contain_text('No history or no analysis does not mean no releases or capability')
 no_overflow(page)
 page.locator('.te-coverage summary').click()
 page.get_by_role('button',name='Explore Hermes journey').click()
 expect(page.locator('[data-evolution-milestone]')).to_have_count(3)
 cards=page.locator('[data-evolution-milestone]')
 dates=cards.locator('time').evaluate_all('(es)=>es.map(e=>e.getAttribute("datetime"))')
 assert dates==['2026-06-19','2026-08-31','2026-12-23'],dates
 for card,txt in zip([cards.nth(i) for i in range(3)],['Set up automation','continuity','Approve suggested schedules']):
  expect(card).to_contain_text(txt)
  expect(card).to_contain_text('What this enables:')
  expect(card).to_contain_text('Scope:')
 no_overflow(page)
 if width in (375,1440):
  cards.first.scroll_into_view_if_needed();snap(page,'evolution-hermes-'+str(width))
 return {'inventoryReleases':746,'distinctChanges':268,'coverageAgents':21,'milestonesDates':dates,'allCanonicalCapabilities':18}
def evolution_interactions(page,width):
 page.get_by_role('button',name='Explore Hermes journey').click()
 expect(page.locator('[data-evolution-milestone]')).to_have_count(3)
 # Hermes example order and exact date filters.
 page.locator('select[aria-label="Evolution timeline order"]').select_option('latest')
 assert page.locator('[data-evolution-milestone] time').evaluate_all('(es)=>es.map(e=>e.getAttribute("datetime"))')==['2026-12-23','2026-08-31','2026-06-19']
 page.locator('.te-advanced summary').click()
 page.locator('input[aria-label="Evolution from date"]').fill('2026-08-01')
 page.locator('input[aria-label="Evolution to date"]').fill('2026-09-01')
 expect(page.locator('[data-evolution-milestone]')).to_have_count(1)
 expect(page.locator('[data-evolution-milestone] time')).to_have_text('2026-08-31')
 page.locator('input[aria-label="Evolution from date"]').fill('2026-12-31')
 expect(page.locator('main [role="alert"]')).to_contain_text('valid date range')
 page.get_by_role('button',name='Reset filters',exact=True).click()
 # Category and agent restrictions; reset with actual preview-only lifecycle and fixes.
 page.locator('select[aria-label="Evolution agent category"]').select_option('emerging')
 assert page.locator('select[aria-label="Evolution agent"] option').count()==8
 page.locator('select[aria-label="Evolution agent"]').select_option('lindy')
 page.locator('select[aria-label="Evolution capability"]').select_option('event-triggers')
 expect(page.locator('[data-evolution-milestone]')).to_have_count(1)
 expect(page.locator('[data-evolution-milestone]')).to_contain_text('Lindy')
 page.get_by_role('button',name='Reset filters',exact=True).click()
 # Advanced may remain open or close after reset; assert before using it.
 if not page.locator('.te-advanced').evaluate('(e)=>e.open'): page.locator('.te-advanced summary').click()
 page.locator('select[aria-label="Evolution parent release status"]').select_option('prerelease')
 expect(page.locator('.te-inventory .te-section-title')).to_contain_text('264 releases')
 expect(page.locator('[data-evolution-milestone]')).to_have_count(0)
 expect(page.locator('.te-release-row').first).to_contain_text('Prerelease parent release')
 page.get_by_role('button',name='Reset filters',exact=True).click()
 if not page.locator('.te-advanced').evaluate('(e)=>e.open'): page.locator('.te-advanced summary').click()
 page.locator('select[aria-label="Evolution change type"]').select_option('fixed')
 expect(page.locator('.te-inventory .te-section-title')).to_contain_text('17 distinct changes')
 expect(page.locator('[data-evolution-milestone]')).to_have_count(0)
 page.locator('.te-release-row summary').first.click()
 expect(page.locator('[data-inventory-change]').first).to_contain_text('Fix')
 no_overflow(page)
 page.get_by_role('button',name='Reset filters',exact=True).click()
 page.get_by_role('button',name='Explore Hermes journey').click()
 card=page.locator('[data-evolution-milestone]').first
 card.locator('details summary').focus();page.keyboard.press('Enter')
 assert card.locator('details').evaluate('(e)=>e.open')
 link=card.get_by_role('link',name='Open release record →')
 href=link.get_attribute('href')
 assert unquote(href)=='#agent/hermes/release/hermes:github-342102548'
 source=card.get_by_role('link',name='Original source ↗')
 assert urlparse(source.get_attribute('href')).scheme=='https' and source.get_attribute('rel')=='noopener noreferrer'
 if width==1440:card.scroll_into_view_if_needed();snap(page,'evolution-release-evidence')
 link.click()
 expect(page.locator('[id="release-hermes:github-342102548"]')).to_be_visible()
 assert page.evaluate('location.hash')==href
 page.go_back();page.locator('[data-evolution-milestone]').first.wait_for(timeout=30000)
 no_overflow(page)
 return {'latestFirst':True,'dateRange':True,'invalidRange':True,'categoryAndAgent':True,'canonicalCapabilityFilter':True,'prereleaseNoPositiveNarrative':True,'fixOnly':True,'keyboardEvidence':True,'releaseRoute':href,'historyBack':True}
def remaining_legacy(page):
 # Validate old functionality and the two new routes from actual nav.
 open_route(page,'#landscape');page.locator('.landscape-takeaways').wait_for(timeout=30000)
 expect(page.locator('main h2.detail-heading')).to_have_text('What different agents make possible')
 page.get_by_role('navigation',name='Intelligence views').get_by_role('button',name='Competitive Intelligence',exact=True).click()
 page.locator('#ci-outcome-select').wait_for(timeout=30000)
 page.get_by_role('navigation',name='Intelligence views').get_by_role('button',name='Technology Evolution',exact=True).click()
 expect(page.locator('#te-title')).to_have_text('Technology Evolution')
 open_route(page,'#use-cases');expect(page.locator('aside[aria-label="Use-case registry"]')).to_be_visible()
 open_route(page,'#workflow');expect(page.locator('main h2.detail-heading')).to_have_text('From capabilities to workflows')
 no_overflow(page)
 return {'landscape':True,'twoNewNavEntries':True,'useCases':True,'workflow':True}
try:
 with sync_playwright() as w:
  b=w.chromium.launch(executable_path=a.chromium,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
  result['browserVersion']=b.version
  for width,height in [(320,740),(375,812),(768,900),(1024,800),(1440,1000)]:
   page=b.new_page(viewport={'width':width,'height':height})
   page.set_default_timeout(15000)
   page.on('pageerror',lambda e:result['errors'].append(str(e)))
   def intercept(route):
    if urlparse(route.request.url).hostname not in (None,'127.0.0.1','localhost'):
     result['externalRequests'].append(route.request.url);route.abort()
    else:route.continue_()
   page.route('**/*',intercept)
   check(f'Competitive overview {width}',lambda:competitive(page,width))
   if width in (375,1440):check(f'Competitive interactions {width}',lambda:competitive_interactions(page,width))
   check(f'Evolution overview and Hermes example {width}',lambda:evolution(page,width))
   if width in (375,1440):check(f'Evolution interactions {width}',lambda:evolution_interactions(page,width))
   check(f'Historical Atlas sidebar {width}',lambda:legacy(page,width))
   if width in (375,1440):check(f'Existing feature routes and navigation {width}',lambda:remaining_legacy(page))
   page.close()
  b.close()
finally:
 httpd.shutdown()
 result['summary']={'passed':sum(c['pass'] for c in result['checks']),'failed':sum(not c['pass'] for c in result['checks']),'pageErrors':len(result['errors']),'externalRequests':len(result['externalRequests'])}
 (out/'integrated-browser-results.json').write_text(json.dumps(result,indent=2)+'\n')
 print(result['summary'],flush=True)
 if result['summary']['failed'] or result['errors'] or result['externalRequests']:raise SystemExit(1)
