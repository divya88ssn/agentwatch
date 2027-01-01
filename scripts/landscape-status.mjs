// Standalone Phase 3B.1 status contract. Do not alter the legacy CLI or ledgers.
import {readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

export const stream='phase3b-technology-landscape';
export const taskIds=Array.from({length:14},(_,i)=>'TL'+String(i+1).padStart(2,'0'));
const impl=new Set(['not-started','in-progress','partial','implemented','blocked']);
const verified=new Set(['not-run','partial','passed','failed','blocked']);
const criterionStates=new Set(['pending','partial','passed','failed','blocked']);
const nonempty=v=>typeof v==='string'&&v.trim().length>0;
const list=v=>Array.isArray(v)&&v.every(nonempty);
const sha=v=>typeof v==='string'&&/^[0-9a-f]{40}$/.test(v);
const iso=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const activeImpl=new Set(['in-progress','partial','implemented']);
const activeVerification=new Set(['partial','passed','failed']);
const activeCriterion=new Set(['partial','passed','failed']);
const complete=t=>t.implementation==='implemented'&&t.verification==='passed'&&t.acceptance.every(c=>c.status==='passed');

/** Parse only the canonical 8-column TL table; dependency order is a verified gate. */
export function definitions(spec){
 if(typeof spec!=='string')throw Error('Missing Landscape task spec');
 const pinned=[...spec.matchAll(/^Pinned accepted baseline `([0-9a-f]{40})`\s/gm)];
 if(pinned.length!==1)throw Error('Missing or duplicate pinned Landscape baseline in spec');
 const graph=new Map();
 for(const line of spec.split(/\r?\n/)){
  if(!/^\s*\|\s*TL\d+\b/.test(line))continue;
  const cells=line.trim().split(/(?<!\\)\|/).slice(1,-1).map(s=>s.trim());
  const [id,,,title,depsCell,,,acceptance]=cells;
  if(cells.length!==8||!taskIds.includes(id)||graph.has(id)||cells.some(c=>!nonempty(c)))throw Error('Invalid or duplicate Landscape task definition: '+id);
  const dependencies=depsCell==='–'?[]:depsCell.split(',').map(v=>v.trim());
  if((id==='TL01'&&dependencies.length)||(id!=='TL01'&&!dependencies.length)||dependencies.some(d=>!taskIds.includes(d))||new Set(dependencies).size!==dependencies.length)throw Error('Invalid Landscape dependencies: '+id);
  graph.set(id,{id,title,dependencies,acceptance});
 }
 if(graph.size!==taskIds.length||taskIds.some(id=>!graph.has(id)))throw Error('Landscape spec must contain all 14 canonical tasks');
 const visited=new Set(),visiting=new Set();
 function visit(id){
  if(visiting.has(id))throw Error('Cyclic Landscape dependency: '+id);
  if(visited.has(id))return;
  visiting.add(id);
  for(const dep of graph.get(id).dependencies)visit(dep);
  visiting.delete(id);visited.add(id);
 }
 for(const id of taskIds)visit(id);
 return {baselineCommit:pinned[0][1],graph};
}

export function validateLandscapeLedger(ledger,spec,baseline){
 const {baselineCommit,graph}=definitions(spec);
 if(!baseline||baseline.schemaVersion!==1||baseline.workstream!==stream||!nonempty(baseline.cycleId)||!sha(baseline.baselineCommit)||baseline.baselineCommit!==baselineCommit||!['proposed','registered'].includes(baseline.status))throw Error('Invalid or stale Landscape tracking baseline');
 if(!ledger||ledger.schemaVersion!==1||ledger.workstream!==stream||ledger.baselineCommit!==baselineCommit||!iso(ledger.updatedAt)||!Array.isArray(ledger.tasks))throw Error('Invalid or stale Landscape ledger header');
 const byId=new Map();
 for(const t of ledger.tasks){
  const d=graph.get(t?.id);
  if(!d||byId.has(t.id)||t.title!==d.title||!impl.has(t.implementation)||!verified.has(t.verification)||!list(t.remaining)||!Array.isArray(t.acceptance)||t.acceptance.length!==3)throw Error('Invalid or duplicate Landscape task: '+t?.id);
  if(t.specAcceptance!==d.acceptance)throw Error('Canonical Landscape acceptance differs from spec: '+t.id);
  if(t.acceptance.some((c,i)=>!c||c.id!==t.id.toLowerCase()+'-0'+(i+1)||!nonempty(c.criterion)||!criterionStates.has(c.status)||!list(c.evidence)))throw Error('Invalid Landscape criterion ID, text, status or evidence: '+t.id);
  if(t.acceptance.map(c=>c.criterion).join('; ')+'.'!==d.acceptance)throw Error('Landscape decomposed criteria differ from canonical clause: '+t.id);
  for(const c of t.acceptance)if(c.status==='passed'&&!c.evidence.length)throw Error('Passed criterion needs evidence: '+t.id+'/'+c.id);
  if(t.verification==='passed'&&!complete(t))throw Error('Landscape verification passed without implementation and all criteria: '+t.id);
  if(complete(t)?t.remaining.length!==0:t.remaining.length===0)throw Error('Landscape remaining work inconsistent with completion: '+t.id);
  if(t.acceptance.some(c=>c.status==='passed')&&(!activeImpl.has(t.implementation)||!['partial','passed'].includes(t.verification)))throw Error('Passed Landscape criterion without active implementation and verification: '+t.id);
  const started=activeImpl.has(t.implementation)||activeVerification.has(t.verification)||t.acceptance.some(c=>activeCriterion.has(c.status));
  if(baseline.status==='proposed'&&started)throw Error('Landscape draft baseline must be registered before reporting execution: '+t.id);
  byId.set(t.id,t);
 }
 if(byId.size!==graph.size||taskIds.some(id=>!byId.has(id)))throw Error('Landscape ledger must cover all 14 canonical tasks exactly once');
 for(const t of byId.values()){
  const started=activeImpl.has(t.implementation)||activeVerification.has(t.verification)||t.acceptance.some(c=>activeCriterion.has(c.status));
  if(started)for(const dep of graph.get(t.id).dependencies)if(!complete(byId.get(dep)))throw Error('Landscape task requires verified prerequisite: '+t.id+' -> '+dep);
 }
 return {baseline,graph,ledger};
}

export function summarizeLandscape({baseline,graph,ledger}){
 const byId=new Map(ledger.tasks.map(t=>[t.id,t]));
 const tasks=taskIds.map(id=>{
  const t=byId.get(id),dependencies=graph.get(id).dependencies;
  return {id,title:t.title,implementation:t.implementation,verification:t.verification,passed:t.acceptance.filter(c=>c.status==='passed').length,total:t.acceptance.length,dependencies,unmetDependencies:dependencies.filter(d=>!complete(byId.get(d))),remaining:t.remaining};
 });
 const verifiedComplete=ledger.tasks.filter(complete).length;
 return {workstream:stream,baselineCommit:baseline.baselineCommit,trackingStatus:baseline.status,updatedAt:ledger.updatedAt,totalTasks:tasks.length,verifiedComplete,implementedNotVerified:ledger.tasks.filter(t=>t.implementation==='implemented'&&!complete(t)).length,remainingTasks:tasks.length-verifiedComplete,totalCriteria:tasks.reduce((n,t)=>n+t.total,0),passedCriteria:tasks.reduce((n,t)=>n+t.passed,0),tasks};
}

export function loadLandscapeStatus(root){
 const dir=resolve(root,'docs/engineering',stream);
 const read=name=>{
  const p=resolve(dir,name);
  if(!existsSync(p))throw Error('Missing Landscape '+name);
  return readFileSync(p,'utf8');
 };
 return summarizeLandscape(validateLandscapeLedger(JSON.parse(read('task-status.json')),read('tasks.md'),JSON.parse(read('tracking-baseline.json'))));
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 try{
  const args=process.argv.slice(2);
  if(args.length>1||args.some(a=>a!=='--json'))throw Error('Usage: node scripts/landscape-status.mjs [--json]');
  const s=loadLandscapeStatus(process.cwd());
  if(args.includes('--json'))console.log(JSON.stringify(s,null,2));
  else{
   console.log(s.workstream+' ['+s.trackingStatus+']: '+s.verifiedComplete+'/'+s.totalTasks+' verified complete; '+s.implementedNotVerified+' implemented, unverified; '+s.passedCriteria+'/'+s.totalCriteria+' criteria passed');
   for(const t of s.tasks)console.log(t.id+' '+t.implementation+' / '+t.verification+' ('+t.passed+'/'+t.total+') '+t.title+(t.unmetDependencies.length?' | Await verified: '+t.unmetDependencies.join(', '):'')+(t.remaining.length?' | Remaining: '+t.remaining.join('; '):''));
  }
 }catch(error){console.error(error.message);process.exitCode=1}
}
