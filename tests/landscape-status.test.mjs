import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,writeFileSync,rmSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {definitions,validateLandscapeLedger,summarizeLandscape,loadLandscapeStatus,stream} from '../scripts/landscape-status.mjs';

const actualRoot=fileURLToPath(new URL('..',import.meta.url));
const relative=join('docs','engineering',stream);
const actualDir=join(actualRoot,relative);
const canonicalSpec=readFileSync(join(actualDir,'tasks.md'),'utf8');
const actualLedger=JSON.parse(readFileSync(join(actualDir,'task-status.json'),'utf8'));
const actualBaseline=JSON.parse(readFileSync(join(actualDir,'tracking-baseline.json'),'utf8'));
function fixture(status='registered'){
 const baseline={...actualBaseline,status};
 const ledger=structuredClone(actualLedger);
 for(const t of ledger.tasks){
  t.implementation='not-started';t.verification='not-run';t.remaining=['fixture pending'];
  for(const c of t.acceptance){c.status='pending';c.evidence=[];}
 }
 return {baseline,ledger,spec:canonicalSpec};
}
const validate=f=>validateLandscapeLedger(f.ledger,f.spec,f.baseline);
const summarize=f=>summarizeLandscape(validate(f));
function markComplete(t){
 t.implementation='implemented';t.verification='passed';t.remaining=[];
 for(const c of t.acceptance){c.status='passed';c.evidence=['fictional-test-evidence'];}
}
function mutate(fn){const f=fixture();fn(f);return f;}
test('Landscape live ledger and spec retain separate 14 tasks / 42 criteria denominator',()=>{
 const s=loadLandscapeStatus(actualRoot);
 assert.equal(s.workstream,stream);assert.equal(s.totalTasks,14);assert.equal(s.totalCriteria,42);
 assert.equal(s.verifiedComplete+s.remainingTasks,14);
 assert.equal(s.tasks.length,14);assert.equal(s.baselineCommit,actualBaseline.baselineCommit);
 assert.equal(s.trackingStatus,actualBaseline.status);
 assert.deepEqual(s.tasks.find(t=>t.id==='TL12').dependencies,['TL09','TL11']);
});
test('proposed baseline is explicit zero-progress draft; registered baseline allows real progress',()=>{
 const draft=fixture('proposed');const s=summarize(draft);
 assert.equal(s.trackingStatus,'proposed');assert.equal(s.verifiedComplete,0);assert.equal(s.passedCriteria,0);
 markComplete(draft.ledger.tasks[0]);
 assert.throws(()=>validate(draft),/must be registered/);
 draft.baseline.status='registered';
 assert.equal(summarize(draft).verifiedComplete,1);
});
test('do not count implemented, unverified or blocked work as complete, preserve unmet dependencies',()=>{
 const f=fixture();let s=summarize(f);
 assert.deepEqual(s.tasks[1].unmetDependencies,['TL01']);
 f.ledger.tasks[0].implementation='implemented';
 s=summarize(f);assert.equal(s.implementedNotVerified,1);assert.equal(s.verifiedComplete,0);
 markComplete(f.ledger.tasks[0]);const t=f.ledger.tasks[1];t.implementation='partial';t.verification='partial';
 t.acceptance[0].status='passed';t.acceptance[0].evidence=['fictional-fixture'];
 f.ledger.tasks[2].implementation='blocked';f.ledger.tasks[2].verification='blocked';f.ledger.tasks[2].acceptance[0].status='blocked';
 f.ledger.tasks.reverse();s=summarize(f);
 assert.equal(s.verifiedComplete,1);assert.equal(s.passedCriteria,4);assert.equal(s.remainingTasks,13);
 assert.deepEqual(s.tasks[2].unmetDependencies,['TL02']);
 assert.deepEqual(s.tasks[1].unmetDependencies,[]);
});
test('reject ledger and spec omissions, duplicates, invalid task/criterion or changed acceptance',()=>{
 for(const [change,error] of [
  [f=>f.ledger.tasks.pop(),/cover all 14/],
  [f=>f.ledger.tasks[1].id=f.ledger.tasks[0].id,/duplicate Landscape task/],
  [f=>f.ledger.tasks[0].title='changed',/Invalid or duplicate Landscape task/],
  [f=>f.ledger.tasks[0].implementation='done',/Invalid or duplicate Landscape task/],
  [f=>f.ledger.tasks[0].verification='verified',/Invalid or duplicate Landscape task/],
  [f=>f.ledger.tasks[0].acceptance[0].status='complete',/Invalid Landscape criterion/],
  [f=>f.ledger.tasks[0].acceptance.pop(),/Invalid or duplicate Landscape task/],
  [f=>f.ledger.tasks[0].acceptance[0].id='tl01-02',/Invalid Landscape criterion/],
  [f=>f.ledger.tasks[0].acceptance[0].criterion='changed',/decomposed criteria differ/],
  [f=>f.ledger.tasks[0].specAcceptance='weaker',/Canonical Landscape acceptance differs/],
  [f=>f.spec=f.spec.split('\n').filter(l=>!l.startsWith('| TL14 ')).join('\n'),/all 14 canonical tasks/],
  [f=>f.spec+='\n'+f.spec.split('\n').find(l=>l.startsWith('| TL14 ')),/duplicate Landscape task definition/]
 ])assert.throws(()=>validate(mutate(change)),error);
});
test('reject stale or invalid pins and invalid date, including coordinated wrong ledger/cycle pins',()=>{
 for(const [change,error] of [
  [f=>f.ledger.baselineCommit='a'.repeat(40),/stale Landscape ledger header/],
  [f=>{f.ledger.baselineCommit=f.baseline.baselineCommit='a'.repeat(40);},/stale Landscape tracking baseline/],
  [f=>f.baseline.status='not-registered',/Invalid or stale Landscape tracking baseline/],
  [f=>f.baseline.cycleId='',/Invalid or stale Landscape tracking baseline/],
  [f=>f.ledger.workstream='phase3-capability-atlas',/Invalid or stale Landscape ledger header/],
  [f=>f.ledger.updatedAt='2026-02-30',/Invalid or stale Landscape ledger header/],
  [f=>f.spec=f.spec.replace('Pinned accepted baseline','Baseline'),/Missing or duplicate pinned Landscape baseline/]
 ])assert.throws(()=>validate(mutate(change)),error);
});
test('reject false verification, missing evidence, missing or inconsistent remaining work',()=>{
 for(const [change,error] of [
  [f=>{const t=f.ledger.tasks[0];t.implementation='implemented';t.verification='passed';t.remaining=[];},/without implementation and all criteria/],
  [f=>{const t=f.ledger.tasks[0];markComplete(t);t.implementation='partial';},/without implementation and all criteria/],
  [f=>{const t=f.ledger.tasks[0];markComplete(t);t.acceptance[0].evidence=[];},/Passed criterion needs evidence/],
  [f=>{const t=f.ledger.tasks[0];markComplete(t);t.acceptance[0].evidence=[''];},/Invalid Landscape criterion/],
  [f=>f.ledger.tasks[0].remaining=[],/remaining work inconsistent/],
  [f=>{const t=f.ledger.tasks[0];markComplete(t);t.remaining=['pending'];},/remaining work inconsistent/],
  [f=>{const c=f.ledger.tasks[0].acceptance[0];c.status='passed';c.evidence=['fictional'];},/without active implementation and verification/],
  [f=>{const t=f.ledger.tasks[0];t.implementation='in-progress';t.acceptance[0].status='passed';t.acceptance[0].evidence=['fictional'];},/without active implementation and verification/]
 ])assert.throws(()=>validate(mutate(change)),error);
});
test('dependency graph rejects unknown, duplicate, rootless and cyclic prerequisites',()=>{
 for(const [from,to,error] of [
  ['| TL01 | backend + curator |','| TL99 | backend + curator |',/Invalid Landscape dependencies/],
  ['| TL01 | backend + curator |','| TL01, TL01 | backend + curator |',/Invalid Landscape dependencies/],
  ['| TL01 | backend + curator |','| – | backend + curator |',/Invalid Landscape dependencies/],
  ['| TL01 | backend + curator |','| TL03 | backend + curator |',/Cyclic Landscape dependency/]
 ]){
  const updated=canonicalSpec.replace(from,to);assert.notEqual(updated,canonicalSpec);
  assert.throws(()=>definitions(updated),error);
 }
});
test('gates prevent starting or completing downstream before every verified prerequisite, even in reordered ledger',()=>{
 for(const [change,error] of [
  [f=>f.ledger.tasks[1].implementation='in-progress',/TL02 -> TL01/],
  [f=>markComplete(f.ledger.tasks[1]),/TL02 -> TL01/],
  [f=>{markComplete(f.ledger.tasks[0]);markComplete(f.ledger.tasks[1]);markComplete(f.ledger.tasks[2]);markComplete(f.ledger.tasks[4]);},/TL05 -> TL04/],
  [f=>{markComplete(f.ledger.tasks[0]);markComplete(f.ledger.tasks[1]);markComplete(f.ledger.tasks[2]);markComplete(f.ledger.tasks[3]);markComplete(f.ledger.tasks[4]);markComplete(f.ledger.tasks[5]);markComplete(f.ledger.tasks[6]);markComplete(f.ledger.tasks[8]);f.ledger.tasks.reverse();},/TL09 -> TL08/]
 ])assert.throws(()=>validate(mutate(change)),error);
 const f=fixture();
 for(const t of f.ledger.tasks)markComplete(t);
 f.ledger.tasks.reverse();const s=summarize(f);
 assert.equal(s.verifiedComplete,14);assert.equal(s.passedCriteria,42);
 assert.equal(s.remainingTasks,0);assert.equal(s.tasks[0].id,'TL01');
});
test('standalone load rejects any missing file without changing legacy stream reporting',()=>{
 const f=fixture();const root=mkdtempSync(join(tmpdir(),'landscape-status-'));
 try{
  const dir=join(root,relative);mkdirSync(dir,{recursive:true});
  const files=[['tasks.md',f.spec],['tracking-baseline.json',JSON.stringify(f.baseline)],['task-status.json',JSON.stringify(f.ledger)]];
  for(const [name,contents] of files)writeFileSync(join(dir,name),contents);
  assert.equal(loadLandscapeStatus(root).totalTasks,14);
  for(const [name,contents] of files){
   rmSync(join(dir,name));assert.throws(()=>loadLandscapeStatus(root),/Missing Landscape/);writeFileSync(join(dir,name),contents);
  }
 }finally{rmSync(root,{recursive:true,force:true});}
});
