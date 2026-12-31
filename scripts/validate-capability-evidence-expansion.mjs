import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {timestamp,urlKey,registeredPage,validateAssessments,loadAssessmentContext} from './validate-capability-assessments.mjs';
import {validatePublicationProof,verifyPublicationGit,validateStageProposal} from './cee-publication-provenance.mjs';
import {composeEvidenceExpansion,expansionKey as key} from '../src/capability-evidence-expansion.mjs';
const root=new URL('../',import.meta.url), read=p=>readFileSync(new URL(p,root)), json=p=>JSON.parse(read(p));
const freezePath='docs/engineering/phase3-capability-atlas/evidence-expansion/cee-v1-freeze.json';
export const MANIFEST_SHA='96ad069caafae4187af105130f002b1f7e9b5a194678b58658045aa837a91daf';
const check=(ok,msg)=>{if(!ok)throw new Error(msg)};
const sha=b=>createHash('sha256').update(b).digest('hex');
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
export const fingerprint=v=>sha(JSON.stringify(canonical(v)));
const same=(a,b)=>fingerprint(a)===fingerprint(b);
const required=(obj,fields,label)=>{check(obj&&typeof obj==='object'&&!Array.isArray(obj),label+' object required');check(Object.keys(obj).length===fields.length&&fields.every(k=>Object.hasOwn(obj,k)),label+' unexpected/missing fields')};
const txt=(v,label)=>check(typeof v==='string'&&v.trim()===v&&v.length>0&&v.length<=8192,label+' invalid text');
const arr=(v,label)=>check(Array.isArray(v),label+' array required');
const unique=(v,label)=>{arr(v,label);check(new Set(v).size===v.length,label+' duplicate')};
const hex=(v,label,n=64)=>check(typeof v==='string'&&new RegExp('^[0-9a-f]{'+n+'}$').test(v),label+' invalid hash');
const date=(v,label)=>{check(typeof v==='string'&&v.includes('T'),label+' actual timestamp required');return timestamp(v,label)};
const nullableDate=(v,label)=>v===null?null:date(v,label);
const lanes=['managed','self-hosted','emerging'];
const waves=['pilot','depth','high-breadth','remaining-breadth'];
const outcomes=['not-attempted','unavailable','partial','checked-no-qualifying-evidence','documented','conflicting'];
const immutable=p=>p.startsWith('data/backfill/phase3/')||p.includes('/contracts/')||['data/capabilities.json','data/capability-assessments.json','data/capability-assessment-coverage.json','data/capability-taxonomy-v2.json','data/controllability-lens.json'].includes(p);
export function loadExpansionContext(){
 const bytes=read(freezePath), manifest=JSON.parse(bytes);
 check(sha(bytes)===MANIFEST_SHA,'CEE frozen manifest hash mismatch');
 for(const [path,hash] of Object.entries(manifest.baselineSha256))if(immutable(path))check(sha(read(path))===hash,'Immutable baseline hash mismatch '+path);
 const context=loadAssessmentContext();
 const registered=context.catalog.agents.flatMap(a=>a.sources.map(s=>({agentId:a.id,sourceId:s.id,url:s.url})));
 const frozenIds=new Set(manifest.sources.map(x=>JSON.stringify([x.agentId,x.sourceId])));
 const frozenRegistered=registered.filter(x=>frozenIds.has(JSON.stringify([x.agentId,x.sourceId])));
 check(same(frozenRegistered.sort((a,b)=>keySource(a).localeCompare(keySource(b))),manifest.sources.map(({agentId,sourceId,url})=>({agentId,sourceId,url})).sort((a,b)=>keySource(a).localeCompare(keySource(b)))),'Current canonical source inventory differs from frozen scope; scoped review required');
 // The only seven non-collection URL exceptions derive from the pinned release snapshot.
 // An unrelated later release append cannot expand or invalidate this frozen list.
 if(sha(read('data/releases.json'))===manifest.baselineSha256['data/releases.json']){
   const derived=context.releases.entries.filter(r=>frozenIds.has(JSON.stringify([r.agentId,r.sourceId]))).filter(r=>!registeredPage(r,context.catalog.agents.find(a=>a.id===r.agentId).sources.find(s=>s.id===r.sourceId))).map(r=>JSON.stringify([r.agentId,r.sourceId,urlKey(r.url)])).sort();
   check(same(derived,[...frozenReleaseUrls].sort()),'Frozen release URL exceptions differ from pinned baseline');
 }
 return {manifest,manifestSha256:MANIFEST_SHA,context,assessments:json('data/capability-assessments.json'),coverage:json('data/capability-assessment-coverage.json'),overlay:json('data/capability-evidence-expansion.json'),receipts:json('data/backfill/capability-evidence-expansion/accepted-receipts.json')};
}
// Derived only from the local hash-pinned release snapshot, not fetched or enlarged.
const frozenReleaseUrls=new Set([
 ['siri','siri-newsroom','https://www.apple.com/newsroom/2026/12/apple-expands-siri-ai-to-be-even-more-helpful-with-27-3-software-updates'],
 ['perplexity','perplexity-changelog','https://www.perplexity.ai/changelog/teammates-fully-local-computer-on-mac-and-voice-mode'],
 ['siri','siri-newsroom','https://www.apple.com/newsroom/2026/10/siri-ai-is-available-in-more-languages-starting-today'],
 ['siri','siri-newsroom','https://www.apple.com/newsroom/2026/06/apple-introduces-siri-ai-a-profoundly-more-capable-and-personal-assistant'],
 ['perplexity','perplexity-changelog','https://www.perplexity.ai/changelog/personal-computer-for-all-users-on-mac'],
 ['perplexity','perplexity-changelog','https://www.perplexity.ai/changelog/personal-computer-on-mac-launch-and-computer-updates---april-17-2026'],
 ['perplexity','perplexity-changelog','https://www.perplexity.ai/changelog/what-we-shipped---march-13-2026']
].map(x=>JSON.stringify(x)));
const keySource=x=>JSON.stringify([x.agentId,x.sourceId,x.url]);
export const sourceScopeFingerprint=m=>fingerprint(m.sources.map(({agentId,sourceId,url})=>({agentId,sourceId,url})));
export const emptyOverlay=m=>({schemaVersion:1,manifestSha256:MANIFEST_SHA,sourceScopeSha256:sourceScopeFingerprint(m),waves:[]});
function sourceFor(inputs,a,s,url){
 const f=inputs.manifest.sources.find(x=>x.agentId===a&&x.sourceId===s);
 check(f,'Source not in frozen authorized identity set');
 const agent=inputs.context.catalog.agents.find(x=>x.id===a), registered=agent?.sources.find(x=>x.id===s);
 check(registered?.url===f.url,'Frozen source identity drift');
 check(registeredPage({url},registered)||frozenReleaseUrls.has(JSON.stringify([a,s,urlKey(url)])),'URL outside approved source scope');
 return registered;
}
function samePath(a,b){
 const scope=r=>({...r.scope,prerequisites:[...r.scope.prerequisites].sort(),permissions:[...r.scope.permissions].sort()});
 return key(a)===key(b)&&a.pathKey===b.pathKey&&same(scope(a),scope(b));
}
function hasComparableConflict(records,asOf){
 const horizon=date(asOf,'conflict horizon');
 const matching=records.filter(r=>r.assertion!=='unknown'&&r.lifecycle!=='planned'&&timestamp(r.checkedAt,r.id)<=horizon&&(r.observedEventDate===null||timestamp(r.observedEventDate,r.id)<=horizon));
 const superseded=new Set(matching.flatMap(r=>(r.supersedes??[]).filter(id=>matching.some(old=>old.id===id&&samePath(old,r)))));
 const current=matching.filter(r=>!superseded.has(r.id));
 for(const a of current)for(const b of current){
  if(a===b||!samePath(a,b)||a.lifecycle==='removed-withdrawn'&&a.assertion==='positive'||b.lifecycle==='removed-withdrawn'&&b.assertion==='positive')continue;
  if(a.mode!==b.mode||a.assertion!==b.assertion||a.lifecycle!==b.lifecycle)return true;
 }
 return false;
}
function evidencePart(part,r,d,inputs){
 required(part,['sourceId','url','locator','paraphrase','sourcePublishedAt','observedEventDate','checkedAt'],'paired evidence');
 for(const k of ['sourceId','url','locator','paraphrase'])txt(part[k],k);
 const source=sourceFor(inputs,r.agentId,part.sourceId,part.url);
 if(['muse-news','spark-news','siri-newsroom','instinct-blog'].includes(part.sourceId))check(urlKey(part.url)!==urlKey(source.url)&&r.evidenceRefs.some(ref=>ref.sourceId===part.sourceId&&ref.url===part.url&&ref.releaseId&&ref.kind==='official-release'),'Provider index alone cannot qualify material evidence');
 const checked=date(part.checkedAt,'evidence check');check(checked<=date(r.checkedAt,'record check'),'Evidence after record');
 for(const k of ['sourcePublishedAt','observedEventDate'])if(part[k]!==null)check(timestamp(part[k],k)<=checked||k==='observedEventDate'&&r.lifecycle==='planned','Evidence date after check');
 check(r.evidenceRefs.some(x=>x.sourceId===part.sourceId&&x.url===part.url&&x.locator===part.locator),'Receipt evidence is not linked to exact record locator');
 check(d.sourceChecks.some(x=>x.sourceId===part.sourceId&&x.url===part.url&&x.checkedAt===part.checkedAt&&x.status==='checked'),'Evidence lacks actual successful check');
}
function validatePacket(packet,inputs,parent,projected){
 required(packet,['schemaVersion','manifestId','manifestSha256','immutableBaseCommit','immutableBaseTree','baselineSha256','acceptedParentOverlaySha256','sourceScopeRevision','sourceScopeSha256','waveId','laneId','author','createdAt','assignedKeys','dispositions','records','evidenceReceipts','operations'],'candidate packet');
 const m=inputs.manifest;
 check(packet.schemaVersion===1&&packet.manifestId===m.manifestId&&packet.manifestSha256===MANIFEST_SHA&&packet.immutableBaseCommit===m.baselineCommit&&packet.immutableBaseTree===m.baselineTree&&same(packet.baselineSha256,m.baselineSha256),'Candidate baseline identity/hash mismatch');
 check(packet.acceptedParentOverlaySha256===fingerprint(parent)&&packet.sourceScopeRevision===1&&packet.sourceScopeSha256===sourceScopeFingerprint(m),'Candidate parent/source fingerprint mismatch');
 check(packet.waveId===waves[parent.waves.length]&&lanes.includes(packet.laneId),'Wrong next wave/lane');
 txt(packet.author,'author');const created=date(packet.createdAt,'candidate date');
 const assigned=m.waves[packet.waveId].keys.filter(k=>k.categoryId===packet.laneId).map(key);
 arr(packet.assignedKeys,'assigned keys');packet.assignedKeys.forEach(x=>required(x,['agentId','targetKind','targetId'],'assigned key'));
 check(same(packet.assignedKeys.map(key),assigned),'Assigned keys not exact frozen lane order');
 arr(packet.dispositions,'dispositions');check(same(packet.dispositions.map(key),assigned),'Disposition keys not exact assigned lane order');
 arr(packet.records,'records');arr(packet.evidenceReceipts,'evidence receipts');arr(packet.operations,'operations');
 const priorRecords=new Map(projected.assessments.records.map(r=>[r.id,r])), priorCells=new Map(projected.coverage.cells.filter(c=>!c.controlProbeId&&c.targetKind==='v2-leaf').map(c=>[key(c),c]));
 check(same(packet.records.map(r=>r.id),packet.records.map(r=>r.id).sort()),'Records not deterministic by ID');
 check(same(packet.evidenceReceipts.map(r=>r.recordId),packet.records.map(r=>r.id)),'Evidence receipt order mismatch');
 const byRecord=new Map(packet.records.map(r=>[r.id,r]));check(byRecord.size===packet.records.length,'Duplicate candidate record ID');
 for(const r of packet.records){check(r.targetKind==='v2-leaf'&&!Object.hasOwn(r,'controlProbeId')&&!Object.hasOwn(r,'controlAction')&&assigned.includes(key(r))&&!priorRecords.has(r.id),'Record outside assignment or duplicate/control');check(['documented-direct','documented-conditional'].includes(r.evidenceState)&&['positive','negative'].includes(r.assertion),'Material documentary records only');check(date(r.checkedAt,'record check')<=created,'Record after packet');}
 for(const d of packet.dispositions){
  required(d,['agentId','targetKind','targetId','attemptedAt','accessed','outcome','sourceChecks','searchScope','limitations','nextAction','lastSuccessAt','assessmentIds','reviewRef'],'disposition');
  check(outcomes.includes(d.outcome)&&typeof d.accessed==='boolean','Invalid disposition');
  arr(d.sourceChecks,'source checks');arr(d.limitations,'limitations');d.limitations.forEach(x=>txt(x,'limitation'));unique(d.assessmentIds,'assessment IDs');
  check(same(d.assessmentIds,[...packet.records.filter(r=>key(r)===key(d)).map(r=>r.id)].sort()),'Disposition material linkage mismatch');
  const previous=priorCells.get(key(d)), priorSuccess=previous?.lastSuccessAt??null;
  const attempted=nullableDate(d.attemptedAt,'attempt');
  if(d.outcome==='not-attempted'){
   check(attempted===null&&!d.accessed&&!d.sourceChecks.length&&!d.assessmentIds.length&&d.reviewRef===null&&d.searchScope===null&&d.lastSuccessAt===priorSuccess,'Not attempted cannot claim checks/review/material');
  }else{
   check(attempted!==null&&attempted<=created&&(!previous?.checkedAt||attempted>=timestamp(previous.checkedAt,'previous check')),'Stale/future attempt');
   txt(d.searchScope,'search scope');txt(d.reviewRef,'review reference');check(d.sourceChecks.length>0,'Missing attempted source checks');
   const seen=new Set();for(const c of d.sourceChecks){
    required(c,['sourceId','url','status','checkedAt','note','locator','failureReason'],'source check');
    sourceFor(inputs,d.agentId,c.sourceId,c.url);check(['checked','partial','unavailable'].includes(c.status),'Bad source status');const t=date(c.checkedAt,'source check');check(t<=attempted&&(!previous?.checkedAt||t>=timestamp(previous.checkedAt,'previous check')),'Stale source check or check after disposition');
    txt(c.note,'source note');if(c.locator!==null)txt(c.locator,'locator');if(c.status!=='checked')txt(c.failureReason,'failure reason');else check(c.failureReason===null,'Successful check has failure reason');
    const k=JSON.stringify([c.sourceId,urlKey(c.url),c.checkedAt]);check(!seen.has(k),'Duplicate source check');seen.add(k);
   }
   check(Math.max(...d.sourceChecks.map(c=>date(c.checkedAt,'source check')))===attempted,'Attempt must equal latest actual source check');
   check(d.accessed===d.sourceChecks.some(c=>c.status!=='unavailable'),'Access count differs from actual checks');
   check(d.outcome==='unavailable'?!d.accessed:d.accessed,'Unavailable/access status contradictory');
   if(d.outcome==='documented'||d.outcome==='checked-no-qualifying-evidence'){
    check(d.sourceChecks.every(c=>c.status==='checked')&&d.lastSuccessAt===d.attemptedAt,'Complete check disposition requires successful checks and current last success');
   }else check(d.lastSuccessAt===priorSuccess,'Partial/failure/conflict must retain previous last success');
   if(['unavailable','checked-no-qualifying-evidence','partial'].includes(d.outcome))check(!d.assessmentIds.some(id=>byRecord.get(id)?.assertion==='negative'),'Unsupported from incomplete evidence');
   if(['unavailable','checked-no-qualifying-evidence'].includes(d.outcome))check(d.assessmentIds.length===0,'No qualifying/unavailable cannot add material');
   if(d.outcome==='documented'&&!d.assessmentIds.length){
    const previousMaterial=(previous?.assessmentIds??[]).map(id=>priorRecords.get(id)).filter(r=>r&&r.assertion!=='unknown'&&['documented-direct','documented-conditional'].includes(r.evidenceState));
    check(previousMaterial.length>0&&previousMaterial.some(r=>r.evidenceRefs.every(ref=>d.sourceChecks.some(c=>c.status==='checked'&&c.sourceId===ref.sourceId&&c.url===ref.url&&c.locator===ref.locator))),'Documented no-change requires exact prior material source and locator recheck');
   }
   const comparable=hasComparableConflict([...projected.assessments.records,...packet.records].filter(r=>!r.controlProbeId&&key(r)===key(d)),d.attemptedAt);
   if(d.outcome==='documented')check(!comparable,'Comparable contradictory evidence must be conflicting');
   if(d.outcome==='conflicting')check(comparable&&d.sourceChecks.every(c=>c.status==='checked'),'Conflict requires comparable contradictory documentary evidence and successful source checks');
  }
  if(d.outcome!=='documented')check(d.limitations.length>0&&d.nextAction!==null,'Unresolved disposition requires limitation and next action');
  if(d.nextAction!==null)txt(d.nextAction,'next action');
 }
 check(packet.evidenceReceipts.length===packet.records.length&&new Set(packet.evidenceReceipts.map(x=>x.recordId)).size===packet.records.length,'Evidence receipt coverage mismatch');
 for(const e of packet.evidenceReceipts){
  required(e,['recordId','capabilityEvidence','mechanismEvidence','dependency','required','rationale'],'evidence receipt');
  const r=byRecord.get(e.recordId);check(r,'Missing record');const d=packet.dispositions.find(x=>key(x)===key(r));check(r.reviewRef===d.reviewRef,'Record review reference mismatch');check(d.attemptedAt&&date(r.checkedAt,'record check')<=date(d.attemptedAt,'attempt'),'Record check after disposition');
  evidencePart(e.capabilityEvidence,r,d,inputs);evidencePart(e.mechanismEvidence,r,d,inputs);
  txt(e.rationale,'mode rationale');check(typeof e.required==='boolean','Required flag missing');
  const dep={native:['built-in','ordinary-access','optional-setting'],configurable:['built-in-configuration'],'integration-dependent':['external-integration'],'custom-build-required':['bespoke-build'],unsupported:['explicit-negative']}[r.mode];
  check(dep?.includes(e.dependency),'Mode/dependency mismatch');
  check(r.mode==='native'?!e.required||e.dependency==='built-in'||e.dependency==='ordinary-access':e.required,'Required/optional mode mismatch');
  if(e.dependency==='optional-setting')check(!e.required,'Optional setting cannot be required');
  for(const field of ['sourcePublishedAt','observedEventDate'])check(r[field]===null||[e.capabilityEvidence,e.mechanismEvidence].some(part=>part[field]===r[field]),'Record date lacks paired source provenance');
  for(const ref of r.evidenceRefs){
   sourceFor(inputs,r.agentId,ref.sourceId,ref.url);
   check(ref.locator&&!ref.changeId&&!ref.observationId&&ref.kind!=='reproducible-test','Non-primary evidence reference');
   check(d.sourceChecks.some(c=>c.status==='checked'&&c.sourceId===ref.sourceId&&c.url===ref.url&&(!c.locator||c.locator===ref.locator)&&date(c.checkedAt,'reference check')<=date(r.checkedAt,'record check')),'Displayed evidence lacks a successful exact source check');
  }
 }
 const operations=packet.operations;check(operations.length===packet.records.length+packet.dispositions.length,'Operation coverage mismatch');
 unique(operations.map(o=>o.kind==='disposition'?key(o):o.recordId),'operation identity');
 check(same(operations.map(o=>o.kind==='disposition'?key(o):o.recordId),[...assigned,...packet.records.map(r=>r.id)]),'Operation deterministic order mismatch');
 for(const o of operations){
  if(o.kind==='disposition'){required(o,['kind','agentId','targetKind','targetId'],'disposition operation');check(assigned.includes(key(o)),'Unknown disposition operation');continue;}
  required(o,['kind','recordId','previousIds'],'record operation');const r=byRecord.get(o.recordId);check(r,'Missing operation record');unique(o.previousIds,'previous record IDs');
  check(same(o.previousIds,r.supersedes??[]),'Operation/supersession mismatch');
  if(o.kind==='add')check(!o.previousIds.length,'Add cannot supersede');
  else {check(['correction','withdrawal'].includes(o.kind)&&o.previousIds.length>0,'Invalid change operation');check(o.kind!=='withdrawal'||r.lifecycle==='removed-withdrawn','Withdrawal requires withdrawal lifecycle');for(const id of o.previousIds)check(priorRecords.has(id)&&samePath(priorRecords.get(id),r),'Cross-scope or missing supersession');}
 }
 // Reuse frozen assessment shape/provenance and duplicate/lineage constraints.
 validateAssessments({...projected.assessments,records:[...projected.assessments.records,...packet.records]},inputs.context);
 return packet;
}
function reviewFor(packet,receipt){
 required(receipt,['waveId','laneId','manifestSha256','packetSha256','reviewedHead','reviewedTree','reviewer','reviewedAt','outcome','reviewRef','dispositions','materialPaths','unresolvedKeys'],'review receipt');
 check(receipt.waveId===packet.waveId&&receipt.laneId===packet.laneId&&receipt.manifestSha256===MANIFEST_SHA&&receipt.packetSha256===fingerprint(packet),'Review binding mismatch');
 for(const k of ['reviewer','reviewRef'])txt(receipt[k],k);check(receipt.reviewer!==packet.author&&receipt.outcome==='pass','Independent review required');hex(receipt.reviewedHead,'head',40);hex(receipt.reviewedTree,'tree',40);
 check(date(receipt.reviewedAt,'review date')>=date(packet.createdAt,'packet date'),'Review predates packet');
 check(same(receipt.dispositions,packet.dispositions.filter(d=>d.outcome!=='not-attempted').map(d=>({agentId:d.agentId,targetKind:d.targetKind,targetId:d.targetId,outcome:d.outcome,reviewRef:d.reviewRef})))&&packet.dispositions.every(d=>d.outcome==='not-attempted'||d.reviewRef===receipt.reviewRef),'Disposition review not exact');
 check(same(receipt.materialPaths,packet.records.map(r=>({recordId:r.id,capabilityEntailment:true,mechanismEntailment:true})))&&same(receipt.unresolvedKeys,packet.dispositions.filter(d=>d.outcome!=='documented').map(key)),'Material adjudication or unresolved receipt mismatch');
}
export function validateAcceptedExpansion(inputs=loadExpansionContext(),{asOf=Date.now()}={}){
 const o=inputs.overlay,m=inputs.manifest,t=inputs.receipts;
 required(o,['schemaVersion','manifestSha256','sourceScopeSha256','waves'],'accepted overlay');
 check(o.schemaVersion===1&&o.manifestSha256===MANIFEST_SHA&&o.sourceScopeSha256===sourceScopeFingerprint(m),'Accepted overlay identity mismatch');
 required(t,['schemaVersion','waves'],'trusted receipt registry');check((t.schemaVersion===1&&t.waves.length===0)||(t.schemaVersion===2&&t.waves.length>0),'Receipt registry version; legacy nonempty receipts rejected');
 arr(o.waves,'waves');arr(t.waves,'trusted waves');check(o.waves.length===t.waves.length&&o.waves.length<=waves.length,'Accepted wave missing trusted receipt');
 let parent=emptyOverlay(m);let projected={assessments:inputs.assessments,coverage:inputs.coverage};
 for(let w=0;w<o.waves.length;w++){
  const wave=o.waves[w], trusted=t.waves[w];required(wave,['waveId','packets'],'wave');required(trusted,['waveId','reviews','publication'],'trusted wave');
  check(wave.waveId===waves[w]&&trusted.waveId===wave.waveId,'Wave order mismatch');arr(wave.packets,'wave packets');arr(trusted.reviews,'wave reviews');check(same(wave.packets.map(p=>p.laneId),lanes)&&trusted.reviews.length===lanes.length,'Incomplete/duplicate/out-of-order lanes');
  for(let i=0;i<lanes.length;i++){validatePacket(wave.packets[i],inputs,parent,projected);reviewFor(wave.packets[i],trusted.reviews[i]);}
  const next={...parent,waves:[...parent.waves,wave]}, composed=composeEvidenceExpansion(inputs.assessments,inputs.coverage,next);
  validateAssessments(composed.assessments,inputs.context);
  const priorRegistry={schemaVersion:w===0?1:2,waves:t.waves.slice(0,w)};
  validatePublicationProof(trusted.publication,{wave,reviews:trusted.reviews,parent,priorRegistry,composed,manifestSha256:MANIFEST_SHA,asOf});
  parent=next;projected=composed;
 }
 const ds=o.waves.flatMap(w=>w.packets.flatMap(p=>p.dispositions));
 const summary={waves:o.waves.length,planned:m.scope.workKeys,attempted:ds.filter(d=>d.outcome!=='not-attempted').length,accessed:ds.filter(d=>d.accessed).length,reviewed:ds.filter(d=>d.outcome!=='not-attempted').length,material:ds.filter(d=>d.assessmentIds.length).length,blocked:ds.filter(d=>d.outcome==='unavailable').length,acceptedDispositions:ds.length,plannedNotAttempted:m.scope.workKeys-ds.filter(d=>d.outcome!=='not-attempted').length,outcomes:Object.fromEntries(outcomes.map(s=>[s,ds.filter(d=>d.outcome===s).length]))};
 return {...projected,summary};
}
export function verifyAcceptedExpansion(inputs=loadExpansionContext()){
 const result=validateAcceptedExpansion(inputs),gitProofs=inputs.receipts.waves.map(w=>verifyPublicationGit(w.publication,{reviews:w.reviews}));
 return {...result,gitProofs};
}
export function validateStageCandidate(proposal,wave,reviews,inputs=loadExpansionContext(),{asOf=Date.now()}={}){
 const {assessments,coverage}=verifyAcceptedExpansion(inputs);
 check(wave.waveId===waves[inputs.overlay.waves.length]&&wave.waveId===proposal.waveId,'Wrong stage wave order');
 check(same(wave.packets.map(p=>p.laneId),lanes)&&reviews.length===lanes.length,'Incomplete stage lanes');
 for(let i=0;i<lanes.length;i++){validatePacket(wave.packets[i],inputs,inputs.overlay,{assessments,coverage});reviewFor(wave.packets[i],reviews[i]);}
 const next={...inputs.overlay,waves:[...inputs.overlay.waves,wave]},composed=composeEvidenceExpansion(inputs.assessments,inputs.coverage,next);
 validateAssessments(composed.assessments,inputs.context);
 validateStageProposal(proposal,{wave,reviews,parent:inputs.overlay,priorRegistry:inputs.receipts,composed,manifestSha256:MANIFEST_SHA,asOf});
 return {candidateOnly:true,proposalSha256:fingerprint(proposal),composedSha256:fingerprint(composed)};
}
export function validateExpansionCandidate(packet,inputs=loadExpansionContext()){
 const {assessments,coverage}=verifyAcceptedExpansion(inputs);
 validatePacket(packet,inputs,inputs.overlay,{assessments,coverage});return {candidateOnly:true,waveId:packet.waveId,laneId:packet.laneId,keys:packet.dispositions.length,sha256:fingerprint(packet)};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{const result=verifyAcceptedExpansion();console.log('CEE accepted overlay validation passed',result.summary,'Git proofs',result.gitProofs)}catch(e){console.error(e.message);process.exitCode=1}
}
