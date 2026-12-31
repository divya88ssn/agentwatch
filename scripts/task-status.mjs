import {readFileSync,existsSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';

export const legacyStreams=['source-refresh','use-case-registry'];
export const phase3Stream='phase3-capability-atlas';
export const streams=[...legacyStreams,phase3Stream];
const impl=new Set(['not-started','in-progress','partial','implemented','blocked']);
const verified=new Set(['not-run','partial','passed','failed','blocked']);
const criterionStates=new Set(['pending','partial','passed','failed','blocked']);
const nonempty=x=>typeof x==='string'&&x.trim().length>0;
const list=x=>Array.isArray(x)&&x.every(nonempty);
const iso=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!Number.isNaN(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const sha=x=>typeof x==='string'&&/^[0-9a-f]{40}$/.test(x);

export function taskDefinitions(spec){
  const definitions=new Map();
  for(const line of spec.split(/\r?\n/)){
    const m=line.match(/^\s*\|\s*(?:P\d+\s*\/\s*)?([A-Z]+\d+)\b/);
    if(m){
      const cells=line.trim().split(/(?<!\\)\|/).slice(1,-1).map(x=>x.trim());
      const acceptance=cells.at(-1);
      if(definitions.has(m[1])||cells.length<3||!nonempty(acceptance))throw Error('Invalid or duplicate spec task: '+m[1]);
      definitions.set(m[1],acceptance);
    }
  }
  if(!definitions.size)throw Error('Missing task IDs in spec');
  return definitions;
}
export const taskIds=spec=>[...taskDefinitions(spec).keys()];
// Phase 3 alone uses its canonical verified-dependency column as an execution gate.
export function phase3Dependencies(spec,definitions=taskDefinitions(spec)){
  const graph=new Map();
  for(const line of spec.split(/\r?\n/)){
    const m=line.match(/^\s*\|\s*(C3\d{2})\b/);
    if(!m)continue;
    const cells=line.trim().split(/(?<!\\)\|/).slice(1,-1).map(x=>x.trim());
    const id=m[1],cell=cells[4];
    if(cells.length!==8||cells[0]!==id||!definitions.has(id)||!cell)throw Error('Invalid Phase 3 dependency row: '+id);
    const deps=cell==='–'?[]:cell.split(',').map(x=>x.trim());
    if((id==='C301'&&deps.length)||(id!=='C301'&&!deps.length)||deps.some(d=>!/^C3\d{2}$/.test(d)||!definitions.has(d))||new Set(deps).size!==deps.length)throw Error('Invalid Phase 3 dependencies: '+id);
    graph.set(id,deps);
  }
  if(!graph.has('C301')||graph.size!==definitions.size)throw Error('Missing canonical Phase 3 dependency rows');
  const visiting=new Set(),visited=new Set();
  function visit(id){
    if(visiting.has(id))throw Error('Cyclic Phase 3 dependency: '+id);
    if(visited.has(id))return;
    if(!graph.has(id))throw Error('Unknown Phase 3 dependency: '+id);
    visiting.add(id);
    for(const dep of graph.get(id))visit(dep);
    visiting.delete(id);visited.add(id);
  }
  for(const id of graph.keys())visit(id);
  return graph;
}
const taskIsVerified=t=>t.implementation==='implemented'&&t.verification==='passed'&&t.acceptance.every(c=>c.status==='passed');

export function validateLedger(ledger,spec,stream,expectedBaseline){
  if(!ledger||ledger.schemaVersion!==1||ledger.workstream!==stream||!streams.includes(stream)||!sha(ledger.baselineCommit)||!sha(expectedBaseline)||ledger.baselineCommit!==expectedBaseline||!iso(ledger.updatedAt)||!Array.isArray(ledger.tasks))throw Error('Invalid ledger header: '+stream);
  const expected=taskDefinitions(spec),seen=new Set();
  for(const t of ledger.tasks){
    if(!t||!expected.has(t.id)||seen.has(t.id)||!nonempty(t.title)||!impl.has(t.implementation)||!verified.has(t.verification)||!Array.isArray(t.acceptance)||!t.acceptance.length||!list(t.remaining))throw Error('Invalid or duplicate task: '+t?.id);
    if(t.specAcceptance!==expected.get(t.id))throw Error('Canonical acceptance clause differs from spec: '+t.id);
    seen.add(t.id);
    const criterionIds=new Set();
    for(const c of t.acceptance){
      if(!c||!nonempty(c.id)||criterionIds.has(c.id)||!nonempty(c.criterion)||!criterionStates.has(c.status)||!list(c.evidence))throw Error('Invalid criterion: '+t.id);
      criterionIds.add(c.id);
      if(c.status==='passed'&&!c.evidence.length)throw Error('Passed criterion needs evidence: '+t.id+'/'+c.id);
    }
    if(stream===phase3Stream&&(t.acceptance.length!==3||t.acceptance.some((c,i)=>c.id!==t.id.toLowerCase()+'-0'+(i+1))||t.acceptance.map(c=>c.criterion).join('; ')+'.'!==t.specAcceptance))throw Error('Phase 3 decomposed criteria differ from canonical clause or IDs: '+t.id);
    const all=t.acceptance.every(c=>c.status==='passed');
    if(t.verification==='passed'&&(t.implementation!=='implemented'||!all))throw Error('Verification passed without implementation and all criteria: '+t.id);
    if(t.verification!=='passed'&&!t.remaining.length)throw Error('Unverified task needs remaining work: '+t.id);
    if(t.verification==='passed'&&t.remaining.length)throw Error('Verified task has remaining work: '+t.id);
  }
  if(seen.size!==expected.size)throw Error('Ledger must cover every spec task exactly once: '+stream);
  if(stream===phase3Stream){
    const graph=phase3Dependencies(spec,expected),byId=new Map(ledger.tasks.map(t=>[t.id,t]));
    for(const t of ledger.tasks){
      const passed=t.acceptance.some(c=>c.status==='passed');
      if(passed&&(!['in-progress','partial','implemented'].includes(t.implementation)||!['partial','passed'].includes(t.verification)))throw Error('Passed Phase 3 criterion without active implementation and verification: '+t.id);
      const started=['in-progress','partial','implemented'].includes(t.implementation)||['partial','passed','failed'].includes(t.verification)||t.acceptance.some(c=>['partial','passed','failed'].includes(c.status));
      if(started)for(const dep of graph.get(t.id))if(!taskIsVerified(byId.get(dep)))throw Error('Phase 3 task requires verified prerequisite: '+t.id+' -> '+dep);
    }
  }
  return ledger;
}
export function summarize(ledger){
  const tasks=ledger.tasks,done=tasks.filter(t=>t.implementation==='implemented'&&t.verification==='passed'&&t.acceptance.every(c=>c.status==='passed'));
  const criteria=tasks.flatMap(t=>t.acceptance);
  return {workstream:ledger.workstream,baselineCommit:ledger.baselineCommit,updatedAt:ledger.updatedAt,totalTasks:tasks.length,verifiedComplete:done.length,
    implementedNotVerified:tasks.filter(t=>t.implementation==='implemented'&&t.verification!=='passed').length,
    remainingTasks:tasks.length-done.length,totalCriteria:criteria.length,passedCriteria:criteria.filter(c=>c.status==='passed').length,
    tasks:tasks.map(t=>({id:t.id,title:t.title,implementation:t.implementation,verification:t.verification,passed:t.acceptance.filter(c=>c.status==='passed').length,total:t.acceptance.length,remaining:t.remaining}))};
}
export function readPhase3Baseline(root){
  const cycle=JSON.parse(readFileSync(resolve(root,'docs/engineering',phase3Stream,'tracking-baseline.json'),'utf8'));
  if(cycle.schemaVersion!==1||cycle.workstream!==phase3Stream||!sha(cycle.baselineCommit)||!nonempty(cycle.cycleId)||cycle.status!=='registered')throw Error('Invalid Phase 3 tracking baseline');
  return cycle;
}
export function loadStatus(root,{allowMissing=false}={}){
  const cycle=JSON.parse(readFileSync(resolve(root,'docs/engineering/task-tracking-cycle.json'),'utf8'));
  if(cycle.schemaVersion!==1||!sha(cycle.baselineCommit)||!nonempty(cycle.cycleId))throw Error('Invalid task tracking cycle baseline');
  const summaries=[];
  for(const stream of streams){
    const dir=resolve(root,'docs/engineering',stream),path=resolve(dir,'task-status.json');
    if(!existsSync(path)){if(allowMissing&&legacyStreams.includes(stream))continue;throw Error('Missing task-status.json: '+stream)}
    const ledger=JSON.parse(readFileSync(path,'utf8')),spec=readFileSync(resolve(dir,'tasks.md'),'utf8');
    summaries.push(summarize(validateLedger(ledger,spec,stream,stream===phase3Stream?readPhase3Baseline(root).baselineCommit:cycle.baselineCommit)));
  }
  return summaries;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  try{
    const args=process.argv.slice(2);
    if(args.some(a=>!['--json','--allow-missing'].includes(a)))throw Error('Usage: node scripts/task-status.mjs [--json] [--allow-missing]');
    const status=loadStatus(process.cwd(),{allowMissing:args.includes('--allow-missing')});
    if(args.includes('--json'))console.log(JSON.stringify(status,null,2));
    else{
      for(const s of status){
        console.log('\n'+s.workstream+': '+s.verifiedComplete+'/'+s.totalTasks+' verified complete; '+s.implementedNotVerified+' implemented, unverified; '+s.passedCriteria+'/'+s.totalCriteria+' criteria passed');
        for(const t of s.tasks)console.log(t.id+' '+t.implementation+' / '+t.verification+' ('+t.passed+'/'+t.total+') '+t.title+(t.remaining.length?' | Remaining: '+t.remaining.join('; '):''));
      }
      if(status.length!==streams.length)console.log('Incomplete integration: one or more ledgers missing; not ready for owner review.');
    }
  }catch(e){console.error(e.message);process.exitCode=1}
}
