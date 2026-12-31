import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,mkdirSync,writeFileSync,symlinkSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {loadAssessmentContext} from '../scripts/validate-capability-assessments.mjs';
import {fingerprint,validateCandidate,resolveCandidatePath} from '../scripts/capability-assessment-candidates.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../data/'+p+'.json',import.meta.url),'utf8'));
const context=loadAssessmentContext();
// Explicit synthetic assessment and blank frozen coverage baseline; do not
// depend on mutable accepted pilot record state or make actual vendor claims.
const prior={id:'c319-synthetic-baseline',agentId:'dots',targetKind:'legacy',targetId:'persistent-memory',
 pathKey:'synthetic-memory-path',pathTitle:'Synthetic path',pathSummary:'Synthetic fixture only',
 scope:{product:'ChatGPT dots',version:null,plan:null,platform:null,geography:null,deployment:null,prerequisites:['Fixture prerequisite'],permissions:[]},
 mode:'native',evidenceState:'documented-conditional',lifecycle:'released',assertion:'positive',
 evidenceNote:'Synthetic original scoped assertion; no actual source claim.',limitations:['Synthetic fixture only.'],
 evidenceRefs:[{sourceId:'dots-help',url:'https://help.openai.com/en/articles/20001530-getting-started-with-your-dot',kind:'official-doc',locator:'Synthetic exact section'}],
 checkedAt:'2027-01-01T00:00:00Z',sourcePublishedAt:null,observedEventDate:null,reviewRef:'synthetic-fixture-review'};
const blank=read('capability-assessment-coverage');blank.cells=blank.cells.map(c=>{
 const {agentId,targetKind,targetId,controlProbeId,controlAction}=c;
 return {...(controlProbeId?{controlProbeId,controlAction}:{}),agentId,targetKind,targetId,status:'not-attempted',checkedAt:null,lastSuccessAt:null,sourceChecks:[],searchScope:null,limitations:['Synthetic untouched cell.'],nextAction:'Synthetic next check.',assessmentIds:[],reviewRef:null};
});
const cell=blank.cells.find(c=>c.agentId===prior.agentId&&c.targetKind===prior.targetKind&&c.targetId===prior.targetId);
Object.assign(cell,{status:'documented',checkedAt:prior.checkedAt,lastSuccessAt:prior.checkedAt,
 sourceChecks:prior.evidenceRefs.map(r=>({sourceId:r.sourceId,url:r.url,status:'checked',checkedAt:prior.checkedAt,note:'Synthetic check.'})),
 searchScope:'Synthetic scope.',limitations:['Synthetic fixture only.'],nextAction:null,assessmentIds:[prior.id],reviewRef:'synthetic-fixture-review'});
