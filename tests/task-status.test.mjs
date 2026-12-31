import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {taskIds,validateLedger,summarize,loadStatus} from '../scripts/task-status.mjs';

const spec='| S1 | scope | test |\n| P0 / A1 — inventory | work | all sources |';
const ledger=()=>({schemaVersion:1,workstream:'source-refresh',baselineCommit:'a'.repeat(40),updatedAt:'2026-12-30',tasks:[
{id:'S1',title:'scope',specAcceptance:'test',implementation:'implemented',verification:'passed',acceptance:[{id:'c1',criterion:'test',status:'passed',evidence:['tests/test.mjs']}],remaining:[]},
{id:'A1',title:'inventory',specAcceptance:'all sources',implementation:'partial',verification:'partial',acceptance:[{id:'c1',criterion:'all sources',status:'partial',evidence:['data/inventory.json']}],remaining:['check remaining sources']}
]});
test('spec stable IDs and ledger statuses yield conservative completion counts',()=>{
 assert.deepEqual(taskIds(spec),['S1','A1']);
 const s=summarize(validateLedger(ledger(),spec,'source-refresh','a'.repeat(40)));
 assert.equal(s.verifiedComplete,1);assert.equal(s.remainingTasks,1);assert.equal(s.passedCriteria,1);
});
test('reject missing/duplicate tasks and invalid criterion evidence',()=>{
 let x=ledger();x.tasks.pop();assert.throws(()=>validateLedger(x,spec,'source-refresh','a'.repeat(40)),/every spec task/);
 x=ledger();x.tasks[1].id='S1';assert.throws(()=>validateLedger(x,spec,'source-refresh','a'.repeat(40)),/duplicate task/);
 x=ledger();x.tasks[0].acceptance[0].evidence=[];assert.throws(()=>validateLedger(x,spec,'source-refresh','a'.repeat(40)),/needs evidence/);
});
test('pending or partial acceptance cannot be marked verified complete',()=>{
 let x=ledger();x.tasks[1].implementation='implemented';x.tasks[1].verification='passed';assert.throws(()=>validateLedger(x,spec,'source-refresh','a'.repeat(40)),/all criteria/);
 x=ledger();x.tasks[1].remaining=[];assert.throws(()=>validateLedger(x,spec,'source-refresh','a'.repeat(40)),/needs remaining/);
});
test('reject a changed canonical acceptance clause or mismatched cycle baseline',()=>{
 let x=ledger();x.tasks[1].specAcceptance='weaker requirement';assert.throws(()=>validateLedger(x,spec,'source-refresh','a'.repeat(40)),/differs from spec/);
 x=ledger();x.baselineCommit='b'.repeat(40);assert.throws(()=>validateLedger(x,spec,'source-refresh','a'.repeat(40)),/Invalid ledger header/);
});
test('present workstream ledgers conform to their specs; require both through release gate',()=>{
 const root=fileURLToPath(new URL('..',import.meta.url));
 assert.doesNotThrow(()=>loadStatus(root,{allowMissing:true}));
});

