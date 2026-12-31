import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {loadStatus,readPhase3Baseline,phase3Stream} from './task-status.mjs';
import {checkMatrices} from './integrate-phase3-matrices.mjs';

// Counts are unweighted acceptance gates, not effort estimates or market coverage.
export const ratio=(passed,total)=>({passed,total,percent:total?Math.round(passed*1000/total)/10:null});
const read=(root,path)=>JSON.parse(readFileSync(resolve(root,path),'utf8'));
const phaseSpecs={phase1:'docs/product/phase1.md',phase2:'docs/product/phase2.md'};
const phase3Spec='docs/product/phase3/README.md';
// P3 gates correspond to independently verified tasks, including final QA/publication where specified.
const phase3Prerequisites={
  'P3-01':['C302','C303','C321'],
  'P3-02':['C304','C305','C306','C307','C321'],
  'P3-03':['C311','C312','C313','C321'],
  'P3-04':['C308','C313','C321'],
  'P3-05':['C309','C310','C314','C315','C316','C317','C318'],
  'P3-06':['C301','C319','C320','C321','C322']
};
const states=new Set(['passed','partial','pending','blocked','failed']);
export function validateProductPhase(phase,spec){
  const expected=new Map();
  for(const line of spec.split(/\r?\n/)){
    const m=line.match(/^\s*\|\s*(P[123]-\d+)\s*\|/);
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
  const [source,usecase,phase3]=loadStatus(root);
  const phase3Baseline=readPhase3Baseline(root);
  const p3Review=read(root,'docs/engineering/'+phase3Stream+'/product-phase-status.json');
  if(p3Review.schemaVersion!==1||p3Review.baselineCommit!==phase3Baseline.baselineCommit||!/^\d{4}-\d{2}-\d{2}$/.test(p3Review.asOf)||!/^([a-f0-9]{40})$/.test(p3Review.evidenceCommit)||!Array.isArray(p3Review.phases)||p3Review.phases.length!==1||p3Review.phases[0]?.id!=='phase3'||p3Review.phases[0]?.spec!==phase3Spec)throw Error('Invalid Phase 3 product evidence header');
  const p3=p3Review.phases[0];
  const p3Requirements=validateProductPhase(p3,readFileSync(resolve(root,phase3Spec),'utf8'));
  const verifiedTasks=new Set(phase3.tasks.filter(t=>t.implementation==='implemented'&&t.verification==='passed'&&t.passed===t.total).map(t=>t.id));
  for(const r of p3.requirements){
    if(!Object.hasOwn(phase3Prerequisites,r.id))throw Error('Unregistered Phase 3 requirement '+r.id);
    if(r.status==='passed'&&!phase3Prerequisites[r.id].every(id=>verifiedTasks.has(id)))throw Error('Phase 3 requirement passed before verified task prerequisites: '+r.id);
  }
  const phase3Track={baselineCommit:phase3Baseline.baselineCommit,asOf:p3Review.asOf,evidenceCommit:p3Review.evidenceCommit,
    product:{id:'phase3',requirements:p3Requirements,open:p3.requirements.filter(r=>r.status!=='passed').map(r=>({id:r.id,status:r.status,remaining:r.remaining}))},
    workstream:{id:phase3Stream,tasks:ratio(phase3.verifiedComplete,phase3.totalTasks),criteria:ratio(phase3.passedCriteria,phase3.totalCriteria),phases:[
      group(phase3,'Shared foundation',['C301','C302','C303','C304','C305','C306','C307','C308']),
      group(phase3,'Verified pilot',['C309','C310']),
      group(phase3,'Parallel implementation and research',['C311','C312','C313','C314','C315','C316','C317','C318','C319']),
      group(phase3,'Integration and release',['C320','C321','C322'])]},
    researchTargets:{canonical:{planned:378,actualReviewed:null},granular:{planned:504,actualReviewed:null},control:{plannedMinimum:147,actualReviewed:null},note:'Approved planning denominators only; no assessed coverage computed by C301. Actual evidence requires C309/C310 and later reviewed data. Separate axes; do not sum.'}};
  if(verifiedTasks.has('C318')){
    const report=checkMatrices(root);
    phase3Track.researchTargets={canonical:{planned:378,actualReviewed:report.reviewedDispositions.canonical},granular:{planned:504,actualReviewed:report.reviewedDispositions.granular},control:{plannedMinimum:147,actualReviewed:report.reviewedDispositions.controls},note:'Independently reviewed bounded dispositions; partial and no-evidence are not unsupported. Material evidence is not released availability or runtime support. Separate axes; do not sum.'};
    phase3Track.researchCoverage=report;
  }
  const expandedBacklog={tasks:ratio(source.verifiedComplete+usecase.verifiedComplete+phase3.verifiedComplete,source.totalTasks+usecase.totalTasks+phase3.totalTasks),criteria:ratio(source.passedCriteria+usecase.passedCriteria+phase3.passedCriteria,source.totalCriteria+usecase.totalCriteria+phase3.totalCriteria)};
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
  return {asOf:review.asOf,evidenceCommit:review.evidenceCommit,product,workstreams,phase3:phase3Track,expandedBacklog,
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
      console.log('Combined backlog (legacy Phase 1/2 workstreams): '+fmt(s.overallBacklog.tasks)+' tasks; '+fmt(s.overallBacklog.criteria)+' criteria');
      console.log('\nPhase 3 (separate registration, baseline '+s.phase3.baselineCommit.slice(0,7)+', evidence '+s.phase3.evidenceCommit.slice(0,7)+')');
      console.log('  Product requirements: '+fmt(s.phase3.product.requirements));
      for(const o of s.phase3.product.open)console.log('  '+o.id+' '+o.status+': '+o.remaining);
      const w=s.phase3.workstream;console.log('  Tasks: '+fmt(w.tasks)+'; criteria: '+fmt(w.criteria));
      for(const p of w.phases)console.log('  '+p.label+': '+fmt(p.tasks)+' tasks; '+fmt(p.criteria)+' criteria');
      console.log('Expanded backlog (legacy + Phase 3): '+fmt(s.expandedBacklog.tasks)+' tasks; '+fmt(s.expandedBacklog.criteria)+' criteria');
      if(s.phase3.researchCoverage){
        const r=s.phase3.researchCoverage;
        console.log('Phase 3 reviewed dispositions (NOT runtime or current generally available support): canonical '+r.reviewedDispositions.canonical+'/378; granular '+r.reviewedDispositions.granular+'/504; controls '+r.reviewedDispositions.controls+'/147.');
        console.log('  Material scoped cells: '+r.currentMaterialCells.canonical+' canonical; '+r.currentMaterialCells.granular+' granular; '+r.currentMaterialCells.controls+' controls.');
        console.log('  Documentary assertions: '+r.freshAssertions.positive+' positive, '+r.freshAssertions.negative+' negative; lifecycle released '+r.lifecycle.released+', beta-preview '+r.lifecycle['beta-preview']+', planned '+r.lifecycle.planned+', withdrawn '+r.lifecycle['removed-withdrawn']+', unknown '+r.lifecycle.unknown+'.');
      }else console.log('Phase 3 planned research scope (not evidence coverage): canonical 378; granular 504; controls at least 147. Actual reviewed: not computed by C301.');
      console.log('\nMarket evidence coverage (NOT implementation or adoption)');
      for(const [k,v] of Object.entries(s.coverage))console.log('  '+k+': '+(typeof v==='number'?v:fmt(v)));
    }
  }catch(e){console.error(e.message);process.exitCode=1;}
}
