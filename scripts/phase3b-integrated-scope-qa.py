"""Independent exact-tree scope verification. No CI duplication."""
import argparse,hashlib,json,subprocess,re
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--repo',required=True);p.add_argument('--output',required=True);p.add_argument('--fixture',required=True);a=p.parse_args()
repo=Path(a.repo)
def git(*args):return subprocess.check_output(['git',*args],cwd=repo)
fixture=json.loads(Path(a.fixture).read_text());baseline=fixture['baselineCommit']
head=git('rev-parse','HEAD').decode().strip();tree=git('rev-parse','HEAD^{tree}').decode().strip()
modified={'AGENTS.md','docs/product/roadmap.md','package.json','src/main.tsx','src/atlas-routing.ts'}
added_prefixes=('docs/engineering/phase3b-competitive-intelligence/','docs/engineering/phase3b-technology-evolution/','docs/engineering/phase3b-completion/')
added_exact={'docs/product/phase3b/competitive-intelligence.md','docs/product/phase3b/technology-evolution.md','data/technology-evolution.json','data/competitive-intelligence.json','src/CompetitiveIntelligence.tsx','src/competitive-intelligence.ts','src/competitive-intelligence.css','src/TechnologyEvolution.tsx','src/technology-evolution.ts','src/technology-evolution.css','scripts/phase3b-status.mjs'}
rows=[]
for line in git('diff','--name-status',baseline,head).decode().splitlines():
 status,path=line.split('\t',1)
 allowed=status=='M' and path in modified or status=='A' and (path in added_exact or path.startswith(added_prefixes) or re.match(r'^(scripts|tests)/[^/]*(competitive|evolution|phase3b)[^/]*\.(mjs|py)$',path))
 rows.append({'status':status,'path':path,'allowed':bool(allowed)})
authorities=[]
for path,digest in fixture['authoritySha256'].items():
 actual=hashlib.sha256(git('show',head+':'+path)).hexdigest()
 authorities.append({'path':path,'expected':digest,'actual':actual,'same':actual==digest})
orig_ledgers=git('ls-tree','-r','--name-only',baseline,'docs/engineering').decode().splitlines()
orig_ledgers=[f for f in orig_ledgers if 'task-status.json' in f or 'task-tracking-cycle.json' in f or 'product-phase-status.json' in f or 'coverage' in f and f.endswith('.json')]
ledger_checks=[{'path':f,'unchanged':git('show',baseline+':'+f)==git('show',head+':'+f)} for f in orig_ledgers]
original=json.loads(git('show',baseline+':package.json'));candidate=json.loads(git('show',head+':package.json'))
# No dependency, package metadata, or old script regression beyond dev/build checks.
for k,v in original.items():
 if k!='scripts':assert candidate[k]==v,k
for k,v in original['scripts'].items():
 if k not in ('dev','build'):assert candidate['scripts'][k]==v,k
for k in ('dev','build'):
 assert 'npm run validate-competitive-intelligence -- --app-check' in candidate['scripts'][k]
 assert 'npm run validate-technology-evolution -- --app-check' in candidate['scripts'][k]
 assert 'npm run validate-capability-evidence-expansion' in candidate['scripts'][k] and 'npm run validate-technology-landscape -- --app-check' in candidate['scripts'][k]
git('diff','--check',baseline,head)
result={'head':head,'tree':tree,'baseline':baseline,'diff':rows,'authorities':authorities,'oldLedgerChecks':ledger_checks,'packageScope':'Only additive app-check gates; old scripts/dependencies metadata preserved','whitespace':'pass','passed':all(r['allowed'] for r in rows) and all(r['same'] for r in authorities) and all(r['unchanged'] for r in ledger_checks)}
Path(a.output).write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps({'head':head,'tree':tree,'changedFiles':len(rows),'authorityHashes':len(authorities),'unchangedLedgers':len(ledger_checks),'passed':result['passed']},indent=2))
if not result['passed']:
 print('UNEXPECTED PATHS:',[r for r in rows if not r['allowed']])
 raise SystemExit(1)