import {mkdtempSync,cpSync,rmSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const actualRoot=fileURLToPath(new URL('..',import.meta.url));
const p3='docs/engineering/phase3-capability-atlas/';
function fixture(fn){
 const root=mkdtempSync(join(tmpdir(),'phase3-ledger-'));
 try{
  cpSync(join(actualRoot,'docs'),join(root,'docs'),{recursive:true});
  // Negative scenarios must not inherit execution progress as the live ledger advances.
  mutate(root,p3+'task-status.json',v=>{for(const t of v.tasks){
   t.implementation='not-started';t.verification='not-run';t.remaining=['fixture pending work'];
   for(const c of t.acceptance){c.status='pending';c.evidence=[]}
  }});
  fn(root);
 }
 finally{rmSync(root,{recursive:true,force:true})}
}
function mutate(root,path,fn){const p=join(root,path),v=JSON.parse(readFileSync(p));fn(v);writeFileSync(p,JSON.stringify(v))}
test('Phase 3 is registered separately; strict prior stream status and counts retained',()=>{
 const [source,registry,phase3]=loadStatus(actualRoot);
 assert.deepEqual([source.totalTasks,registry.totalTasks,phase3.totalTasks],[15,7,22]);
 assert.equal(source.totalCriteria+registry.totalCriteria,71);
 assert.equal(phase3.totalCriteria,66);
 assert.notEqual(phase3.baselineCommit,source.baselineCommit);
 assert.equal(phase3.verifiedComplete+phase3.remainingTasks,22);
});
test('Phase 3 missing ledger is rejected even with legacy allowMissing; baseline must match',()=>{
 fixture(root=>{rmSync(join(root,p3,'task-status.json'));assert.throws(()=>loadStatus(root,{allowMissing:true}),/Missing task-status/)});
 fixture(root=>{mutate(root,p3+'task-status.json',v=>v.baselineCommit='a'.repeat(40));assert.throws(()=>loadStatus(root),/Invalid ledger header/)});
 fixture(root=>{mutate(root,p3+'tracking-baseline.json',v=>v.status='proposed-registration-pending');assert.throws(()=>loadStatus(root),/Invalid Phase 3 tracking baseline/)});
});
test('Phase 3 rejects omitted, duplicated or altered task/criterion and false completion',()=>{
 for(const [change,re] of [
  [v=>v.tasks.pop(),/cover every spec task/],
  [v=>v.tasks[1].id=v.tasks[0].id,/duplicate task/],
  [v=>v.tasks[0].specAcceptance='changed',/differs from spec/],
  [v=>v.tasks[0].acceptance.pop(),/decomposed criteria/],
  [v=>v.tasks[0].acceptance[0].criterion='changed',/decomposed criteria/],
  [v=>v.tasks[0].acceptance[0].id='different',/decomposed criteria/],
  [v=>{v.tasks[0].implementation='implemented';v.tasks[0].verification='passed';v.tasks[0].remaining=[]},/all criteria/]
 ])fixture(root=>{mutate(root,p3+'task-status.json',change);assert.throws(()=>loadStatus(root),re)});
});
function markVerified(t){
 t.implementation='implemented';t.verification='passed';t.remaining=[];
 for(const c of t.acceptance){c.status='passed';c.evidence=['reviewed-fixture']}
}
test('Phase 3 passed criterion cannot inflate counts without task implementation and verification',()=>{
 fixture(root=>{mutate(root,p3+'task-status.json',v=>{const c=v.tasks[1].acceptance[0];c.status='passed';c.evidence=['fixture']});assert.throws(()=>loadStatus(root),/without active implementation and verification: C302/)});
 fixture(root=>{mutate(root,p3+'task-status.json',v=>{markVerified(v.tasks[0]);const t=v.tasks[1];t.implementation='in-progress';t.acceptance[0].status='passed';t.acceptance[0].evidence=['fixture']});assert.throws(()=>loadStatus(root),/without active implementation and verification: C302/)});
});
test('Phase 3 mandatory dependencies prevent verified or partially started downstream work',()=>{
 fixture(root=>{mutate(root,p3+'task-status.json',v=>markVerified(v.tasks[1]));assert.throws(()=>loadStatus(root),/requires verified prerequisite: C302 -> C301/)});
 fixture(root=>{mutate(root,p3+'task-status.json',v=>v.tasks[1].implementation='in-progress');assert.throws(()=>loadStatus(root),/requires verified prerequisite: C302 -> C301/)});
 fixture(root=>{mutate(root,p3+'task-status.json',v=>{markVerified(v.tasks[0]);markVerified(v.tasks[1]);markVerified(v.tasks[2]);markVerified(v.tasks[4])});assert.throws(()=>loadStatus(root),/requires verified prerequisite: C305 -> C304/)});
 fixture(root=>{mutate(root,p3+'task-status.json',v=>{markVerified(v.tasks[0]);markVerified(v.tasks[1]);v.tasks[2].implementation='partial';v.tasks[2].verification='partial';v.tasks[2].acceptance[0].status='passed';v.tasks[2].acceptance[0].evidence=['fixture'];v.tasks.reverse()});const s=loadStatus(root)[2];assert.equal(s.verifiedComplete,2);assert.equal(s.passedCriteria,7)});
 fixture(root=>{mutate(root,p3+'task-status.json',v=>{v.tasks[1].implementation='blocked';v.tasks[1].verification='blocked';v.tasks[1].acceptance[0].status='blocked'});assert.equal(loadStatus(root)[2].verifiedComplete,0)});
});
test('Phase 3 canonical dependency graph rejects unknown, duplicate, malformed, rootless and cyclic dependency rows',()=>{
 for(const [from,to,error] of [
  ['| C301 | capability_taxonomy_curator |','| C999 | capability_taxonomy_curator |',/Invalid Phase 3 dependencies/],
  ['| C301 | capability_taxonomy_curator |','| C301,C301 | capability_taxonomy_curator |',/Invalid Phase 3 dependencies/],
  ['| C301 | capability_taxonomy_curator |','| C301;C303 | capability_taxonomy_curator |',/Invalid Phase 3 dependencies/],
  ['| C301 | capability_taxonomy_curator |','| – | capability_taxonomy_curator |',/Invalid Phase 3 dependencies/],
  ['| C301 | capability_taxonomy_curator |','| C303 | capability_taxonomy_curator |',/Cyclic Phase 3 dependency/]
 ])fixture(root=>{const path=join(root,p3,'tasks.md');const original=readFileSync(path,'utf8');const updated=original.replace(from,to);assert.notEqual(original,updated);writeFileSync(path,updated);assert.throws(()=>loadStatus(root),error)});
});
