"""Independent final all-21-agent × 56-leaf plus 21-facet direct-route audit.
Run with preview/actual built dist and independently computed expected JSON and raw composed data."""
import functools,json,threading,sys,os
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright,expect
qa=Path(sys.argv[1]).resolve(); result_dir=Path(sys.argv[2]).resolve(); result_dir.mkdir(parents=True,exist_ok=True)
expected=json.loads(Path(os.environ.get('EXPECTED_FILE',str(qa/'browser-results/expected.json'))).read_text())
coverage=json.loads((qa/'preview-coverage.json').read_text())['cells']
records=json.loads((qa/'preview-assessments.json').read_text())['records']
assert len(expected['cells'])==1197 and len({(c['agent'],c['kind'],c['target']) for c in expected['cells']})==1197
cov={(c['agentId'],c['targetKind'],c['targetId']):c for c in coverage if not c.get('controlProbeId')}
assert len([c for c in cov if c[1]=='v2-leaf'])==1176
rec={}
for r in records:
 if r['targetKind']=='v2-leaf' and not r.get('controlProbeId'):
  rec.setdefault((r['agentId'],r['targetKind'],r['targetId']),[]).append(r)
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
out=[];errors=[];blocked=[]
with ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(qa/'dist'))) as server:
 url=f'http://127.0.0.1:{server.server_port}/'; thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
 try:
  with sync_playwright() as p:
   b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--single-process'])
   pg=b.new_page(viewport={'width':1440,'height':1100});pg.on('pageerror',lambda e:errors.append(str(e)));pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else (blocked.append(r.request.url),r.abort()))
   for i,c in enumerate(expected['cells']):
    a,kind,t=c['agent'],c['kind'],c['target'];k=(a,kind,t); r=rec.get(k,[]);cc=cov.get(k)
    route='#atlas-v2/'+('facet/' if kind=='facet' else '')+t+'/'+a
    checks={}
    try:
     pg.goto(url+route)
     d=pg.locator('.atlas-v2-detail');expect(d).to_contain_text(f'Exact target: {kind} / {t} · agent {a}')
     text=d.inner_text()
     checks['identity']=True
     checks['coverage']=('Research coverage: '+cc['status'].replace('-',' ') in text) if cc else 'Outside frozen research scope' in text
     checks['checkedAt']=cc['checkedAt'] in text if cc and cc.get('checkedAt') else True
     checks['lastSuccess']=('Last successful completed check: '+cc['lastSuccessAt'] in text) if cc and cc.get('lastSuccessAt') else 'No completed successful check recorded.' in text
     actual=d.locator('.atlas-path-detail').evaluate_all('(els)=>els.map(e=>e.dataset.path).sort()')
     scoped={(v['pathKey'], json.dumps([v['scope'].get(f) for f in ['product','version','plan','platform','geography','deployment']]+[sorted(set(v['scope']['prerequisites'])),sorted(set(v['scope']['permissions']))],ensure_ascii=False)) for v in r}
     checks['pathIdentities']=actual==sorted(v[0] for v in scoped)
     checks['noUnsupported']='negative assertion' not in text if not any(v['assertion']=='negative' for v in r) else True
     checks['plannedNotReleased']=all('Planned' in text for v in r if v['lifecycle']=='planned')
    except Exception as e: checks['error']=str(e)[:300]
    out.append({'key':list(k),'checks':checks,'pass':all(v is True for v in checks.values())})
    if (i+1)%100==0: print('all-detail',i+1,'pass',sum(r['pass'] for r in out),flush=True)
   b.close()
 finally: server.shutdown();thread.join()
res={'total':len(out),'passed':sum(c['pass'] for c in out),'leafCount':sum(c['key'][1]=='v2-leaf' for c in out),'facetCount':sum(c['key'][1]=='facet' for c in out),'checks':sum(len(c['checks']) for c in out),'pageErrors':errors,'blockedExternalRequests':blocked,'routes':out}
(result_dir/'all-detail-audit.json').write_text(json.dumps(res,indent=2)+'\n')
print({k:v for k,v in res.items() if k!='routes'})
assert res['passed']==1197 and res['leafCount']==1176 and res['facetCount']==21 and not errors and not blocked