const base={commit:'a'.repeat(40),assessments:{schemaVersion:1,records:[prior]},coverage:blank,contextFingerprint:fingerprint(context)};
const time=new Date(Date.parse(cell.checkedAt)+86400000).toISOString();
const target={agentId:prior.agentId,targetKind:prior.targetKind,targetId:prior.targetId,pathKey:prior.pathKey,scope:prior.scope};
const checks=prior.evidenceRefs.map(r=>({sourceId:r.sourceId,url:r.url,status:'checked',checkedAt:time,note:'Synthetic fixture recheck; no actual source access.'}));
const pending='pending-independent-review:C319';
const candidate=(patch={})=>({schemaVersion:1,baseCommit:base.commit,baseFingerprint:fingerprint(base),classification:'no-change',inputKind:'reviewed-fixture',target,sourceChecks:checks,searchScope:'Synthetic fixture scoped path only.',limitations:['Synthetic scenario, not actual evidence.'],nextAction:'Independent reviewer required.',observation:null,...patch});
const valid=patch=>validateCandidate(candidate(patch),base,context);
const invalid=(patch,regex)=>assert.throws(()=>valid(patch),regex);
test('C319 deterministic nonpublishing no-change, partial/failure receipt preserves historical IDs and last success; retry is independent',()=>{
 const original=structuredClone(base),fixture=candidate();
 const first=valid({}),second=valid({});
 assert.deepEqual(first,second);assert.deepEqual(fixture,candidate());
 assert.deepEqual(base,original);assert.equal(first.proposedObservation,null);assert.equal(first.promotionAllowed,false);assert.equal(first.pathCheckSuccessful,true);
 assert.deepEqual(first.retainedRecordIds,[prior.id]);assert.equal(first.retainedCellLastSuccessAt,cell.lastSuccessAt);
 for(const [classification,status] of [['partial','partial'],['failure','unavailable'],['needs-analyst','checked']]){
  const receipt=valid({classification,sourceChecks:checks.map(c=>({...c,status}))});
  assert.equal(receipt.pathCheckSuccessful,false);assert.equal(receipt.retainedCellLastSuccessAt,cell.lastSuccessAt);assert.deepEqual(receipt.retainedRecordIds,[prior.id]);assert.equal(receipt.proposedObservation,null);
 }
 assert.deepEqual(valid({}),first);
});
test('C319 exact accepted base and scope/source receipts; reject stale, malformed, wrong scope, unauthorized, duplicates and promotion',()=>{
 invalid({baseCommit:'b'.repeat(40)},/Stale/);
 invalid({baseFingerprint:'0'.repeat(64)},/fingerprint/);
 invalid({promotionAllowed:true},/promotion forbidden/);
 invalid({inputKind:'runtime-execution'},/provenance/);
 invalid({target:{...target,targetKind:'facet'}},/frozen/);
 invalid({target:{...target,scope:{...target.scope,product:'unknown'}}},/scope mismatch/);
 invalid({target:{...target,scope:{...target.scope,version:'different'}}},/existing scoped path/);
 invalid({target:{...target,controlProbeId:'other',controlAction:'inspect'}},/frozen/);
 invalid({sourceChecks:[...checks,...checks]},/Duplicate/);
 invalid({sourceChecks:checks.map(c=>({...c,checkedAt:cell.checkedAt}))},/newer/);
 invalid({sourceChecks:checks.map(c=>({...c,sourceId:'unknown-source'}))},/every active/);
 invalid({sourceChecks:checks.map(c=>({...c,url:'https:/example.invalid'}))},/HTTPS/);
 invalid({sourceChecks:checks.map(c=>({...c,status:'unavailable'}))},/complete/);
 invalid({classification:'failure'},/inaccessible/);
 invalid({classification:'partial'},/incomplete/);
 invalid({classification:'no-change',observation:prior},/Nonmaterial/);
});
const correct=(patch={})=>({...prior,id:'c319-synthetic-only-correction',checkedAt:time,supersedes:[prior.id],reviewRef:pending,mode:'configurable',evidenceNote:'Synthetic fixture correction only: explicit configuration requirement.',evidenceRefs:prior.evidenceRefs.map(r=>({...r,locator:r.locator+'; synthetic corrected locator'})),...patch});
test('C319 material correction/removal retains history, denies no-op and cross-path or unreviewed promotion',()=>{
 const r=correct();
 const out=valid({classification:'explicit-correction',observation:r});
 assert.deepEqual(out.retainedRecordIds,[prior.id]);assert.equal(out.proposedObservation.id,r.id);assert.equal(out.promotionAllowed,false);
 assert.deepEqual(out,valid({classification:'explicit-correction',observation:r}));
 const removal=correct({lifecycle:'removed-withdrawn',mode:'unsupported',assertion:'negative',observedEventDate:time,evidenceNote:'Synthetic explicit withdrawal only.'});
 assert.equal(valid({classification:'explicit-removal',observation:removal}).proposedObservation.lifecycle,'removed-withdrawn');
 invalid({classification:'explicit-correction',observation:{...prior,id:r.id,checkedAt:time,supersedes:[prior.id],reviewRef:pending}},/no-op/);
 invalid({classification:'explicit-correction',observation:{...r,id:prior.id}},/Duplicate/);
 invalid({classification:'explicit-correction',observation:{...r,scope:{...r.scope,version:'elsewhere'}}},/scope/);
 invalid({classification:'explicit-correction',observation:{...r,supersedes:[]}},/supersede/);
 invalid({classification:'explicit-correction',observation:{...r,reviewRef:'self-approved'}},/pending/);
 invalid({classification:'explicit-correction',observation:{...r,evidenceRefs:[]}},/evidence/);
 invalid({classification:'explicit-removal',observation:r},/withdrawal/);
 invalid({classification:'explicit-correction',observation:removal},/explicit-removal/);
 invalid({classification:'explicit-correction',observation:r,sourceChecks:checks.map(c=>({...c,status:'unavailable'}))},/completed/);
 invalid({classification:'new-observation',observation:r},/existing|replace|accepted/);
});
test('C319 candidate path is isolated, traversal and symlink escape denied, no output writes',()=>{
 const repo=mkdtempSync(join(tmpdir(),'c319-path-'));
 try{
  const dir=join(repo,'data/backfill/phase3/candidates');mkdirSync(dir,{recursive:true});
  writeFileSync(join(dir,'test.json'),'{}');writeFileSync(join(repo,'canon.json'),'{}');
  assert.equal(resolveCandidatePath('data/backfill/phase3/candidates/test.json',repo),join(dir,'test.json'));
  assert.throws(()=>resolveCandidatePath('canon.json',repo),/outside/);
  assert.throws(()=>resolveCandidatePath('data/backfill/phase3/candidates/../../canon.json',repo),/inside/);
  symlinkSync(join(repo,'canon.json'),join(dir,'escape.json'));assert.throws(()=>resolveCandidatePath('data/backfill/phase3/candidates/escape.json',repo),/symlink/);
 }finally{rmSync(repo,{recursive:true,force:true});}
});
test('C319 new path and material change are separate, repeat base-bound candidate cannot replay against modified base',()=>{
 const newTarget={...target,pathKey:'synthetic-new-path'};
 const observation=correct({pathKey:newTarget.pathKey,supersedes:[],evidenceNote:'Synthetic new path fixture.'});
 const newReceipt=valid({classification:'new-observation',target:newTarget,observation});
 assert.deepEqual(newReceipt.retainedRecordIds,[]);assert.equal(newReceipt.proposedObservation.pathKey,newTarget.pathKey);
 const changed=valid({classification:'material-change',observation:correct()});assert.equal(changed.classification,'material-change');
 assert.throws(()=>validateCandidate(candidate(),{...base,commit:'c'.repeat(40)},context),/Stale/);
 const changedBase={...base,assessments:{...base.assessments,records:[...base.assessments.records,observation]}};
 assert.throws(()=>validateCandidate(candidate(),changedBase,context),/fingerprint/);
});

