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
