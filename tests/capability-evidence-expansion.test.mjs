import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {verifyPublicationGit,stagePath,ciPath,ciResultPath,ciHeader,ciFooter} from '../scripts/cee-publication-provenance.mjs';
import {loadExpansionContext,validateAcceptedExpansion as validateAccepted,validateExpansionCandidate,validateStageCandidate,fingerprint,MANIFEST_SHA,sourceScopeFingerprint,emptyOverlay} from '../scripts/validate-capability-evidence-expansion.mjs';
import {composeEvidenceExpansion,expansionKey as key} from '../src/capability-evidence-expansion.mjs';

// SYNTHETIC fixtures only; no vendor assertions, source access or actual approval.
// Pin the immutable baseline, not the current production publication state.
// Production verification remains mandatory in npm CI via its own validator.
const fixtureContext=context=>({...context,overlay:emptyOverlay(context.manifest),receipts:{schemaVersion:1,waves:[]}});
const base=fixtureContext(loadExpansionContext()), at='2027-01-01T00:00:00Z', reviewAt='2027-01-01T01:00:00Z';
const validateAcceptedExpansion=x=>validateAccepted(x,{asOf:Date.parse('2027-01-01T09:00:00Z')});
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
 const proposal={schemaVersion:2,stageApproved:true,owner:'fixture-owner',ownerDecisionRef:'fixture-owner-decision',approvedAt:'2027-01-01T02:00:00Z',waveId:'pilot',manifestSha256:MANIFEST_SHA,parentOverlaySha256:fingerprint(base.overlay),priorReceiptsSha256:fingerprint(base.receipts),packetSha256s:packets.map(fingerprint),reviewSha256s:reviews.map(fingerprint),reviewedHead:'a'.repeat(40),reviewedTree:'b'.repeat(40),composedSha256:fingerprint(composeEvidenceExpansion(base.assessments,base.coverage,overlay))};
 const stageProof={proposalSha256:fingerprint(proposal),stagedMerge:'c'.repeat(40),stagedTree:'d'.repeat(40),stageBase:'e'.repeat(40),stageHead:'f'.repeat(40),mergedAt:'2027-01-01T03:00:00Z',ciCommand:'npm run ci',ciExitCode:0,ciStartedAt:'2027-01-01T04:00:00Z',ciCompletedAt:'2027-01-01T05:00:00Z',ciLogSha256:'1'.repeat(64),ciRef:ciPath('pilot')};
 const publication={proposal,stageProof,activation:{approved:true,activationOwner:'fixture-owner',activationDecisionRef:'fixture-activation',approvedAt:'2027-01-01T06:00:00Z',stageProofSha256:fingerprint(stageProof)}};
 return {...base,overlay,receipts:{schemaVersion:2,waves:[{waveId:'pilot',reviews,publication}]}};
}
test('empty accepted overlay preserves exact historical objects and candidate does not publish',()=>{
 const result=validateAcceptedExpansion(base);assert.equal(result.assessments,base.assessments);assert.equal(result.coverage,base.coverage);assert.equal(result.summary.material,0);assert.equal(validateExpansionCandidate(material(),base).candidateOnly,true);assert.equal(base.overlay.waves.length,0);
});
test('synthetic fixture reset is independent of an already populated overlay and registry',()=>{
 const populated=publish(),isolated=fixtureContext(populated);
 assert.equal(populated.overlay.waves.length,1);assert.equal(populated.receipts.waves.length,1);
 assert.equal(isolated.overlay.waves.length,0);assert.equal(isolated.receipts.waves.length,0);
 assert.equal(isolated.assessments,populated.assessments);assert.equal(isolated.coverage,populated.coverage);
 assert.equal(validateExpansionCandidate(material(),isolated).candidateOnly,true);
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
 for(const modify of [x=>x.receipts.waves.pop(),x=>x.overlay.waves[0].packets.pop(),x=>x.receipts.waves[0].reviews[0].reviewer=x.overlay.waves[0].packets[0].author,x=>x.receipts.waves[0].reviews[0].materialPaths[0].mechanismEntailment=false,x=>x.receipts.waves[0].publication.activation.approved=false,x=>x.receipts.waves[0].publication.proposal.composedSha256='bad',x=>x.receipts.waves[0].publication.proposal.reviewedTree='d'.repeat(40)]) {const x=publish();modify(x);assert.throws(()=>validateAcceptedExpansion(x));}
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
test('synthetic receipt failure: no legacy publication, no prefilled or future proof, no missing owner activation',()=>{
 const mods=[
  x=>x.receipts.schemaVersion=1,
  x=>x.receipts.waves[0].publication.proposal.stageApproved=false,
  x=>delete x.receipts.waves[0].publication.stageProof,
  x=>x.receipts.waves[0].publication.stageProof.ciExitCode=1,
  x=>x.receipts.waves[0].publication.proposal.priorReceiptsSha256='f'.repeat(64),
  x=>x.receipts.waves[0].publication.stageProof.stagedMerge=x.receipts.waves[0].publication.proposal.reviewedHead,
  x=>x.receipts.waves[0].publication.activation.approvedAt='2027-01-01T04:30:00Z',
  x=>x.receipts.waves[0].publication.activation.approvedAt='2027-01-02T04:30:00Z',
  x=>x.receipts.waves[0].publication.activation.approvedAt='2026-12-32T04:30:00Z',
  x=>x.receipts.waves[0].publication.activation.stageProofSha256='f'.repeat(64),
  x=>x.receipts.waves[0].publication.activation.activationOwner='another-fixture',
  x=>x.receipts.waves[0].publication.activation.activationDecisionRef=x.receipts.waves[0].publication.proposal.ownerDecisionRef
 ];
 for(const mod of mods){const x=publish();mod(x);assert.throws(()=>validateAcceptedExpansion(x));}
});

test('SYNTHETIC stage proposal validates prospective composition without accepting it',()=>{
 const x=publish(),w=x.overlay.waves[0],r=x.receipts.waves[0],q=r.publication.proposal;
 assert.equal(validateStageCandidate(q,w,r.reviews,base,{asOf:Date.parse('2027-01-01T09:00:00Z')}).candidateOnly,true);
 assert.equal(base.overlay.waves.length,0);
 for(const mutate of [p=>p.stageApproved=false,p=>p.reviewSha256s.pop(),p=>p.composedSha256='wrong',p=>p.approvedAt='2027-01-01T00:00:00Z']){
  const bad=clone(q);mutate(bad);assert.throws(()=>validateStageCandidate(bad,w,r.reviews,base,{asOf:Date.parse('2027-01-01T09:00:00Z')}));
 }
});
test('SYNTHETIC disposable Git stage and later activation: ancestry, exact blobs, CI artifact, pending invisibility',()=>{
 const repo=mkdtempSync(join(tmpdir(),'cee04-git-fixture-'));
 try{
  const run=(args,at='2027-01-01T00:00:00Z')=>execFileSync('git',['-C',repo,...args],{env:{...process.env,GIT_AUTHOR_DATE:at,GIT_COMMITTER_DATE:at},encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
  const write=(path,v)=>{const f=join(repo,path);mkdirSync(dirname(f),{recursive:true});writeFileSync(f,typeof v==='string'?v:JSON.stringify(v,null,2)+'\n')};
  run(['init','-b','main']);run(['config','user.email','fixture@example.invalid']);run(['config','user.name','SYNTHETIC Fixture']);
  // Windows-style checkout must preserve frozen JSON and raw CI log bytes.
  run(['config','core.autocrlf','true']);write('.gitattributes','*.json text eol=lf\ndata/backfill/capability-evidence-expansion/publication-ci/*.txt -text\n');
  const x=publish(),w=x.overlay.waves[0],r=x.receipts.waves[0],p=r.publication,q=p.proposal,s=p.stageProof,a=p.activation;
  write('data/capability-evidence-expansion.json',base.overlay);
  write('data/backfill/capability-evidence-expansion/accepted-receipts.json',base.receipts);
  for(let i=0;i<lanes.length;i++){
   write('data/backfill/capability-evidence-expansion/pilot-candidate/'+lanes[i]+'.json',w.packets[i]);
   const {reviewedHead,reviewedTree,...adjudication}=r.reviews[i];
   write('docs/engineering/phase3-capability-atlas/evidence-expansion/pilot/reviews/'+['dots','hermes','poke'][i]+'-adjudication.json',adjudication);
  }
  run(['add','.']);run(['commit','-m','SYNTHETIC reviewed candidate'],'2027-01-01T01:10:00Z');
  q.reviewedHead=run(['rev-parse','HEAD']);q.reviewedTree=run(['rev-parse','HEAD^{tree}']);
  for(const review of r.reviews){review.reviewedHead=q.reviewedHead;review.reviewedTree=q.reviewedTree}
  q.reviewSha256s=r.reviews.map(fingerprint);
  run(['checkout','-b','stage']);write(stagePath('pilot'),q);run(['add','.']);run(['commit','-m','SYNTHETIC stage proposal'],'2027-01-01T02:30:00Z');
  s.stageHead=run(['rev-parse','HEAD']);run(['checkout','main']);s.stageBase=run(['rev-parse','HEAD']);
  run(['merge','--no-ff','stage','-m','SYNTHETIC stage merge'],'2027-01-01T03:00:00Z');
  s.stagedMerge=run(['rev-parse','HEAD']);s.stagedTree=run(['rev-parse','HEAD^{tree}']);run(['update-ref','refs/remotes/origin/main',s.stagedMerge]);
  s.proposalSha256=fingerprint(q);
  const log=ciHeader(s)+'SYNTHETIC fixture, no real CI claim\r\nWindows-style output\r\n'+ciFooter(s);s.ciLogSha256=createHash('sha256').update(log).digest('hex');a.stageProofSha256=fingerprint(s);
  // Pending proposal exists in real Git, but the consumer's accepted inputs are still empty.
  assert.equal(validateAcceptedExpansion(base).summary.waves,0);
  const opts={repo,reviews:r.reviews};
  assert.throws(()=>verifyPublicationGit(p,opts)); // no CI capture yet
  write(ciPath('pilot'),log);write(ciResultPath('pilot'),s);
  run(['add','.']);run(['commit','-m','SYNTHETIC later CI evidence'],'2027-01-01T05:30:00Z');
  assert.equal(validateAcceptedExpansion(x).summary.waves,1);
  assert.equal(verifyPublicationGit(p,opts).stagedMerge,s.stagedMerge);
  assert.equal(execFileSync('git',['-C',repo,'show','HEAD:'+ciPath('pilot')],{encoding:'utf8'}),log);
  const wrong=clone(p);wrong.stageProof.stagedTree='0'.repeat(40);assert.throws(()=>verifyPublicationGit(wrong,opts),/tree mismatch/);
  const wrongParent=clone(p);wrongParent.stageProof.stageBase=s.stageHead;assert.throws(()=>verifyPublicationGit(wrongParent,opts),/parents mismatch/);
  const wrongReviewed=clone(p);wrongReviewed.proposal.packetSha256s[0]='0'.repeat(64);assert.throws(()=>verifyPublicationGit(wrongReviewed,opts),/packet blob mismatch/);
  run(['update-ref','refs/remotes/origin/main',s.stageBase]);assert.throws(()=>verifyPublicationGit(p,opts),/first-parent/);
  run(['update-ref','refs/remotes/origin/main',s.stagedMerge]);
  const activationHead=run(['rev-parse','HEAD']);run(['checkout','--detach',s.stageBase]);assert.throws(()=>verifyPublicationGit(p,opts),/activation HEAD does not descend/);run(['checkout','--detach',activationHead]);
  write(ciPath('pilot'),'altered');assert.throws(()=>verifyPublicationGit(p,opts),/missing or altered/);
 }finally{rmSync(repo,{recursive:true,force:true})}
});