test('C319 explicit null control pair never aliases a non-control path; valid paired probe retains typed identity',()=>{
 for(const classification of ['no-change','partial','material-change']){
  const sourceChecks=classification==='partial'?checks.map(s=>({...s,status:'partial'})):checks;
  const observation=classification==='material-change'?correct():null;
  for(const pair of [{controlProbeId:null,controlAction:null},{controlProbeId:'',controlAction:''},{controlProbeId:'model-provider-edit',controlAction:null},{controlProbeId:'model-provider-edit'},{controlAction:'edit'}]){
   invalid({classification,target:{...target,...pair},sourceChecks,observation},/target\/control pair/);
  }
 }
 assert.equal(valid({}).promotionAllowed,false);
 // An exact real frozen control target is separate even while unresolved; the
 // fictional source receipt is not an actual vendor action or capability claim.
 const control=base.coverage.cells.find(c=>c.agentId==='dots'&&c.controlProbeId==='model-provider-edit');
 const ctrlTarget={agentId:control.agentId,targetKind:control.targetKind,targetId:control.targetId,controlProbeId:control.controlProbeId,controlAction:control.controlAction,pathKey:'synthetic-scoped-control',scope:target.scope};
 const receipt=valid({classification:'partial',target:ctrlTarget,sourceChecks:checks.map(c=>({...c,status:'partial'}))});
 assert.equal(receipt.target.controlProbeId,'model-provider-edit');assert.equal(receipt.target.controlAction,'edit');assert.equal(receipt.promotionAllowed,false);
 invalid({classification:'partial',target:{...ctrlTarget,controlAction:'inspect'},sourceChecks:checks.map(c=>({...c,status:'partial'}))},/frozen/);
});
