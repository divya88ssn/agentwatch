import {createHash} from 'node:crypto';
import {draftFromEvidence,validateDraft} from './source-drafts.mjs';
import {extractDraft,compactCandidate,evaluateGold} from './source-extraction.mjs';

// Candidate-only analyst protocol. Canonical JSON hashes detect stale/tampered
// packets, proposals and independently recorded review judgments; they do not
// authenticate an author or replace independent semantic/source verification.
const isObj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const canonical=v=>{
 if(Array.isArray(v))return '['+v.map(canonical).join(',')+']';
 if(isObj(v))return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';
 if(v===undefined||typeof v==='number'&&!Number.isFinite(v))throw Error('Non-JSON value in fingerprint');
 return JSON.stringify(v);
};
export const digest=v=>createHash('sha256').update(typeof v==='string'?v:canonical(v)).digest('hex');
const key=r=>JSON.stringify([r.sourceId,r.identity]);
const exactDate=d=>d===null||typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&!isNaN(new Date(d))&&new Date(d).toISOString().startsWith(d);
const id=v=>typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9._:-]{0,149}$/.test(v);
const sha=v=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v);
const kinds=new Set(['release-fact','documentation','correction','ordinary-fix','removal','abstain','mixed']);
const factKinds=new Set([...kinds].filter(k=>k!=='mixed'&&k!=='abstain'));
const statuses=new Set(['released','prerelease','beta','preview','announced','unknown']);
const scopeText=(v,limit=500)=>typeof v==='string'&&v.trim()===v&&v.length>0&&v.length<=limit;
function keys(value,required,optional=[]){
 if(!isObj(value)||required.some(k=>!Object.hasOwn(value,k))||Object.keys(value).some(k=>!required.includes(k)&&!optional.includes(k)))throw Error('Unexpected or missing field: '+required.join(', '));
}
function unique(xs,fn,label){
 if(!Array.isArray(xs))throw Error('Invalid '+label);
 const map=new Map();for(const x of xs){const k=fn(x);if(map.has(k))throw Error('Duplicate '+label);map.set(k,x)}return map;
}
function sources(catalog){
 return new Map(catalog.agents.flatMap(a=>a.sources.map(s=>[s.id,{...s,agentId:a.id}])));
}
function table(taxonomy){return new Set(taxonomy.capabilities.map(c=>c.id))}
function recordScope(r){
 const scope=r.scope??'Provided exact source body only; full release/page coverage not assumed.';
 if(!scopeText(scope,1000))throw Error('Missing or invalid source scope');
 const fullBodyFingerprint=r.fullBodyFingerprint??null,bodyStart=r.bodyStart??null,bodyEnd=r.bodyEnd??null;
 const offsetUnit=r.offsetUnit??(bodyStart===null?'not-specified':'utf16-code-unit');
 if(fullBodyFingerprint!==null&&!sha(fullBodyFingerprint)||!['not-specified','unicode-codepoint','utf16-code-unit'].includes(offsetUnit))throw Error('Invalid parent source fingerprint/offset unit');
 if(bodyStart!==null||bodyEnd!==null){
  const len=offsetUnit==='unicode-codepoint'?[...r.body].length:r.body.length;
  if(!sha(fullBodyFingerprint)||offsetUnit==='not-specified'||!Number.isSafeInteger(bodyStart)||!Number.isSafeInteger(bodyEnd)||bodyStart<0||bodyEnd-bodyStart!==len)throw Error('Source slice offset mismatch');
 }
 return {scope,fullBodyFingerprint,bodyStart,bodyEnd,offsetUnit};
}
function metadata(r,source){
 return {sourceId:r.sourceId,identity:r.identity,url:r.url,agentId:source.agentId,sourceType:source.method==='github'?'structured-github-release':'official-web-record',date:r.date,status:r.status,bodyFingerprint:digest(r.body),...recordScope(r)};
}
function packetMeta(packet){
 return {schemaVersion:1,sessionId:packet.sessionId,engineeringBaseline:packet.engineeringBaseline,catalogFingerprint:packet.catalogFingerprint,taxonomyFingerprint:packet.taxonomyFingerprint,manifest:packet.manifest};
}
function validRecord(r,catalog,taxonomy,map){
 if(!isObj(r)||!id(r.sourceId)||!scopeText(r.identity,240)||!scopeText(r.url,1500)||!exactDate(r.date)||!statuses.has(r.status)||
  typeof r.body!=='string'||!r.body.trim()||Buffer.byteLength(r.body,'utf8')>100_000||r.truncated||r.retrievalStatus==='failed'||r.retrievalStatus==='truncated')throw Error('Invalid exact source record');
 const source=map.get(r.sourceId);
 if(!source||(r.agentId!==undefined&&r.agentId!==source.agentId))throw Error('Source agent mismatch');
 // Existing authoritative catalog/source URL path guard. Date and status are
 // observed input metadata, never invented by the session.
 validateDraft(draftFromEvidence(r),r,catalog,taxonomy);
 if(r.contentFingerprint!==undefined&&r.contentFingerprint!==digest(r.body)||r.bodyFingerprint!==undefined&&r.bodyFingerprint!==digest(r.body))throw Error('Stale body fingerprint');
 return metadata(r,source);
}
export function makePacket({sessionId,engineeringBaseline,records},catalog,taxonomy){
 if(!id(sessionId)||typeof engineeringBaseline!=='string'||!(/^[0-9a-f]{40}$/).test(engineeringBaseline)||!Array.isArray(records)||records.length<1||records.length>100)throw Error('Invalid packet scope');
 unique(records,key,'source record');
 const map=sources(catalog),manifest=records.map(r=>validRecord(r,catalog,taxonomy,map));
 const packet={schemaVersion:1,sessionId,engineeringBaseline,catalogFingerprint:digest(catalog),taxonomyFingerprint:digest(taxonomy),manifest,
  // Private packet only, no titles, instructions, gold or expected answers in the
  // producer input. Keep actual official body text in ignored evidence.
  records:records.map(r=>({sourceId:r.sourceId,identity:r.identity,url:r.url,date:r.date,status:r.status,body:r.body,...recordScope(r)}))};
 return {...packet,packetFingerprint:digest(packetMeta(packet))};
}
export function verifyPacket(packet,catalog,taxonomy){
 keys(packet,['schemaVersion','sessionId','engineeringBaseline','catalogFingerprint','taxonomyFingerprint','manifest','records','packetFingerprint']);
 const fresh=makePacket(packet,catalog,taxonomy);
 if(packet.schemaVersion!==1||digest(packetMeta(packet))!==packet.packetFingerprint||digest(fresh)!==digest(packet))throw Error('Packet fingerprint/manifest mismatch');
 return new Map(packet.records.map(r=>[key(r),r]));
}
function spanOf(span,body){
 keys(span,['start','end','sha256']);
 if(!Number.isSafeInteger(span.start)||!Number.isSafeInteger(span.end)||span.start<0||span.end>body.length||span.end-span.start<16||!sha(span.sha256)||digest(body.slice(span.start,span.end))!==span.sha256)throw Error('Invalid evidence span/hash');
 return {...span};
}
function paraphrase(v,body,label){
 if(!scopeText(v)||v.length<12||v.length>=40&&body.replace(/\s+/g,' ').toLowerCase().includes(v.replace(/\s+/g,' ').toLowerCase()))throw Error('Missing/bulk-copied '+label);
}
function proposalRow(row,record,caps,version){
 keys(row,['sourceId','identity','bodyFingerprint','date','originalStatus','status','statusEvidence','kind','abstentionReason','facts']);
 if(row.bodyFingerprint!==digest(record.body)||row.date!==record.date||row.originalStatus!==record.status||!statuses.has(row.status)||!kinds.has(row.kind))throw Error('Draft metadata/body mismatch');
 if(row.status!==row.originalStatus){
  if(row.originalStatus!=='unknown'&&row.kind!=='correction')throw Error('Unsupported status override');
  if(row.status==='unknown'||row.statusEvidence===null)throw Error('Status change needs exact supporting evidence');
  keys(row.statusEvidence,['span','rationale']);
  spanOf(row.statusEvidence.span,record.body);paraphrase(row.statusEvidence.rationale,record.body,'status rationale');
 }else if(row.statusEvidence!==null)throw Error('Unexpected status change evidence');
 const facts=unique(row.facts,f=>f.id,'atomic fact');
 if(facts.size>30)throw Error('Unbounded facts');
 if(row.kind==='abstain'){
  if(facts.size||!scopeText(row.abstentionReason)||row.status!==row.originalStatus)throw Error('Abstention cannot assert facts or change status');
 }else if(!facts.size||row.abstentionReason!==null)throw Error('Factual draft needs facts, not an abstention reason');
 const factTypes=new Set(),phrases=new Set();
 for(const fact of facts.values()){
  keys(fact,['id','kind','paraphrase','scope','spans','mappingHypotheses',...(version===2?['temporalScope','qualifierAssessment','qualifiers','withdrawal']:[])]);
  if(!id(fact.id)||!factKinds.has(fact.kind))throw Error('Invalid atomic fact kind/ID');
  if(fact.kind!=='documentation'&&row.date===null)throw Error('No original date for dated claim');
  paraphrase(fact.paraphrase,record.body,'paraphrase');paraphrase(fact.scope,record.body,'scope');
  const p=fact.paraphrase.toLowerCase();if(phrases.has(p))throw Error('Duplicate factual statement');phrases.add(p);
  if(!Array.isArray(fact.spans)||!fact.spans.length||fact.spans.length>5)throw Error('Missing/unbounded evidence spans');
  unique(fact.spans,s=>s.start+':'+s.end,'span');
  fact.spans.forEach(s=>spanOf(s,record.body));
  if(version===2){
   if(!['new-change','existing-state','historical-reference','uncertain'].includes(fact.temporalScope)||!['enumerated','no-explicit-qualifier'].includes(fact.qualifierAssessment)||!Array.isArray(fact.qualifiers)||fact.qualifiers.length>20||(fact.qualifierAssessment==='enumerated')!==(fact.qualifiers.length>0))throw Error('Explicit temporal and source qualifier assessment required');
   const types=new Set(['condition','source-channel','availability','scope','time','metric','historical-context']);
   const qualifiers=unique(fact.qualifiers,q=>q.kind+'|'+q.paraphrase,'qualifier');
   for(const q of qualifiers.values()){
    keys(q,['kind','paraphrase','span']);if(!types.has(q.kind))throw Error('Invalid qualifier type');
    paraphrase(q.paraphrase,record.body,'qualifier');spanOf(q.span,record.body);
   }
   if(fact.kind==='removal'){
    if(fact.temporalScope!=='new-change'||!isObj(fact.withdrawal))throw Error('Current actual functional withdrawal evidence required for removal');
    keys(fact.withdrawal,['priorState','nowState','whatWithdrawn','claim','span']);
    if(fact.withdrawal.claim!=='actual-function-withdrawal')throw Error('Visibility/historical retirement is not current functional withdrawal');
    for(const field of ['priorState','nowState','whatWithdrawn'])paraphrase(fact.withdrawal[field],record.body,'withdrawal '+field);
    spanOf(fact.withdrawal.span,record.body);
   }else if(fact.withdrawal!==null)throw Error('Unexpected withdrawal claim');
  }
  const mappings=unique(fact.mappingHypotheses,m=>m.capabilityId,'mapping hypotheses');
  if(mappings.size&&(!['release-fact','documentation'].includes(fact.kind)||!['released','unknown'].includes(row.status)))throw Error('Positive hypothesis from fix/removal/correction or nonreleased status');
  for(const m of mappings.values()){
   keys(m,['capabilityId','rationale','evidence','availability','review']);
   if(!caps.has(m.capabilityId)||!['direct','inferred'].includes(m.evidence)||m.availability!=='conditional-hypothesis'||m.review!=='pending')throw Error('Unsupported mapping hypothesis');
   paraphrase(m.rationale,record.body,'mapping rationale');
  }
  factTypes.add(fact.kind);
 }
 if(row.kind!=='abstain'&&(factTypes.size>1?'mixed':[...factTypes][0])!==row.kind)throw Error('Record kind must match atomic facts');
 return row;
}
function submissionMeta(s){return {schemaVersion:s.schemaVersion,sessionId:s.sessionId,producer:s.producer,packetFingerprint:s.packetFingerprint,rows:s.rows,publication:s.publication,review:s.review}}
export function lockSubmission(packet,proposal,catalog,taxonomy){
 const records=verifyPacket(packet,catalog,taxonomy);
 keys(proposal,['schemaVersion','sessionId','producer','packetFingerprint','rows']);
 if(![1,2].includes(proposal.schemaVersion)||proposal.sessionId!==packet.sessionId||!id(proposal.producer)||proposal.packetFingerprint!==packet.packetFingerprint)throw Error('Submission header mismatch');
 const rows=unique(proposal.rows,key,'draft row');
 if(rows.size!==records.size||[...records.keys()].some(k=>!rows.has(k)))throw Error('Each exact packet record needs one draft or explicit abstention');
 const caps=table(taxonomy);
 for(const [k,row] of rows)proposalRow(row,records.get(k),caps,proposal.schemaVersion);
 const locked={...proposal,rows:[...records.keys()].map(k=>rows.get(k)),publication:'blocked',review:'pending-independent-review'};
 return {...locked,submissionFingerprint:digest(submissionMeta(locked))};
}
function verifySubmission(packet,submission,catalog,taxonomy){
 keys(submission,['schemaVersion','sessionId','producer','packetFingerprint','rows','publication','review','submissionFingerprint']);
 const proposal={schemaVersion:submission.schemaVersion,sessionId:submission.sessionId,producer:submission.producer,packetFingerprint:submission.packetFingerprint,rows:submission.rows};
 const fresh=lockSubmission(packet,proposal,catalog,taxonomy);
 if(digest(fresh)!==digest(submission))throw Error('Locked submission mismatch');
}
export function freezeGold(packet,gold,catalog,taxonomy){
 verifyPacket(packet,catalog,taxonomy);
 keys(gold,['schemaVersion','sessionId','reviewer','packetFingerprint','rows']);
 if(gold.schemaVersion!==1||gold.sessionId!==packet.sessionId||!id(gold.reviewer)||gold.packetFingerprint!==packet.packetFingerprint)throw Error('Gold header mismatch');
 const rows=unique(gold.rows,key,'gold row'),manifest=new Map(packet.manifest.map(m=>[key(m),m])),caps=table(taxonomy);
 if(rows.size!==manifest.size||[...manifest.keys()].some(k=>!rows.has(k)))throw Error('Gold must label every packet record');
 for(const [k,row] of rows){
  keys(row,['sourceId','identity','bodyFingerprint','expected']);
  const e=row.expected;keys(e,['date','status','kind','facts']);
  if(row.bodyFingerprint!==manifest.get(k).bodyFingerprint||e.date!==manifest.get(k).date||!statuses.has(e.status)||!kinds.has(e.kind)||!Array.isArray(e.facts)||(e.kind==='abstain')!==(e.facts.length===0))throw Error('Gold metadata/body mismatch');
  const factMap=unique(e.facts,f=>f.id,'gold fact');
  for(const f of factMap.values()){
   keys(f,['id','paraphrase','kind','mappingIds']);
   if(!id(f.id)||!scopeText(f.paraphrase)||!factKinds.has(f.kind)||!Array.isArray(f.mappingIds)||f.mappingIds.some(x=>!caps.has(x))||new Set(f.mappingIds).size!==f.mappingIds.length)throw Error('Invalid gold fact');
   if(f.mappingIds.length&&(!['release-fact','documentation'].includes(f.kind)||!['released','unknown'].includes(e.status)))throw Error('Invalid gold mapping');
  }
  const kindsPresent=new Set(e.facts.map(f=>f.kind));
  if(e.kind!=='abstain'&&(kindsPresent.size>1?'mixed':[...kindsPresent][0])!==e.kind)throw Error('Gold kind mismatch');
 }
 const frozen={...gold,rows:[...manifest.keys()].map(k=>rows.get(k))};
 return {...frozen,goldFingerprint:digest(frozen)};
}
function verifyGold(packet,gold,catalog,taxonomy){
 keys(gold,['schemaVersion','sessionId','reviewer','packetFingerprint','rows','goldFingerprint']);
 const {goldFingerprint,...body}=gold;
 if(!sha(goldFingerprint)||digest(freezeGold(packet,body,catalog,taxonomy))!==digest(gold))throw Error('Frozen gold mismatch');
}
const ratio=(count,total)=>({count,total,rate:total?count/total:null});
function evaluateSessionV1(packet,submission,gold,review,catalog,taxonomy){
 verifySubmission(packet,submission,catalog,taxonomy);verifyGold(packet,gold,catalog,taxonomy);
 keys(review,['schemaVersion','sessionId','reviewer','submissionFingerprint','goldFingerprint','rows']);
 if(review.schemaVersion!==1||review.sessionId!==packet.sessionId||review.reviewer===submission.producer||review.reviewer!==gold.reviewer||review.submissionFingerprint!==submission.submissionFingerprint||review.goldFingerprint!==gold.goldFingerprint)throw Error('Independent exact review mismatch');
 const reviewed=unique(review.rows,key,'review row'),goldRows=new Map(gold.rows.map(r=>[key(r),r]));
 if(reviewed.size!==submission.rows.length||submission.rows.some(r=>!reviewed.has(key(r))))throw Error('Every submission row needs independent review');
 const discrepancies=[],optionalMappingGaps=[],metrics={date:0,status:0,kind:0,abstention:0};let submitted=0,expected=0,supported=0,partial=0,unsupported=0,omitted=0,mappings=0,mappingSupported=0,mappingExpected=0,mappingOmitted=0,abstained=0;
 for(const row of submission.rows){
  const e=goldRows.get(key(row)).expected,rev=reviewed.get(key(row));
  keys(rev,['sourceId','identity','judgments','note']);if(!scopeText(rev.note,1000))throw Error('Missing reviewer row rationale');
  for(const field of ['date','status','kind']){
   if(row[field]===e[field])metrics[field]++;else discrepancies.push({sourceId:row.sourceId,identity:row.identity,field,expected:e[field],actual:row[field]});
  }
  if(row.kind==='abstain')abstained++;
  if((row.kind==='abstain')===(e.kind==='abstain'))metrics.abstention++;
  const judge=unique(rev.judgments,j=>j.factId,'judgment'),target=unique(e.facts,f=>f.id,'gold fact');
  if(judge.size!==row.facts.length||row.facts.some(f=>!judge.has(f.id)))throw Error('Every submitted fact needs reviewer judgment');
  const matched=new Set(),mappingMatches=new Set(),aligned=new Set();
  submitted+=row.facts.length;expected+=e.facts.length;
  mappingExpected+=e.facts.reduce((n,f)=>n+f.mappingIds.length,0);
  for(const fact of row.facts){
   const j=judge.get(fact.id);
   keys(j,['factId','goldId','disposition','reason','mappings']);
   if(!['supported','partial','unsupported'].includes(j.disposition)||!scopeText(j.reason,1000)||j.goldId!==null&&!target.has(j.goldId))throw Error('Invalid fact review');
   if(j.goldId!==null){if(aligned.has(j.goldId))throw Error('Duplicate gold alignment');aligned.add(j.goldId)}
   if(j.disposition==='supported'){
    if(j.goldId===null||fact.kind!==target.get(j.goldId).kind)throw Error('Supported fact lacks matching gold kind');
    matched.add(j.goldId);supported++;
   }else{
    if(j.disposition==='partial')partial++;else unsupported++;
    discrepancies.push({sourceId:row.sourceId,identity:row.identity,field:'fact',factId:fact.id,goldId:j.goldId,disposition:j.disposition,reason:j.reason});
   }
   const mapJudgments=unique(j.mappings,m=>m.capabilityId,'mapping judgment');
   if(mapJudgments.size!==fact.mappingHypotheses.length||fact.mappingHypotheses.some(m=>!mapJudgments.has(m.capabilityId)))throw Error('Every mapping needs review');
   for(const m of mapJudgments.values()){
    keys(m,['capabilityId','disposition','reason']);
    mappings++;
    if(!['supported','unsupported'].includes(m.disposition)||!scopeText(m.reason,1000))throw Error('Invalid mapping judgment');
    if(m.disposition==='supported'){
     if(j.disposition!=='supported'||!target.get(j.goldId).mappingIds.includes(m.capabilityId))throw Error('Supported mapping must match supported fact and gold');
     mappingSupported++;mappingMatches.add(j.goldId+'|'+m.capabilityId);
    }else discrepancies.push({sourceId:row.sourceId,identity:row.identity,field:'mapping',factId:fact.id,capabilityId:m.capabilityId,reason:m.reason});
   }
  }
  for(const fact of e.facts){
   if(!matched.has(fact.id)){omitted++;discrepancies.push({sourceId:row.sourceId,identity:row.identity,field:'omission',goldId:fact.id})}
   for(const cap of fact.mappingIds)if(!mappingMatches.has(fact.id+'|'+cap)){mappingOmitted++;optionalMappingGaps.push({sourceId:row.sourceId,identity:row.identity,field:'optional-mapping-not-submitted',goldId:fact.id,capabilityId:cap})}
  }
 }
 const n=submission.rows.length;
 return {schemaVersion:1,sessionId:packet.sessionId,packetFingerprint:packet.packetFingerprint,submissionFingerprint:submission.submissionFingerprint,goldFingerprint:gold.goldFingerprint,reviewFingerprint:digest(review),producer:submission.producer,reviewer:review.reviewer,
  records:n,sourceTypes:Object.fromEntries([...new Set(packet.manifest.map(m=>m.sourceType))].map(t=>[t,packet.manifest.filter(m=>m.sourceType===t).length])),
  metrics:{date:ratio(metrics.date,n),status:ratio(metrics.status,n),kind:ratio(metrics.kind,n),abstentionDecision:ratio(metrics.abstention,n),factPrecision:ratio(supported,submitted),factRecall:ratio(supported,expected),mappingPrecision:ratio(mappingSupported,mappings),optionalMappingCoverage:ratio(mappingSupported,mappingExpected)},
  counts:{submitted,expected,supported,partial,unsupported,omitted,mappings,mappingSupported,mappingOmitted,abstained},discrepancies,optionalMappingGaps,
  materialErrors:discrepancies.some(d=>['date','status','kind','fact','omission','mapping','mapping-omission'].includes(d.field)),
  disposition:discrepancies.length?'review-blocked':'sample-passed-not-publication-authorized',publication:'blocked'};
}
export function frozenRuleComparison(packet,gold,catalog,taxonomy){
 verifyGold(packet,gold,catalog,taxonomy);
 const rows=packet.records.map(r=>compactCandidate(r,extractDraft(r,catalog,taxonomy)));
 const expected=gold.rows.map(r=>({...r,expected:{date:r.expected.date,status:r.expected.status,kind:r.expected.kind,claimCount:r.expected.facts.length}}));
 return {packetFingerprint:packet.packetFingerprint,goldFingerprint:gold.goldFingerprint,rows,report:evaluateGold(expected,rows),
  limitation:'Frozen rule count/metadata comparison only; matching counts alone do not establish semantic entailment.'};
}

