from playwright.sync_api import sync_playwright
import json
url='http://127.0.0.1:4389/'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--single-process'])
 page=b.new_page(viewport={'width':1440,'height':1100}); page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
 result=[]
 for cat in ['managed','self-hosted','emerging']:
  page.goto(url+'#capability'); a=page.locator('.atlas-v2'); a.locator('[data-domain]').first.wait_for()
  a.get_by_label('Category',exact=True).select_option(cat); a.get_by_label('Search agents').fill('no-match-zzzz'); a.get_by_label('Implementation mode').select_option('native')
  before={'category':a.get_by_label('Category').input_value(),'search':a.get_by_label('Search agents').input_value(),'mode':a.get_by_label('Implementation mode').input_value()}
  a.get_by_role('button',name='Reset all filters').click()
  after={'category':a.get_by_label('Category').input_value(),'search':a.get_by_label('Search agents').input_value(),'mode':a.get_by_label('Implementation mode').input_value(),'agent':a.get_by_label('Agent',exact=True).input_value(),'groupCount':a.locator('[data-domain]').count(),'cells':a.locator('[data-domain] [data-agent]').count()}
  passed=after['category']=='all' and after['search']=='' and after['mode']=='all' and after['groupCount']==13 and after['cells']==57
  result.append({'category':cat,'before':before,'after':after,'pass':passed})
 print(json.dumps(result,indent=2));open('reset-audit.json','w').write(json.dumps(result,indent=2));b.close()
