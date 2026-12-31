import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {applyStatusCorrection,entryHash} from '../scripts/status-correction.mjs';
const catalog=JSON.parse(readFileSync(new URL('../data/catalog.json',import.meta.url)));
const history=JSON.parse(readFileSync(new URL('../docs/engineering/source-refresh/status-correction-siri-history.json',import.meta.url)));
const prior={schemaVersion:1,lastRun:null,coverage:{},entries:[history.before]};
const proposal={schemaVersion:1,baseSha:history.priorAcceptedCommit,entryId:history.before.id,priorFingerprint:entryHash(history.before),before:history.before,after:history.after,sourceEvidence:history.sourceEvidence,rationale:history.rationale,review:'pending'};
test('replay real previously reviewed Siri status correction without mutating old snapshot or inventing release',()=>{
 const r=applyStatusCorrection(catalog,prior,proposal,history.priorAcceptedCommit);
 assert.deepEqual(r.candidate.entries,[history.after]);
 assert.deepEqual(prior.entries,[history.before]);
 assert.deepEqual(r.history.before,history.before);assert.deepEqual(r.history.after,history.after);
 assert.equal(r.history.state,'candidate-pending-review');assert.ok(r.history.requiresIndependentReview);assert.ok(r.history.requiresOwnerApproval);
 const again=applyStatusCorrection(catalog,r.candidate,proposal,history.priorAcceptedCommit);
 assert.equal(again.history.state,'already-applied-no-op-unverified-prior');assert.equal(again.history.priorMatchesAcceptedSnapshot,false);assert.equal(again.history.requiresIndependentReview,true);assert.equal(again.history.requiresOwnerApproval,false);assert.deepEqual(again.candidate,r.candidate);
});
test('reject stale base/prior fingerprint, source expansion and unsafe automatic approval',()=>{
 assert.throws(()=>applyStatusCorrection(catalog,prior,proposal,'a'.repeat(40)),/pending correction/);
 assert.throws(()=>applyStatusCorrection(catalog,prior,{...proposal,priorFingerprint:'bad'},history.priorAcceptedCommit),/fingerprint/);
 assert.throws(()=>applyStatusCorrection(catalog,prior,{...proposal,review:'approved'},history.priorAcceptedCommit),/pending correction/);
 assert.throws(()=>applyStatusCorrection(catalog,prior,{...proposal,sourceEvidence:['https://other.example/release']},history.priorAcceptedCommit),/exact official event/);
 assert.throws(()=>applyStatusCorrection(catalog,prior,{...proposal,after:{...proposal.after,url:'https://www.apple.com/newsroom/other'}},history.priorAcceptedCommit),/identity\/source correction/);
 const stale={...prior,entries:[{...history.before,title:'Different accepted title'}]};
 assert.throws(()=>applyStatusCorrection(catalog,stale,proposal,history.priorAcceptedCommit),/Accepted record changed/);
});

test('already-applied data no-op cannot certify caller-supplied historical before state',()=>{
 const current={...prior,entries:[history.after]};
 const fabricated={...history.before,title:'Synthetic alternative prior title'};
 const r=applyStatusCorrection(catalog,current,{...proposal,before:fabricated,priorFingerprint:entryHash(fabricated)},history.priorAcceptedCommit);
 assert.deepEqual(r.candidate,current);
 assert.equal(r.history.priorMatchesAcceptedSnapshot,false);
 assert.equal(r.history.requiresIndependentReview,true);
 assert.equal(r.history.requiresOwnerApproval,false);
});