// The second independent review protocol preserves the original v1 submission
// lock while separating claim entailment from taxonomy/classification. A gold
// atom may be split across facts or several gold atoms covered by one fact;
// reviewer must explicitly assess coverage for each gold atom exactly once.
function evaluateSessionV2(packet,submission,gold,review,catalog,taxonomy){
 verifySubmission(packet,submission,catalog,taxonomy);verifyGold(packet,gold,catalog,taxonomy);
 keys(review,['schemaVersion','sessionId','reviewer','submissionFingerprint','goldFingerprint','rows']);
 if(review.schemaVersion!==2||review.sessionId!==packet.sessionId||review.reviewer===submission.producer||review.reviewer!==gold.reviewer||review.submissionFingerprint!==submission.submissionFingerprint||review.goldFingerprint!==gold.goldFingerprint)throw Error('Independent exact review mismatch');
 const reviewed=unique(review.rows,key,'review row'),goldRows=new Map(gold.rows.map(r=>[key(r),r]));
 if(reviewed.size!==submission.rows.length||submission.rows.some(r=>!reviewed.has(key(r))))throw Error('Every submission row needs independent review');
 const classificationStates=['correct','nonmaterial-disagreement','material-error'],qualifierStates=['complete','partial','incorrect'];
 const metrics={date:0,status:0,kind:0,abstention:0};const counts={submitted:0,expected:0,supported:0,partial:0,unsupported:0,goldFull:0,goldPartial:0,goldMissing:0,classificationErrors:0,nonmaterialClassificationDifferences:0,qualifierErrors:0,mappings:0,mappingSupported:0,mappingUnsupported:0,optionalMappingExpected:0,optionalMappingCovered:0,abstained:0};
 const discrepancies=[],optionalMappingGaps=[];let materialErrors=false;
 function issue(row,field,detail,material=true){
  discrepancies.push({sourceId:row.sourceId,identity:row.identity,field,...detail,material});if(material)materialErrors=true;
 }
 for(const row of submission.rows){
  const e=goldRows.get(key(row)).expected,rev=reviewed.get(key(row));
  keys(rev,['sourceId','identity','kindDisposition','note','judgments','goldCoverage']);
  if(!classificationStates.includes(rev.kindDisposition)||!scopeText(rev.note,1000))throw Error('Invalid classification review');
  for(const field of ['date','status','kind']){
   if(row[field]===e[field])metrics[field]++;
   else {
    if(field==='kind'&&rev.kindDisposition==='correct')throw Error('Explain classification disagreement');
    issue(row,field,{expected:e[field],actual:row[field],reason:rev.note},field!=='kind'||rev.kindDisposition==='material-error');
   }
  }
  if(rev.kindDisposition==='material-error'){counts.classificationErrors++;if(row.kind===e.kind)issue(row,'record-classification',{reason:rev.note})}
  if(rev.kindDisposition==='nonmaterial-disagreement'){counts.nonmaterialClassificationDifferences++;if(row.kind===e.kind)issue(row,'record-classification',{reason:rev.note},false)}
  if(row.kind==='abstain')counts.abstained++;
  if((row.kind==='abstain')===(e.kind==='abstain'))metrics.abstention++;
  const judge=unique(rev.judgments,j=>j.factId,'judged fact'),target=unique(e.facts,f=>f.id,'gold fact'),coverage=unique(rev.goldCoverage,g=>g.goldId,'gold coverage');
  if(judge.size!==row.facts.length||row.facts.some(f=>!judge.has(f.id))||coverage.size!==target.size||[...target.keys()].some(id=>!coverage.has(id)))throw Error('Every fact and gold atom needs a review disposition');
  counts.submitted+=row.facts.length;counts.expected+=e.facts.length;
  counts.optionalMappingExpected+=e.facts.reduce((n,f)=>n+f.mappingIds.length,0);
  const mappingMatches=new Set();
  for(const fact of row.facts){
   const j=judge.get(fact.id);
   keys(j,['factId','goldIds','disposition','reason','kindDisposition','qualifierDisposition','mappings']);
   if(!Array.isArray(j.goldIds)||new Set(j.goldIds).size!==j.goldIds.length||j.goldIds.some(id=>!target.has(id))||!['supported','partial','unsupported'].includes(j.disposition)||!scopeText(j.reason,1000)||!classificationStates.includes(j.kindDisposition)||!qualifierStates.includes(j.qualifierDisposition))throw Error('Invalid independent fact judgment');
   if(j.disposition==='supported'&&!j.goldIds.length)throw Error('Supported fact requires gold alignment; revise gold protocol for new valid facts, never silently rewrite frozen gold');
   for(const goldId of j.goldIds)if(!Array.isArray(coverage.get(goldId).factIds)||!coverage.get(goldId).factIds.includes(fact.id))throw Error('Nonreciprocal fact/gold alignment');
   counts[j.disposition]++;
   if(j.disposition!=='supported')issue(row,'fact',{factId:fact.id,goldIds:j.goldIds,disposition:j.disposition,reason:j.reason});
   if(j.kindDisposition!=='correct'){
    const material=j.kindDisposition==='material-error';
    counts[material?'classificationErrors':'nonmaterialClassificationDifferences']++;
    issue(row,'fact-classification',{factId:fact.id,disposition:j.kindDisposition,reason:j.reason},material);
   }
   if(j.qualifierDisposition!=='complete'){
    counts.qualifierErrors++;issue(row,'qualifier',{factId:fact.id,disposition:j.qualifierDisposition,reason:j.reason});
   }
   const mapJudgments=unique(j.mappings,m=>m.capabilityId,'mapping judgment');
   if(mapJudgments.size!==fact.mappingHypotheses.length||fact.mappingHypotheses.some(m=>!mapJudgments.has(m.capabilityId)))throw Error('Every included mapping needs independent review');
   for(const m of mapJudgments.values()){
    keys(m,['capabilityId','disposition','reason']);if(!['supported','unsupported'].includes(m.disposition)||!scopeText(m.reason,1000))throw Error('Invalid mapping review');
    counts.mappings++;
    if(m.disposition==='supported'){
     if(j.disposition==='unsupported')throw Error('Unsupported fact cannot support mapping');
     counts.mappingSupported++;
     // Optional gold mappings are illustrative, not an exclusive allowed list.
     // Independent source-grounded entailment is separately judged for all included hypotheses.
     for(const id of j.goldIds)if(target.get(id).mappingIds.includes(m.capabilityId))mappingMatches.add(id+'|'+m.capabilityId);
    }else{counts.mappingUnsupported++;issue(row,'mapping',{factId:fact.id,capabilityId:m.capabilityId,reason:m.reason})}
   }
  }
  for(const fact of e.facts){
   const g=coverage.get(fact.id);
   keys(g,['goldId','factIds','disposition','reason']);
   if(!Array.isArray(g.factIds)||new Set(g.factIds).size!==g.factIds.length||g.factIds.some(id=>!judge.has(id)||!judge.get(id).goldIds.includes(fact.id))||!['full','partial','missing'].includes(g.disposition)||!scopeText(g.reason,1000))throw Error('Invalid gold coverage adjudication');
   if(g.disposition!=='missing'&&!g.factIds.some(id=>judge.get(id).disposition!=='unsupported'))throw Error('Gold coverage requires at least one contributing factual judgment');
   if(g.disposition==='full'&&!g.factIds.some(id=>judge.get(id).disposition==='supported'))throw Error('Full gold coverage requires at least one independently supported factual contribution');
   counts[{full:'goldFull',partial:'goldPartial',missing:'goldMissing'}[g.disposition]]++;
   if(g.disposition!=='full')issue(row,'gold-coverage',{goldId:fact.id,disposition:g.disposition,reason:g.reason});
   for(const cap of fact.mappingIds){
    if(mappingMatches.has(fact.id+'|'+cap))counts.optionalMappingCovered++;
    else optionalMappingGaps.push({sourceId:row.sourceId,identity:row.identity,goldId:fact.id,capabilityId:cap});
   }
  }
 }
 const n=submission.rows.length;
 return {schemaVersion:2,sessionId:packet.sessionId,packetFingerprint:packet.packetFingerprint,submissionFingerprint:submission.submissionFingerprint,goldFingerprint:gold.goldFingerprint,reviewFingerprint:digest(review),producer:submission.producer,reviewer:review.reviewer,records:n,sourceTypes:Object.fromEntries([...new Set(packet.manifest.map(m=>m.sourceType))].map(t=>[t,packet.manifest.filter(m=>m.sourceType===t).length])),
 metrics:{date:ratio(metrics.date,n),status:ratio(metrics.status,n),kind:ratio(metrics.kind,n),abstentionDecision:ratio(metrics.abstention,n),factPrecision:ratio(counts.supported,counts.submitted),factRecall:ratio(counts.goldFull,counts.expected),factPartialRecall:ratio(counts.goldPartial,counts.expected),mappingPrecision:ratio(counts.mappingSupported,counts.mappings),optionalMappingCoverage:ratio(counts.optionalMappingCovered,counts.optionalMappingExpected)},
 counts,discrepancies,optionalMappingGaps,materialErrors,disposition:materialErrors?'review-blocked':'sample-passed-not-publication-authorized',publication:'blocked'};
}
export function evaluateSession(packet,submission,gold,review,catalog,taxonomy){
 return review.schemaVersion===2?evaluateSessionV2(packet,submission,gold,review,catalog,taxonomy):evaluateSessionV1(packet,submission,gold,review,catalog,taxonomy);
}
