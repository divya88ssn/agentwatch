from playwright.sync_api import sync_playwright
from pathlib import Path
import json
url='http://127.0.0.1:4598/'
results=[]
errors=[]
def assert_visible_and_fit(page, button):
 popup=page.locator('.atlas-rationale-popup:visible')
 popup.wait_for()
 assert popup.count()==1
 assert popup.inner_text().find('Examples explain')>=0
 b=popup.bounding_box(); v=page.viewport_size
 assert b['x']>=0 and b['y']>=0 and b['x']+b['width']<=v['width']+1 and b['y']+b['height']<=v['height']+1,(b,v)
 assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
 assert button.get_attribute('aria-expanded')=='true'
 return popup
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--single-process'])
 page=browser.new_page(viewport={'width':1440,'height':900})
 for w in [1440,375,320]:
  page.set_viewport_size({'width':w,'height':900})
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else (errors.append(r.request.url),r.abort()))
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(url+'#capability');page.reload()
  page.locator('[data-domain]').first.wait_for()
  sidebar=page.locator('aside').first.inner_html()
  triggers=page.locator('.atlas-domain-card .atlas-rationale-trigger')
  assert triggers.count()==13
  for i in range(13):
   t=triggers.nth(i); t.scroll_into_view_if_needed(); t.hover()
   popup=assert_visible_and_fit(page,t)
   original=page.locator('[data-domain]').nth(i).get_attribute('open')
   t.click(); assert_visible_and_fit(page,t)
   assert page.locator('[data-domain]').nth(i).get_attribute('open')==original
   if i==1 and w in [1440,320]:page.screenshot(path=f'popover-{w}.png')
   page.keyboard.press('Escape'); assert page.locator('.atlas-rationale-popup:visible').count()==0
   assert page.evaluate('document.activeElement.classList.contains("atlas-rationale-trigger")')
   page.locator('.atlas-domain-toolbar').first.click(position={'x':5,'y':5})
   t.focus();assert_visible_and_fit(page,t);page.keyboard.press('Escape')
   # Move off and back, close via outside click.
   page.locator('.atlas-domain-toolbar').first.click(position={'x':5,'y':5})
   t.click();assert_visible_and_fit(page,t)
   page.locator('.atlas-domain-toolbar').first.click(position={'x':5,'y':5})
   assert page.locator('.atlas-rationale-popup:visible').count()==0
   results.append({'width':w,'domain':i,'hover_focus_click_escape_outside':True})
  # actual data distinction and membership
  page.get_by_label('Implementation mode',exact=True).select_option('unverified')
  page.locator('[data-domain="execution"] summary').click()
  assert page.locator('[data-domain="execution"] [data-uncertainty="Outside research scope"]').count()>0
  page.locator('[data-domain="execution"] [data-uncertainty]').first.evaluate('(e)=>e.scrollIntoView({block:"center"})')
  page.screenshot(path=f'uncertainty-{w}.png')
  page.get_by_label('Implementation mode',exact=True).select_option('all')
  page.get_by_role('button',name='Canonical profile',exact=True).click()
  canonical=page.locator('.atlas-v2-theme .atlas-rationale-trigger')
  assert canonical.count()==6
  for i in range(6):
   t=canonical.nth(i);t.scroll_into_view_if_needed();t.hover();assert_visible_and_fit(page,t);t.click();assert_visible_and_fit(page,t);page.keyboard.press('Escape');assert page.locator('.atlas-rationale-popup:visible').count()==0
   results.append({'width':w,'canonical':i,'hover_click_escape':True})
  assert page.locator('aside').first.inner_html()==sidebar
  print('width',w,'passed',flush=True)
 # touch actual mobile
 browser.close()
 browser=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--single-process'])
 page=browser.new_page(viewport={'width':375,'height':900},has_touch=True,is_mobile=True)
 page.goto(url+'#capability');page.locator('[data-domain]').first.wait_for()
 t=page.locator('[data-domain="memory"] .atlas-rationale-trigger');t.scroll_into_view_if_needed();t.tap();assert_visible_and_fit(page,t)
 assert not page.locator('[data-domain="memory"]').get_attribute('open')==''
 t.tap();assert page.locator('.atlas-rationale-popup:visible').count()==0
 results.append({'touch':True,'tap_toggle':True})
 browser.close()
 assert not errors,errors
 Path('widget-results.json').write_text(json.dumps({'cases':results,'errors':errors},indent=2))
 print(len(results),'widget cases passed')
