"""Local only candidate UI QA. No accepted overlay/receipts modified."""
import functools,gzip,json,os,sys,threading,subprocess,shutil
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright,expect
qa=Path(__file__).resolve().parent
out=qa/'browser-results';out.mkdir(exist_ok=False)
summary=json.loads((qa/'preview-summary.json').read_text())
base=qa/'docs/engineering/phase3-capability-atlas/cvr02-audit'
expected=json.loads(gzip.decompress((base/'projection/expected.json.gz').read_bytes()))
records=json.loads((qa/'preview-assessments.json').read_text())['records']
coverage=json.loads((qa/'preview-coverage.json').read_text())['cells']
labels={'native':'Native','configurable':'Configurable','integration-dependent':'Integration-dependent','custom-build-required':'Custom-build required','unsupported':'Explicitly unsupported','unverified':'Unverified'}
changes={tuple(json.loads(c['key'])):c for c in summary['changed']}
# Independent raw derivation for the pilot only: no supersessions/conflicts assumed; fail if encountered.
for c in expected['cells']:
 k=(c['agent'],c['kind'],c['target'])
 if k not in changes:continue
 change=changes[k]; rr=[r for r in records if (r['agentId'],r['targetKind'],r['targetId'])==k and not r.get('controlProbeId')]
 cc=change['composed']; marks=set()
 for r in rr:
  assert r['assertion']=='positive' and not r.get('supersedes'),r['id']
  freshness=True
  for ref in r['evidenceRefs']:
   checks=[x for x in cc['sourceChecks'] if x['sourceId']==ref['sourceId'] and x['url'].rstrip('/')==ref['url'].rstrip('/') and x['checkedAt']>=r['checkedAt']]
   if checks:
    last=max(x['checkedAt'] for x in checks)
    if any(x['status']!='checked' and x['checkedAt']==last for x in checks):freshness=False
  if not freshness:marks.add(('unverified','Unverified'));continue
  status='Preview' if r['lifecycle']=='beta-preview' else 'Documented' if r['lifecycle']=='released' and r['evidenceState']=='documented-direct' else 'Conditional'
  marks.add((r['mode'],labels[r['mode']]+' · '+status))
 if not rr or cc['status']!='documented':marks.add(('unverified','Unverified'))
 c['marks']=[{'mode':m,'label':v} for m,v in sorted(marks)];c['raw']=c['marks'];c['coverage']=cc['status'];c['recordIds']=[r['id'] for r in rr]
(out/'expected.json').write_text(json.dumps(expected))
# Use an isolated projected-data directory for the existing detail comparison harness,
# not the production repo/data.
proj=out/'projected-data';(proj/'data').mkdir(parents=True)
for n in ('catalog.json',):shutil.copyfile(qa/'data'/n,proj/'data'/n)
shutil.copyfile(qa/'preview-assessments.json',proj/'data/capability-assessments.json')
shutil.copyfile(qa/'preview-coverage.json',proj/'data/capability-assessment-coverage.json')
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
with ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(qa/'dist'))) as server:
 url=f'http://127.0.0.1:{server.server_port}/'
 th=threading.Thread(target=server.serve_forever,daemon=True);th.start()
 try:
  for name,script in [('audit',base/'projection/audit.py'),('drilldowns',base/'drilldown/verify-drilldowns.py')]:
   p=out/(name+'.py');p.write_text(script.read_text().replace('http://127.0.0.1:4389/',url))
   subprocess.run([sys.executable,str(p)],cwd=out,env=dict(os.environ,CVR_REPO=str(proj),ATLAS_QA_URL=url),check=True)
  errors=[];blocked=[];details=[]
  with sync_playwright() as p:
   b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--single-process'])
   page=b.new_page(viewport={'width':1440,'height':1100});page.on('pageerror',lambda e:errors.append(str(e)));page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else (blocked.append(r.request.url),r.abort()))
   for k,c in changes.items():
    aid,kind,target=k;page.goto(url+'#atlas-v2/'+target+'/'+aid)
    detail=page.locator('.atlas-v2-detail');detail.wait_for()
    expect(page.get_by_role('status').filter(has_text='CEE pilot QA ONLY')).to_be_attached()
    cc=c['composed'];text=detail.inner_text()
    checks={'identity':f'Exact target: {kind} / {target} · agent {aid}' in text,'coverage':'Research coverage: '+cc['status'].replace('-',' ') in text,'actualCheck':cc['checkedAt'] in text,'lastSuccessful':('Last successful completed check: '+cc['lastSuccessAt'] in text) if cc['lastSuccessAt'] else 'No completed successful check recorded.' in text,'noUnsupported':'Explicitly unsupported' not in text}
    # Explanatory controls may contain generic "unsupported" wording, never a negative assertion.
    checks['noUnsupported']='negative assertion' not in text
    details.append({'key':k,'checks':checks,'pass':all(checks.values())})
    if (aid,target) in [('dots','approval-gates'),('dots','terminal-execution'),('hermes','task-resumption'),('hermes','terminal-execution'),('poke','schedule-execution')]:page.screenshot(path=out/f'{aid}-{target}.png')
   b.close()
  projection=json.loads((out/'dom-audit.json').read_text());drill=json.loads((out/'drilldown-results.json').read_text())
  result={'classification':'actual isolated candidate preview, NOT accepted','projection':{k:projection[k] for k in ['caseCount','expectedCellObservations','actualCellObservations','discrepancies','pageErrors','blockedExternalRequests']},'recordDetails':{'total':len(drill['records']),'passed':sum(x['passed'] for x in drill['records']),'fields':sum(len(x['checks']) for x in drill['records']),'fieldsPassed':sum(sum(c['passed'] for c in x['checks']) for x in drill['records'])},'walkthroughs':drill['walkthrough'],'pilotDetails':details,'errors':errors+drill['errors'],'blocked':blocked+drill['blocked']}
  (out/'summary.json').write_text(json.dumps(result,indent=2))
  print(json.dumps({k:v for k,v in result.items() if k!='pilotDetails'},indent=2))
  assert not any([projection['discrepancies'],projection['pageErrors'],projection['blockedExternalRequests'],result['errors'],result['blocked']])
  assert result['recordDetails']['total']==result['recordDetails']['passed']
  assert all(x['passed'] for x in result['walkthroughs']) and all(x['pass'] for x in details)
 finally:
  server.shutdown();th.join()
