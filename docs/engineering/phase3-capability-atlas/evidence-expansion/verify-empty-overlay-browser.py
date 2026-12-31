"""Actual empty-overlay regression; reuse accepted CVR/IMO oracles without editing them.

Prerequisites: npm ci, npm run build, Python playwright, /tmp/chromium (or
CEE_CHROMIUM). No network except a temporary localhost-only static server.
Usage: python .../verify-empty-overlay-browser.py /path/to/new-output-directory
Only use when accepted overlay is empty. A later populated overlay requires a
new expected oracle and separate evidence review, not an unchanged-baseline test.
"""
import functools
import gzip
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

here = Path(__file__).resolve().parent
repo = here.parents[3]
qa = here.parent
out = Path(sys.argv[1]).resolve()
out.mkdir(parents=True, exist_ok=False)
assert not json.loads((repo/'data/capability-evidence-expansion.json').read_text())['waves']
assert (repo/'dist/index.html').is_file(), 'Build the exact candidate first'
chromium = os.environ.get('CEE_CHROMIUM', '/tmp/chromium')
assert Path(chromium).is_file()

class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

with ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=str(repo/'dist'))) as server:
    url = f'http://127.0.0.1:{server.server_port}/'
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        env = dict(os.environ, CVR_REPO=str(repo), ATLAS_QA_URL=url)
        harnesses = {
            'projection': qa/'cvr02-audit/projection/audit.py',
            'reset': qa/'cvr02-audit/projection/reset.py',
            'drilldown': qa/'cvr02-audit/drilldown/verify-drilldowns.py',
            'widgets': qa/'imo-checkpoint1/widgets.py',
        }
        oracle = qa/'cvr02-audit/projection/expected.json.gz'
        hashes = {'expected.json.gz': hashlib.sha256(oracle.read_bytes()).hexdigest()}
        for name, script in harnesses.items():
            target = out/name
            target.mkdir()
            source = script.read_text().replace('http://127.0.0.1:4389/', url).replace('http://127.0.0.1:4598/', url).replace("'/tmp/chromium'", repr(chromium))
            if name == 'widgets':
                # Keep the touch-only browser local too (the prior harness intercepts
                # external requests in desktop contexts, but not its fresh touch page).
                marker = "page=browser.new_page(viewport={'width':375,'height':900},has_touch=True,is_mobile=True)"
                assert source.count(marker) == 1
                source = source.replace(marker, marker + "\n page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else (errors.append(r.request.url),r.abort()))")
            local = target/script.name
            local.write_text(source)
            hashes[name] = hashlib.sha256(script.read_bytes()).hexdigest()
            if name == 'projection':
                (target/'expected.json').write_bytes(gzip.decompress(oracle.read_bytes()))
            subprocess.run([sys.executable, str(local)], cwd=target, env=env, check=True)
        projection = json.loads((out/'projection/dom-audit.json').read_text())
        reset = json.loads((out/'reset/reset-audit.json').read_text())
        drill = json.loads((out/'drilldown/drilldown-results.json').read_text())
        widgets = json.loads((out/'widgets/widget-results.json').read_text())
        summary = {
            'classification': 'actual accepted-empty overlay; no vendor retrieval',
            'harnessSha256': hashes,
            'projection': {k: projection[k] for k in ['caseCount','expectedCellObservations','actualCellObservations','discrepancies','pageErrors','blockedExternalRequests']},
            'headings': sum(len(c['headings']) for c in projection['cases']),
            'resets': {'passed': sum(x['pass'] for x in reset), 'total': len(reset)},
            'records': {'passed': sum(x['passed'] for x in drill['records']), 'total': len(drill['records'])},
            'recordChecks': {'passed': sum(c['passed'] for x in drill['records'] for c in x['checks']), 'total': sum(len(x['checks']) for x in drill['records'])},
            'walkthroughs': drill['walkthrough'], 'drilldownErrors': drill['errors'], 'drilldownBlocked': drill['blocked'],
            'widgets': {'total': len(widgets['cases']), 'errors': widgets['errors']},
        }
        (out/'summary.json').write_text(json.dumps(summary, indent=2)+'\n')
        assert summary['projection'] == dict(caseCount=200, expectedCellObservations=10920, actualCellObservations=10920, discrepancies=[], pageErrors=[], blockedExternalRequests=[]), summary
        assert summary['headings'] == 2600
        assert summary['resets'] == {'passed': 3,'total': 3}
        assert summary['records'] == {'passed':116,'total':116}
        assert summary['recordChecks'] == {'passed':3248,'total':3248}
        assert len(summary['walkthroughs']) == 6 and all(c['passed'] for c in summary['walkthroughs'])
        assert not summary['drilldownErrors'] and not summary['drilldownBlocked']
        assert summary['widgets'] == {'total':58,'errors':[]}
        print(json.dumps(summary, indent=2))
    finally:
        server.shutdown()
        thread.join()
