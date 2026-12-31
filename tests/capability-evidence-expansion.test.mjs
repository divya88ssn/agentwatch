import test from 'node:test';
import assert from 'node:assert/strict';
import {loadExpansionContext,validateAcceptedExpansion,validateExpansionCandidate,fingerprint,MANIFEST_SHA,sourceScopeFingerprint} from '../scripts/validate-capability-evidence-expansion.mjs';
import {composeEvidenceExpansion,expansionKey as key} from '../src/capability-evidence-expansion.mjs';

// SYNTHETIC fixtures only; no vendor assertions, source access or actual approval.
// The production overlay and trusted receipts remain empty.
const base=loadExpansionContext(), at='2027-01-01T00:00:00Z', reviewAt='2027-01-01T01:00:00Z';
const lanes=['managed','self-hosted','emerging'], clone=structuredClone;
const pick=({agentId,targetKind,targetId})=>({agentId,targetKind,targetId});
function packet(lane){
 const m=base.manifest, assignedKeys=m.waves.pilot.keys.filter(x=>x.categoryId===lane).map(pick);
 return {schemaVersion:1,manifestId:m.manifestId,manifestSha256:MANIFEST_SHA,immutableBaseCommit:m.baselineCommit,immutableBaseTree:m.baselineTree,baselineSha256:m.baselineSha256,acceptedParentOverlaySha256:fingerprint(base.overlay),sourceScopeRevision:1,sourceScopeSha256:sourceScopeFingerprint(m),waveId:'pilot',laneId:lane,author:'fixture-author-'+lane,createdAt:at,assignedKeys,dispositions:assignedKeys.map(k=>({...k,attemptedAt:null,accessed:false,outcome:'not-attempted',sourceChecks:[],searchScope:null,limitations:['SYNTHETIC not attempted'],nextAction:'SYNTHETIC next action',lastSuccessAt:base.coverage.cells.find(c=>!c.controlProbeId&&key(c)===key(k))?.lastSuccessAt??null,assessmentIds:[],reviewRef:null})),records:[],evidenceReceipts:[],operations:assignedKeys.map(k=>({kind:'disposition',...k}))};
}
function material(mode='native',dependency='built-in',required=false){
 const p=packet('managed'),d=p.dispositions.find(d=>d.targetId==='terminal-execution'),ref={sourceId:'dots-announce',url:base.manifest.sources.find(x=>x.sourceId==='dots-announce').url,kind:'official-doc',locator:'SYNTHETIC fixture only'};
 const r={id:'synthetic-fixture-terminal',...pick(d),pathKey:'synthetic-fixture-path',pathTitle:'SYNTHETIC fixture',pathSummary:'SYNTHETIC fixture only; not a vendor claim.',scope:{product:'dots',version:null,plan:null,platform:null,geography:null,deployment:null,prerequisites:[],permissions:[]},mode,evidenceState:'documented-direct',lifecycle:'released',assertion:mode==='unsupported'?'negative':'positive',evidenceNote:'SYNTHETIC fixture only; not a vendor claim.',limitations:[],evidenceRefs:[ref],checkedAt:at,sourcePublishedAt:null,observedEventDate:null,reviewRef:'fixture-review-managed'};
 Object.assign(d,{attemptedAt:at,accessed:true,outcome:'documented',sourceChecks:[{sourceId:ref.sourceId,url:ref.url,status:'checked',checkedAt:at,note:'SYNTHETIC fixture',locator:ref.locator,failureReason:null}],searchScope:'SYNTHETIC fixture',lastSuccessAt:at,assessmentIds:[r.id],reviewRef:r.reviewRef});
 const part={sourceId:ref.sourceId,url:ref.url,locator:ref.locator,paraphrase:'SYNTHETIC fixture only',sourcePublishedAt:null,observedEventDate:null,checkedAt:at};
 p.records.push(r);p.evidenceReceipts.push({recordId:r.id,capabilityEvidence:{...part},mechanismEvidence:{...part},dependency,required,rationale:'SYNTHETIC fixture rationale'});p.operations.push({kind:'add',recordId:r.id,previousIds:[]});return p;
}
function publish(packets=[material(),packet('self-hosted'),packet('emerging')]){
 const overlay={...base.overlay,waves:[{waveId:'pilot',packets}]};
 const reviews=packets.map(p=>({waveId:p.waveId,laneId:p.laneId,manifestSha256:MANIFEST_SHA,packetSha256:fingerprint(p),reviewedHead:'a'.repeat(40),reviewedTree:'b'.repeat(40),reviewer:'independent-fixture',reviewedAt:reviewAt,outcome:'pass',reviewRef:'fixture-review-'+p.laneId,dispositions:p.dispositions.filter(d=>d.outcome!=='not-attempted').map(d=>({...pick(d),outcome:d.outcome,reviewRef:d.reviewRef})),materialPaths:p.records.map(r=>({recordId:r.id,capabilityEntailment:true,mechanismEntailment:true})),unresolvedKeys:p.dispositions.filter(d=>d.outcome!=='documented').map(key)}));
 const publication={approved:true,owner:'fixture-owner',ownerDecisionRef:'fixture-owner-decision',approvedAt:'2027-01-01T02:00:00Z',waveId:'pilot',manifestSha256:MANIFEST_SHA,parentOverlaySha256:fingerprint(base.overlay),packetSha256s:packets.map(fingerprint),reviewSha256s:reviews.map(fingerprint),reviewedHead:'a'.repeat(40),reviewedTree:'b'.repeat(40),composedSha256:fingerprint(composeEvidenceExpansion(base.assessments,base.coverage,overlay)),acceptedMerge:'c'.repeat(40),actualCiRef:'fixture-ci'};
 return {...base,overlay,receipts:{schemaVersion:1,waves:[{waveId:'pilot',reviews,publication}]}};
}
test('empty accepted overlay preserves exact historical objects and candidate does not publish',()=>{
 const result=validateAcceptedExpansion(base);assert.equal(result.assessments,base.assessments);assert.equal(result.coverage,base.coverage);assert.equal(result.summary.material,0);assert.equal(validateExpansionCandidate(material(),base).candidateOnly,true);assert.equal(base.overlay.waves.length,0);
});
test('synthetic publication requires all three lanes, exact receipt, and only adds scoped records',()=>{
 const result=validateAcceptedExpansion(publish());assert.equal(result.assessments.records.length,base.assessments.records.length+1);assert.deepEqual(result.assessments.records.slice(0,-1),base.assessments.records);assert.equal(result.summary.attempted,1);assert.equal(result.summary.accessed,1);assert.equal(result.summary.reviewed,1);assert.equal(result.summary.material,1);assert.equal(result.summary.outcomes['not-attempted'],26);assert.deepEqual(result.coverage.cells.find(c=>c.agentId==='dots'&&c.targetId==='terminal-execution').assessmentIds,['synthetic-fixture-terminal']);
});
test('synthetic required mechanisms are independently adjudicated',()=>{
 for(const [m,d,r] of [['native','optional-setting',false],['native','ordinary-access',true],['configurable','built-in-configuration',true],['integration-dependent','external-integration',true],['custom-build-required','bespoke-build',true],['unsupported','explicit-negative',true]])assert.equal(validateExpansionCandidate(material(m,d,r),base).candidateOnly,true);
 for(const [m,d,r] of [['native','optional-setting',true],['native','external-integration',true],['configurable','built-in-configuration',false]])assert.throws(()=>validateExpansionCandidate(material(m,d,r),base),/mode|Mode|Required/);
});
test('synthetic candidate tampering and unsafe source rejection',()=>{
 for(const modify of [p=>p.assignedKeys.pop(),p=>p.dispositions.push(p.dispositions[0]),p=>p.records[0].targetId='not-in-cohort',p=>p.records[0].controlProbeId='bad',p=>p.records[0].evidenceRefs[0].url='https://unapproved.invalid/',p=>p.evidenceReceipts.pop(),p=>p.records[0].evidenceRefs.push({sourceId:'dots-release',url:base.manifest.sources.find(x=>x.sourceId==='dots-release').url,kind:'official-doc',locator:'SYNTHETIC unaccessed'}),p=>p.records[0].sourcePublishedAt='2026-01-01',p=>p.records[0].observedEventDate='2026-01-01',p=>p.evidenceReceipts[0].mechanismEvidence.locator='unlinked',p=>p.operations.pop(),p=>p.manifestSha256='bad',p=>p.dispositions.find(x=>x.assessmentIds.length).sourceChecks[0].checkedAt='2027-01-02T00:00:00Z',p=>p.dispositions.find(x=>x.assessmentIds.length).sourceChecks[0].checkedAt='2026-12-31T23:00:00Z',p=>{const d=p.dispositions.find(x=>x.assessmentIds.length);d.outcome='conflicting';d.lastSuccessAt=null},p=>p.dispositions[0].limitations=[],p=>{p.createdAt='2027-01-02T00:00:00Z';const d=p.dispositions.find(x=>x.assessmentIds.length);d.attemptedAt=p.createdAt;d.lastSuccessAt=p.createdAt}]){const p=material();modify(p);assert.throws(()=>validateExpansionCandidate(p,base));}
});
test('review, owner and accepted receipt cannot be replaced by candidate flag',()=>{
 for(const modify of [x=>x.receipts.waves.pop(),x=>x.overlay.waves[0].packets.pop(),x=>x.receipts.waves[0].reviews[0].reviewer=x.overlay.waves[0].packets[0].author,x=>x.receipts.waves[0].reviews[0].materialPaths[0].mechanismEntailment=false,x=>x.receipts.waves[0].publication.approved=false,x=>x.receipts.waves[0].publication.composedSha256='bad',x=>x.receipts.waves[0].publication.reviewedTree='d'.repeat(40)]) {const x=publish();modify(x);assert.throws(()=>validateAcceptedExpansion(x));}
});
test('synthetic failed partial checks preserve previous material and last-success',()=>{
 const p=packet('self-hosted'),d=p.dispositions.find(x=>x.targetId==='agent-delegation'),old=base.coverage.cells.find(x=>!x.controlProbeId&&key(x)===key(d)),s=base.manifest.sources.find(x=>x.agentId==='hermes');
 Object.assign(d,{attemptedAt:at,accessed:false,outcome:'unavailable',sourceChecks:[{sourceId:s.sourceId,url:s.url,status:'unavailable',checkedAt:at,note:'SYNTHETIC failure',locator:null,failureReason:'synthetic only'}],searchScope:'SYNTHETIC fixture',lastSuccessAt:old.lastSuccessAt,reviewRef:'fixture-review-self-hosted'});
 const bad=clone(p);bad.dispositions.find(x=>x.targetId==='agent-delegation').nextAction=null;assert.throws(()=>validateExpansionCandidate(bad,base),/next action/);
 const result=validateAcceptedExpansion(publish([packet('managed'),p,packet('emerging')])),cell=result.coverage.cells.find(x=>!x.controlProbeId&&key(x)===key(d));assert.equal(cell.lastSuccessAt,old.lastSuccessAt);assert.deepEqual(cell.assessmentIds,old.assessmentIds);assert.equal(cell.sourceChecks.length,old.sourceChecks.length+1);assert.equal(result.summary.material,0);assert.equal(result.summary.accessed,0);
});
test('synthetic no-change and exact-scope correction/withdrawal preserve original history',()=>{
 const p=packet('self-hosted'),d=p.dispositions.find(x=>x.targetId==='agent-delegation'),old=base.assessments.records.find(r=>!r.controlProbeId&&key(r)===key(d)),ref={...old.evidenceRefs[0],locator:'SYNTHETIC changed locator'};
 Object.assign(d,{attemptedAt:at,accessed:true,outcome:'documented',sourceChecks:[{sourceId:ref.sourceId,url:ref.url,status:'checked',checkedAt:at,note:'SYNTHETIC recheck',locator:ref.locator,failureReason:null}],searchScope:'SYNTHETIC fixture',lastSuccessAt:at,reviewRef:'fixture-review-self-hosted'});
 assert.throws(()=>validateExpansionCandidate(p,base),/exact prior material/);d.sourceChecks[0].locator=old.evidenceRefs[0].locator;
 const same=validateAcceptedExpansion(publish([packet('managed'),p,packet('emerging')]));assert.equal(same.assessments.records.length,base.assessments.records.length);
 const correction={...clone(old),id:'synthetic-correction',pathTitle:'SYNTHETIC correction',pathSummary:'SYNTHETIC correction',evidenceNote:'SYNTHETIC correction',evidenceRefs:[ref],checkedAt:at,reviewRef:d.reviewRef,supersedes:[old.id]};
 d.sourceChecks[0].locator=ref.locator;p.records.push(correction);d.assessmentIds=[correction.id];const part={sourceId:ref.sourceId,url:ref.url,locator:ref.locator,paraphrase:'SYNTHETIC fixture',sourcePublishedAt:null,observedEventDate:null,checkedAt:at};
 p.evidenceReceipts.push({recordId:correction.id,capabilityEvidence:{...part},mechanismEvidence:{...part},dependency:'built-in',required:false,rationale:'SYNTHETIC fixture'});
 p.operations.push({kind:'correction',recordId:correction.id,previousIds:[old.id]});
 const corrected=validateAcceptedExpansion(publish([packet('managed'),p,packet('emerging')]));assert.deepEqual(corrected.assessments.records.find(r=>r.id===old.id),old);assert.equal(corrected.assessments.records.at(-1).id,correction.id);
 const conflict=clone(p);delete conflict.records[0].supersedes;conflict.records[0].mode='unsupported';conflict.records[0].assertion='negative';conflict.evidenceReceipts[0].dependency='explicit-negative';conflict.evidenceReceipts[0].required=true;conflict.operations.at(-1).kind='add';conflict.operations.at(-1).previousIds=[];
 assert.throws(()=>validateExpansionCandidate(conflict,base),/Comparable contradictory/);
 const cd=conflict.dispositions.find(x=>x.targetId==='agent-delegation');cd.outcome='conflicting';cd.lastSuccessAt=base.coverage.cells.find(x=>!x.controlProbeId&&key(x)===key(cd)).lastSuccessAt;assert.equal(validateExpansionCandidate(conflict,base).candidateOnly,true);
 const bad=clone(p);bad.records[0].scope.plan='SYNTHETIC other scope';assert.throws(()=>validateExpansionCandidate(bad,base),/scope/);
 correction.lifecycle='removed-withdrawn';p.operations.at(-1).kind='withdrawal';assert.equal(validateExpansionCandidate(p,base).candidateOnly,true);
});
