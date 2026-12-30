import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {loadStatus} from './task-status.mjs';

// Counts are unweighted acceptance gates, not effort estimates or market coverage.
export const ratio=(passed,total)=>({passed,total,percent:total?Math.round(passed*1000/total)/10:null});
const read=(root,path)=>JSON.parse(readFileSync(resolve(root,path),'utf8'));
const phaseSpecs={phase1:'docs/product/phase1.md',phase2:'docs/product/phase2.md'};
const states=new Set(['passed','partial','pending','blocked','failed']);
export function validateProductPhase(phase,spec){
  const expected=new Map();
  for(const line of spec.split(/\r?\n/)){
    const m=line.match(/^\s*\|\s*(P[12]-\d+)\s*\|/);
    if(m){
      const cells=line.trim().split(/(?<!\\)\|/).slice(1,-1).map(x=>x.trim());
      if(expected.has(m[1])||!cells.at(-1))throw Error('Invalid product requirement '+m[1]);
      expected.set(m[1],cells.at(-1));
    }
  }
  if(!expected.size||!Array.isArray(phase.requirements))throw Error('Missing product phase requirements');
  const seen=new Set();
  for(const r of phase.requirements){
    if(!expected.has(r?.id)||seen.has(r.id)||r.specAcceptance!==expected.get(r.id)||!states.has(r.status)||
      !Array.isArray(r.evidence)||r.evidence.some(e=>typeof e!=='string'||!e.trim())||
      typeof r.remaining!=='string'||(r.status==='passed'?(!r.evidence.length||r.remaining.trim()):!r.remaining.trim()))
      throw Error('Invalid requirement evidence or status: '+r?.id);
    seen.add(r.id);
  }
  if(seen.size!==expected.size)throw Error('Product phase ledger omits requirements');
  return ratio(phase.requirements.filter(r=>r.status==='passed').length,phase.requirements.length);
}
function group(summary,label,ids){
  const tasks=summary.tasks.filter(t=>ids.includes(t.id));
  if(tasks.length!==ids.length)throw Error('Missing phase task ID: '+label);
  return {label,ids,tasks:ratio(tasks.filter(t=>t.implementation==='implemented'&&t.verification==='passed'&&t.passed===t.total).length,tasks.length),
    criteria:ratio(tasks.reduce((n,t)=>n+t.passed,0),tasks.reduce((n,t)=>n+t.total,0))};
}
export function phaseStatus(root){
  const review=read(root,'docs/engineering/product-phase-status.json');
  if(review.schemaVersion!==1||!/^\d{4}-\d{2}-\d{2}$/.test(review.asOf)||!/^[a-f0-9]{40}$/.test(review.evidenceCommit)||!Array.isArray(review.phases)||review.phases.length!==2)throw Error('Invalid product phase evidence header');
  const seen=new Set();
  const product=review.phases.map(p=>{
    if(!Object.hasOwn(phaseSpecs,p.id)||seen.has(p.id)||phaseSpecs[p.id]!==p.spec)throw Error('Unknown/duplicate product phase');
    seen.add(p.id);
    return {id:p.id,requirements:validateProductPhase(p,readFileSync(resolve(root,p.spec),'utf8')),open:p.requirements.filter(r=>r.status!=='passed').map(r=>({id:r.id,status:r.status,remaining:r.remaining}))};
  });
  const [source,usecase]=loadStatus(root);
  const groups=[group(source,'Weekly audit delivery',['S1','S2','S3','S4','S5','S6','S7']),
    group(source,'P0 adapter feasibility and pilots',['A1','A2']),
    group(source,'P1 normalization, expansion and operations',['A3','A4','A5']),
    group(source,'P2 extraction, evaluation and publication',['A6','A7','A8']),
    group(usecase,'Registry seed and browse',['U1','U2','U3','U4','U5']),
    group(usecase,'Registry coverage and repeat collection',['U6','U7'])];
  const groupsFor=(summary)=>groups.filter(g=>g.ids.every(id=>summary.tasks.some(t=>t.id===id)));
  const workstreams=[source,usecase].map(s=>{
    const assigned=groupsFor(s).flatMap(g=>g.ids);
    if(assigned.length!==s.totalTasks||new Set(assigned).size!==s.totalTasks)throw Error('Phase groups must cover all tasks exactly once: '+s.workstream);
    return {id:s.workstream,tasks:ratio(s.verifiedComplete,s.totalTasks),criteria:ratio(s.passedCriteria,s.totalCriteria),phases:groupsFor(s)};
  });
  const catalog=read(root,'data/catalog.json'),releases=read(root,'data/releases.json'),changes=read(root,'data/changes.json'),coverage=read(root,'data/market-coverage.json'),workflow=read(root,'data/workflow-steps.json'),cases=read(root,'data/use-cases.json'),sources=read(root,'data/use-case-sources.json');
  const stableIds=new Set(releases.entries.filter(e=>e.status==='released').map(e=>e.id));
  const full=new Set(changes.releaseAnalyses.filter(a=>['analyzed','no_material_changes'].includes(a.status)).map(a=>a.releaseId));
  const partial=new Set(changes.releaseAnalyses.filter(a=>a.status==='partial').map(a=>a.releaseId));
  const knownSteps=new Set(workflow.steps.map(s=>s.workflowId+":"+s.id));
  const proof=new Set(coverage.agents.flatMap(a=>a.workflowEvidence.map(e=>e.workflowId+":"+e.stepId)).filter(id=>knownSteps.has(id)));
  return {asOf:review.asOf,evidenceCommit:review.evidenceCommit,product,workstreams,
    overallBacklog:{tasks:ratio(source.verifiedComplete+usecase.verifiedComplete,source.totalTasks+usecase.totalTasks),criteria:ratio(source.passedCriteria+usecase.passedCriteria,source.totalCriteria+usecase.totalCriteria)},
    coverage:{identities:ratio(coverage.agents.filter(a=>a.identityStatus==='verified').length,catalog.agents.length),datedAgents:ratio(new Set(releases.entries.map(e=>e.agentId)).size,catalog.agents.length),fullyAnalyzedReleases:ratio(full.size,releases.entries.length),partiallyAnalyzedReleases:ratio(partial.size,releases.entries.length),stableReviewedAny:ratio([...stableIds].filter(id=>full.has(id)||partial.has(id)).length,stableIds.size),workflowStepsWithEvidence:ratio(proof.size,workflow.steps.length),agentsWithUseCases:ratio(new Set(cases.entries.map(e=>e.agentId)).size,catalog.agents.length),agentsWithRecurringUseCaseSources:ratio(new Set(sources.sources.filter(s=>s.scope==="recurring-discovery-surface"&&s.access==="public").map(s=>s.agentId)).size,catalog.agents.length),officialSources:catalog.agents.reduce((n,a)=>n+a.sources.length,0),useCaseDiscoverySources:sources.sources.length,useCaseRecords:cases.entries.length}};
}
const fmt=r=>r.passed+'/'+r.total+' ('+(r.percent===null?'n/a':r.percent+'%')+')';
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  try {
    const args=process.argv.slice(2);
    if(args.some(a=>a!=='--json'))throw Error('Usage: node scripts/phase-status.mjs [--json]');
    const s=phaseStatus(process.cwd());
    if(args.includes('--json'))console.log(JSON.stringify(s,null,2));
    else {
      console.log('Product requirements — unweighted verified gates (evidence snapshot '+s.evidenceCommit.slice(0,7)+')');
      for(const p of s.product){console.log(p.id+': '+fmt(p.requirements));for(const o of p.open)console.log('  '+o.id+' '+o.status+': '+o.remaining);}
      console.log('\nCurrent task ledger — verified tasks / passed criteria');
      for(const w of s.workstreams){console.log(w.id+': '+fmt(w.tasks)+' tasks; '+fmt(w.criteria)+' criteria');for(const p of w.phases)console.log('  '+p.label+': '+fmt(p.tasks)+' tasks; '+fmt(p.criteria)+' criteria');}
      console.log('Combined backlog: '+fmt(s.overallBacklog.tasks)+' tasks; '+fmt(s.overallBacklog.criteria)+' criteria');
      console.log('\nMarket evidence coverage (NOT implementation or adoption)');
      for(const [k,v] of Object.entries(s.coverage))console.log('  '+k+': '+(typeof v==='number'?v:fmt(v)));
    }
  }catch(e){console.error(e.message);process.exitCode=1;}
}
