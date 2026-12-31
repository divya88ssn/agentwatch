import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {phaseStatus,ratio,validateProductPhase} from '../scripts/phase-status.mjs';
test('phase scores are unweighted and never count partial as complete',()=>{
  const spec='| P1-01 | feature | evidence |\n| P1-02 | update | actual run |';
  const phase={requirements:[{id:'P1-01',specAcceptance:'evidence',status:'passed',evidence:['test'],remaining:''},{id:'P1-02',specAcceptance:'actual run',status:'partial',evidence:[],remaining:'wait for actual run'}]};
  assert.deepEqual(validateProductPhase(phase,spec),ratio(1,2));
  assert.equal(ratio(0,0).percent,null);
  phase.requirements[1].status='passed';assert.throws(()=>validateProductPhase(phase,spec),/Invalid requirement/);
  phase.requirements.pop();assert.throws(()=>validateProductPhase(phase,spec),/omits requirements/);
});
test('phase report integrates complete ledger, actual data coverage and product requirements',()=>{
  const root=fileURLToPath(new URL('..',import.meta.url));
  const s=phaseStatus(root);
  assert.equal(s.product.length,2);
  assert.equal(s.overallBacklog.tasks.total,s.workstreams.reduce((n,w)=>n+w.tasks.total,0));
  assert.equal(s.overallBacklog.criteria.total,s.workstreams.reduce((n,w)=>n+w.criteria.total,0));
  for(const w of s.workstreams)assert.equal(w.tasks.total,w.phases.reduce((n,p)=>n+p.tasks.total,0));
  assert.ok(s.coverage.fullyAnalyzedReleases.passed+s.coverage.partiallyAnalyzedReleases.passed<=s.coverage.fullyAnalyzedReleases.total);
  const sources=JSON.parse(readFileSync(resolve(root,'data/use-case-sources.json'),'utf8')).sources;
  assert.equal(s.coverage.agentsWithRecurringUseCaseSources.passed,new Set(sources.filter(e=>e.scope==='recurring-discovery-surface'&&e.access==='public').map(e=>e.agentId)).size);
  assert.ok(s.coverage.agentsWithRecurringUseCaseSources.passed>0);
});

import {mkdtempSync,cpSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
const p3root=fileURLToPath(new URL('..',import.meta.url));
const p3path='docs/engineering/phase3-capability-atlas/product-phase-status.json';
function p3Fixture(change,re,unverifiedPrerequisite=false){
 const root=mkdtempSync(join(tmpdir(),'phase3-product-'));
 try{
  cpSync(join(p3root,'docs'),join(root,'docs'),{recursive:true});
  cpSync(join(p3root,'data'),join(root,'data'),{recursive:true});
  // The forged-product-pass negative case must be independent of real progress.
  // Reset only the missing C321 prerequisite and its dependent C322 in this
  // temporary copy, so the fixture remains false even after their real acceptance.
  if(unverifiedPrerequisite){
   const tasksPath=join(root,'docs/engineering/phase3-capability-atlas/task-status.json');
   const ledger=JSON.parse(readFileSync(tasksPath));
   for(const task of ledger.tasks.filter(t=>['C321','C322'].includes(t.id))){
    task.implementation='not-started';task.verification='not-run';
    task.remaining=['Synthetic missing prerequisite'];
    for(const criterion of task.acceptance){criterion.status='pending';criterion.evidence=[];}
   }
   writeFileSync(tasksPath,JSON.stringify(ledger));
  }
  const path=join(root,p3path),v=JSON.parse(readFileSync(path));
  // In the forged-pass case, no copied real product gate may be passed.
  // Forge only P3-01 below, then require its missing-prerequisite exception.
  if(unverifiedPrerequisite)for(const requirement of v.phases[0].requirements){
   requirement.status='pending';requirement.evidence=[];requirement.remaining='Synthetic product baseline pending';
  }
  if(change===null)rmSync(path);else{change(v);writeFileSync(path,JSON.stringify(v))}
  assert.throws(()=>phaseStatus(root),re);
 }finally{rmSync(root,{recursive:true,force:true})}
}
test('legacy phase ratios stay distinct; Phase 3 and expanded totals independently labeled',()=>{
 const s=phaseStatus(p3root);
 assert.equal(s.product.length,2);
 assert.equal(s.workstreams.length,2);
 assert.equal(s.overallBacklog.tasks.total,22);
 assert.equal(s.overallBacklog.criteria.total,71);
 assert.equal(s.phase3.product.id,'phase3');
 assert.equal(s.phase3.product.requirements.total,6);
 assert.equal(s.phase3.workstream.tasks.total,22);
 assert.equal(s.phase3.workstream.criteria.total,66);
 assert.equal(s.phase3.workstream.phases.reduce((n,p)=>n+p.tasks.total,0),22);
 assert.equal(s.expandedBacklog.tasks.total,44);
 assert.equal(s.expandedBacklog.criteria.total,137);
 assert.equal(s.expandedBacklog.tasks.passed,s.overallBacklog.tasks.passed+s.phase3.workstream.tasks.passed);
 assert.equal(s.expandedBacklog.criteria.passed,s.overallBacklog.criteria.passed+s.phase3.workstream.criteria.passed);
 const ledger=JSON.parse(readFileSync(resolve(p3root,'docs/engineering/phase3-capability-atlas/task-status.json'),'utf8'));
 const verified=ledger.tasks.find(t=>t.id==='C318').verification==='passed';
 assert.deepEqual(s.phase3.researchTargets.canonical,{planned:378,actualReviewed:verified?378:null});
 assert.deepEqual(s.phase3.researchTargets.granular,{planned:504,actualReviewed:verified?504:null});
 assert.deepEqual(s.phase3.researchTargets.control,{plannedMinimum:147,actualReviewed:verified?147:null});
});
test('Phase 3 product ledger required; rejects stale baseline, missing duplicate changed clauses and false completion',()=>{
 p3Fixture(null,/ENOENT/);
 p3Fixture(v=>v.baselineCommit='a'.repeat(40),/Invalid Phase 3 product evidence header/);
 p3Fixture(v=>v.phases.push(v.phases[0]),/Invalid Phase 3 product evidence header/);
 p3Fixture(v=>v.phases[0].requirements.pop(),/omits requirements/);
 p3Fixture(v=>v.phases[0].requirements[1].id='P3-01',/Invalid requirement/);
 p3Fixture(v=>v.phases[0].requirements[0].specAcceptance='changed',/Invalid requirement/);
 p3Fixture(v=>{const r=v.phases[0].requirements[0];r.status='passed';r.evidence=['fixture'];r.remaining=''},/before verified task prerequisites/,true);
});
