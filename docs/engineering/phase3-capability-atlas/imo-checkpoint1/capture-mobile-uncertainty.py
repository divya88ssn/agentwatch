from playwright.sync_api import sync_playwright
from pathlib import Path
import os
url=os.environ.get('ATLAS_QA_URL','http://127.0.0.1:4598/')
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--single-process'])
 page=browser.new_page(viewport={'width':320,'height':900},has_touch=True,is_mobile=True)
 page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
 page.goto(url+'#capability')
 page.get_by_label('Implementation mode',exact=True).select_option('unverified')
 group=page.locator('[data-domain="execution"]')
 group.locator('summary > span').first.tap()
 marker=group.locator('[data-uncertainty="Outside research scope"]').first
 marker.wait_for()
 page.keyboard.press('Escape')
 assert page.locator('.atlas-rationale-popup:visible').count()==0
 assert group.get_attribute('open')==''
 marker.evaluate('(e)=>e.scrollIntoView({block:"center"})')
 assert marker.is_visible()
 page.screenshot(path=str(Path(__file__).parent/'screenshots/uncertainty-320.png'))
 browser.close()
