import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {digest,makePacket,verifyPacket,lockSubmission,freezeGold,evaluateSession,frozenRuleComparison} from '../scripts/source-analyst-session.mjs';
const catalog=JSON.parse(readFileSync(new URL('../data/catalog.json',import.meta.url)));
const taxonomy=JSON.parse(readFileSync(new URL('../data/capabilities.json',import.meta.url)));
const baseline='9ecfd22f0da4596d50fc9bc019097dd473477c6e';
const record={sourceId:'town-updates',identity:'fixture',url:'https://www.town.com/updates#fixture',date:'2026-12-01',status:'unknown',body:'The new Example integration connects an approved calendar. A menu spelling issue is fixed.'};
const span=(s,e)=>({start:s,end:e,sha256:digest(record.body.slice(s,e))});
const make=()=>makePacket({sessionId:'fixture-session',engineeringBaseline:baseline,records:[record]},catalog,taxonomy);
const fact={id:'f1',kind:'release-fact',paraphrase:'The documented integration connects to a calendar following authorization.',scope:'Vendor documentation; actual availability and successful execution not independently demonstrated.',spans:[span(0,58)],mappingHypotheses:[{capabilityId:'external-connectors',rationale:'Permissioned integration fits the existing external connector taxonomy.',evidence:'direct',availability:'conditional-hypothesis',review:'pending'}]};
const row={sourceId:record.sourceId,identity:record.identity,bodyFingerprint:digest(record.body),date:record.date,originalStatus:record.status,status:record.status,statusEvidence:null,kind:'release-fact',abstentionReason:null,facts:[fact]};
const p=(packet,r=row)=>({schemaVersion:1,sessionId:packet.sessionId,producer:'analyst',packetFingerprint:packet.packetFingerprint,rows:[r]});
const labels=(packet,expected={date:record.date,status:record.status,kind:'release-fact',facts:[{id:'g1',kind:'release-fact',paraphrase:'A new authorized calendar integration is documented.',mappingIds:['external-connectors']}]})=>({schemaVersion:1,sessionId:packet.sessionId,reviewer:'reviewer',packetFingerprint:packet.packetFingerprint,rows:[{sourceId:row.sourceId,identity:row.identity,bodyFingerprint:row.bodyFingerprint,expected}]});
const review=(packet,s,g,judgments=[{factId:'f1',goldId:'g1',disposition:'supported',reason:'Exact source supports scoped connector.',mappings:[{capabilityId:'external-connectors',disposition:'supported',reason:'Matches source and scoped gold.'}]}])=>({schemaVersion:1,sessionId:packet.sessionId,reviewer:'reviewer',submissionFingerprint:s.submissionFingerprint,goldFingerprint:g.goldFingerprint,rows:[{sourceId:row.sourceId,identity:row.identity,judgments,note:'Independently evaluated source and held labels.'}]});
test('packet has exact catalog identity, deterministic hash, and no gold',()=>{
 const packet=make(); assert.equal(packet.packetFingerprint,make().packetFingerprint);
 assert.equal(packet.manifest[0].agentId,'town');
 assert.equal(verifyPacket(packet,catalog,taxonomy).size,1);
 assert.throws(()=>verifyPacket({...packet,records:[{...record,body:'Changed body text.'}]},catalog,taxonomy),/mismatch/i);
 assert.throws(()=>makePacket({sessionId:'test',engineeringBaseline:baseline,records:[{...record,url:'https://example.com/updates#fixture'}]},catalog,taxonomy),/source|scope|origin/i);
 assert.throws(()=>makePacket({sessionId:'test',engineeringBaseline:baseline,records:[record,record]},catalog,taxonomy),/Duplicate/);
 assert.throws(()=>makePacket({sessionId:'test',engineeringBaseline:baseline,records:[{...record,date:'2026-02-31'}]},catalog,taxonomy),/Invalid/);
});
test('strict lock rejects missing source, dates, body hash, arbitrary fields, invalid spans, unsupported mapping',()=>{
 const packet=make();
 const s=lockSubmission(packet,p(packet),catalog,taxonomy);
 assert.equal(s.publication,'blocked');assert.equal(s.review,'pending-independent-review');
 assert.equal(JSON.stringify(s).includes(record.body),false);
 assert.throws(()=>lockSubmission(packet,p(packet,{...row,date:'2026-12-02'}),catalog,taxonomy),/mismatch/);
 assert.throws(()=>lockSubmission(packet,p(packet,{...row,bodyFingerprint:'a'.repeat(64)}),catalog,taxonomy),/mismatch/);
 assert.throws(()=>lockSubmission(packet,p(packet,{...row,status:'released'}),catalog,taxonomy),/supporting/);
 assert.throws(()=>lockSubmission(packet,p(packet,{...row,facts:[]}),catalog,taxonomy),/needs facts/);
 assert.throws(()=>lockSubmission(packet,p(packet,{...row,facts:[{...fact,workflowExecution:true}]}),catalog,taxonomy),/field/);
 assert.throws(()=>lockSubmission(packet,p(packet,{...row,facts:[{...fact,spans:[{...span(0,58),sha256:'0'.repeat(64)}]}]}),catalog,taxonomy),/span/);
 assert.throws(()=>lockSubmission(packet,p(packet,{...row,facts:[{...fact,mappingHypotheses:[{...fact.mappingHypotheses[0],capabilityId:'new-capability'}]}]}),catalog,taxonomy),/mapping/);
 assert.throws(()=>lockSubmission(packet,p(packet,{...row,kind:'ordinary-fix',facts:[{...fact,kind:'ordinary-fix'}]}),catalog,taxonomy),/Positive hypothesis/);
 assert.throws(()=>lockSubmission(packet,p(packet,{...row,kind:'removal',facts:[{...fact,kind:'removal'}]}),catalog,taxonomy),/Positive hypothesis/);
 const pre=makePacket({sessionId:'fixture-session',engineeringBaseline:baseline,records:[{...record,status:'prerelease'}]},catalog,taxonomy);
 assert.throws(()=>lockSubmission(pre,p(pre,{...row,originalStatus:'prerelease',status:'prerelease'}),catalog,taxonomy),/Positive hypothesis/);
});
test('mixed factual kinds, exact status evidence, abstention and review gates',()=>{
 const packet=make(),fix={id:'f2',kind:'ordinary-fix',paraphrase:'The menu spelling problem received a fix.',scope:'Ordinary fix; not new functionality.',spans:[span(58,record.body.length)],mappingHypotheses:[]};
 assert.equal(lockSubmission(packet,p(packet,{...row,kind:'mixed',facts:[fact,fix]}),catalog,taxonomy).rows[0].kind,'mixed');
 assert.equal(lockSubmission(packet,p(packet,{...row,status:'released',statusEvidence:{span:span(0,58),rationale:'Explicit status candidate; pending semantic verification.'}}),catalog,taxonomy).rows[0].status,'released');
 assert.throws(()=>lockSubmission(packet,p(packet,{...row,kind:'abstain',abstentionReason:'None found',facts:[fact]}),catalog,taxonomy),/Abstention/);
 const absent={...row,kind:'abstain',abstentionReason:'No scoped evidence found.',facts:[]};
 const s=lockSubmission(packet,p(packet,absent),catalog,taxonomy),g=freezeGold(packet,labels(packet),catalog,taxonomy);
 const scored=evaluateSession(packet,s,g,review(packet,s,g,[]),catalog,taxonomy);
 assert.equal(scored.disposition,'review-blocked');assert.equal(scored.counts.omitted,1);assert.equal(scored.counts.abstained,1);
 assert.equal(scored.metrics.factPrecision.rate,null);assert.equal(scored.metrics.factRecall.rate,0);
});
test('reviewed exact claim and mapping scoring, never publication approved',()=>{
 const packet=make(),s=lockSubmission(packet,p(packet),catalog,taxonomy),g=freezeGold(packet,labels(packet),catalog,taxonomy),r=review(packet,s,g);
 const out=evaluateSession(packet,s,g,r,catalog,taxonomy);
 assert.equal(out.metrics.factPrecision.rate,1);assert.equal(out.metrics.factRecall.rate,1);assert.equal(out.metrics.optionalMappingCoverage.rate,1);
 assert.equal(out.publication,'blocked');assert.equal(out.disposition,'sample-passed-not-publication-authorized');
 assert.throws(()=>evaluateSession(packet,s,g,{...r,reviewer:'analyst'},catalog,taxonomy),/Independent/);
 assert.throws(()=>evaluateSession(packet,s,g,{...r,submissionFingerprint:'0'.repeat(64)},catalog,taxonomy),/Independent/);
 assert.throws(()=>evaluateSession(packet,s,g,{...r,rows:[{...r.rows[0],judgments:[]}]},catalog,taxonomy),/Every submitted/);
 assert.throws(()=>evaluateSession(packet,s,g,{...r,rows:[{...r.rows[0],judgments:[{...r.rows[0].judgments[0],goldId:null}]}]},catalog,taxonomy),/Supported fact/);
 const missing=frozenRuleComparison(packet,g,catalog,taxonomy);
 assert.equal(missing.report.abstained,1);assert.equal(missing.report.publication,'blocked');
});
test('partial and unsupported facts do not pass, all omissions/mapping errors counted',()=>{
 const packet=make(),s=lockSubmission(packet,p(packet),catalog,taxonomy),g=freezeGold(packet,labels(packet),catalog,taxonomy),r=review(packet,s,g,[{factId:'f1',goldId:'g1',disposition:'partial',reason:'Incomplete scope.',mappings:[{capabilityId:'external-connectors',disposition:'unsupported',reason:'Unsupported mapping in context.'}]}]);
 const out=evaluateSession(packet,s,g,r,catalog,taxonomy);
 assert.equal(out.counts.partial,1);assert.equal(out.counts.omitted,1);assert.equal(out.counts.mappingOmitted,1);assert.equal(out.metrics.factPrecision.rate,0);assert.equal(out.disposition,'review-blocked');
});
test('exact replay yields the same proposal fingerprint and review rejects changed lock',()=>{
 const packet=make(),s=lockSubmission(packet,p(packet),catalog,taxonomy),same=lockSubmission(packet,p(packet),catalog,taxonomy);
 assert.equal(s.submissionFingerprint,same.submissionFingerprint);
 const g=freezeGold(packet,labels(packet),catalog,taxonomy),r=review(packet,s,g);
 const changed={...s,rows:[{...row,facts:[{...fact,scope:'Different claimed scope.'}]}]};
 assert.throws(()=>evaluateSession(packet,changed,g,r,catalog,taxonomy),/Locked submission mismatch/);
});
test('actual cycle3 sanitized manifest and submission retain matching hashes without raw bodies',()=>{
 const raw=readFileSync(new URL('../docs/engineering/source-refresh/analyst-cycle3-submission.json',import.meta.url),'utf8'),s=JSON.parse(raw);
 const m=JSON.parse(readFileSync(new URL('../docs/engineering/source-refresh/analyst-cycle3-manifest.json',import.meta.url)));
 const {schemaVersion,sessionId,engineeringBaseline,catalogFingerprint,taxonomyFingerprint,manifest}=m;
 assert.equal(digest({schemaVersion,sessionId,engineeringBaseline,catalogFingerprint,taxonomyFingerprint,manifest}),m.packetFingerprint);
 assert.equal(digest(raw),m.lockedSubmissionFileSha256);
 const {submissionFingerprint,...submission}=s;
 assert.equal(digest(submission),submissionFingerprint);
 assert.equal(s.packetFingerprint,m.packetFingerprint);
 assert.equal(manifest.length,12);assert.equal(s.rows.length,12);
 assert.equal(manifest.filter(r=>r.sourceType==='structured-github-release').length,5);
 for(const row of s.rows){
  const meta=manifest.find(m=>m.sourceId===row.sourceId&&m.identity===row.identity);
  assert.equal(row.bodyFingerprint,meta.bodyFingerprint);
  assert.equal(Object.hasOwn(row,'body'),false);assert.equal(Object.hasOwn(meta,'body'),false);
  assert.equal(row.originalStatus,meta.status);
  assert.equal(row.date,meta.date);
 }
 assert.equal(s.publication,'blocked');
});
test('v2 requires explicit qualifiers and current function withdrawal; historical visibility cannot structurally masquerade as a removal',()=>{
 const packet=make(),v2=f=>({...f,temporalScope:'new-change',qualifierAssessment:'enumerated',qualifiers:[{kind:'condition',paraphrase:'The connection requires prior permission.',span:span(0,58)}],withdrawal:null});
 const proposal=rr=>({...p(packet,rr),schemaVersion:2});
 const qualified={...row,facts:[v2(fact)]};
 assert.equal(lockSubmission(packet,proposal(qualified),catalog,taxonomy).schemaVersion,2);
 assert.throws(()=>lockSubmission(packet,proposal(row),catalog,taxonomy),/missing field/);
 assert.throws(()=>lockSubmission(packet,proposal({...row,facts:[{...v2(fact),qualifiers:[]}]}),catalog,taxonomy),/qualifier/);
 const removal={...v2(fact),kind:'removal',mappingHypotheses:[],withdrawal:{priorState:'Function was previously accessible.',nowState:'Function has been withdrawn.',whatWithdrawn:'The named integration is no longer available.',claim:'actual-function-withdrawal',span:span(0,58)}};
 const rr={...row,kind:'removal',facts:[removal]};
 assert.throws(()=>lockSubmission(packet,proposal({...rr,facts:[{...removal,temporalScope:'historical-reference'}]}),catalog,taxonomy),/Current actual/);
 assert.throws(()=>lockSubmission(packet,proposal({...rr,facts:[{...removal,withdrawal:{...removal.withdrawal,claim:'visibility-only'}}]}),catalog,taxonomy),/Visibility/);
 // Structural current-withdrawal candidate still requires semantic review.
 assert.equal(lockSubmission(packet,proposal(rr),catalog,taxonomy).publication,'blocked');
});
test('v2 adjudicates split/merged gold atoms once, optional mapping outside gold, and classification separately',()=>{
 const packet=make(),f2={...fact,id:'f2',paraphrase:'The calendar connector requires explicit permission.',scope:'The named connector alone and prior permission.',mappingHypotheses:[]};
 const submission=lockSubmission(packet,p(packet,{...row,facts:[fact,f2]}),catalog,taxonomy);
 const gold=freezeGold(packet,labels(packet,{date:record.date,status:record.status,kind:'documentation',facts:[{id:'g1',kind:'documentation',paraphrase:'A permissioned calendar integration is described.',mappingIds:[]}]}),catalog,taxonomy);
 const judgement={schemaVersion:2,sessionId:packet.sessionId,reviewer:'reviewer',submissionFingerprint:submission.submissionFingerprint,goldFingerprint:gold.goldFingerprint,
 rows:[{sourceId:row.sourceId,identity:row.identity,kindDisposition:'nonmaterial-disagreement',note:'Source claims true; material scope preserved despite different kind division.',
 judgments:[{factId:'f1',goldIds:['g1'],disposition:'supported',reason:'Supported scoped connector.',kindDisposition:'nonmaterial-disagreement',qualifierDisposition:'complete',mappings:[{capabilityId:'external-connectors',disposition:'supported',reason:'Independently entailed optional hypothesis not enumerated by gold.'}]},{factId:'f2',goldIds:['g1'],disposition:'supported',reason:'Permission explicitly documented.',kindDisposition:'correct',qualifierDisposition:'complete',mappings:[]}],
 goldCoverage:[{goldId:'g1',factIds:['f1','f2'],disposition:'full',reason:'Both supported split claims cover this single atom.'}]}]};
 const out=evaluateSession(packet,submission,gold,judgement,catalog,taxonomy);
 assert.equal(out.counts.supported,2);assert.equal(out.counts.goldFull,1);assert.equal(out.metrics.factRecall.rate,1);
 assert.equal(out.counts.mappingSupported,1);assert.equal(out.metrics.optionalMappingCoverage.rate,null);
 assert.equal(out.materialErrors,false);assert.equal(out.publication,'blocked');
 const bad=structuredClone(judgement);bad.rows[0].judgments[0].kindDisposition='material-error';
 assert.equal(evaluateSession(packet,submission,gold,bad,catalog,taxonomy).materialErrors,true);
 const bad2=structuredClone(judgement);bad2.rows[0].judgments[1].qualifierDisposition='partial';
 assert.equal(evaluateSession(packet,submission,gold,bad2,catalog,taxonomy).counts.qualifierErrors,1);
 const bad3=structuredClone(judgement);bad3.rows[0].goldCoverage[0].factIds=['f2'];
 assert.throws(()=>evaluateSession(packet,submission,gold,bad3,catalog,taxonomy),/Nonreciprocal/);
 const reverseGold=freezeGold(packet,labels(packet,{date:record.date,status:record.status,kind:'release-fact',facts:[{id:'g1',kind:'release-fact',paraphrase:'Connector exists.',mappingIds:[]},{id:'g2',kind:'release-fact',paraphrase:'Permission needed.',mappingIds:[]}]}),catalog,taxonomy);
 const one=lockSubmission(packet,p(packet),catalog,taxonomy);
 const merged={...judgement,submissionFingerprint:one.submissionFingerprint,goldFingerprint:reverseGold.goldFingerprint,rows:[{...judgement.rows[0],kindDisposition:'correct',judgments:[{...judgement.rows[0].judgments[0],goldIds:['g1','g2'],kindDisposition:'correct'}],goldCoverage:['g1','g2'].map(goldId=>({goldId,factIds:['f1'],disposition:'full',reason:'Single claim covers both source atoms.'}))}]};
 const mergedOut=evaluateSession(packet,one,reverseGold,merged,catalog,taxonomy);assert.equal(mergedOut.counts.supported,1);assert.equal(mergedOut.counts.goldFull,2);assert.equal(mergedOut.metrics.factRecall.rate,1);
});
test('fresh v2 independent holdout fingerprint, source count and contract freeze evidence are retained',()=>{
 const raw=readFileSync(new URL('../docs/engineering/source-refresh/analyst-cycle3-v2-submission.json',import.meta.url),'utf8'),s=JSON.parse(raw);
 const m=JSON.parse(readFileSync(new URL('../docs/engineering/source-refresh/analyst-cycle3-v2-manifest.json',import.meta.url)));
 const prior=JSON.parse(readFileSync(new URL('../docs/engineering/source-refresh/analyst-cycle3-manifest.json',import.meta.url)));
 const {schemaVersion,sessionId,engineeringBaseline,catalogFingerprint,taxonomyFingerprint,manifest}=m;
 assert.equal(digest({schemaVersion,sessionId,engineeringBaseline,catalogFingerprint,taxonomyFingerprint,manifest}),m.packetFingerprint);
 assert.equal(digest(raw),m.lockedSubmissionFileSha256);const {submissionFingerprint,...submission}=s;
 assert.equal(digest(submission),submissionFingerprint);assert.equal(s.packetFingerprint,m.packetFingerprint);
 assert.equal(s.schemaVersion,2);assert.equal(s.rows.length,8);assert.equal(s.rows.reduce((n,r)=>n+r.facts.length,0),15);
 assert.equal(manifest.filter(r=>r.sourceType==='structured-github-release').length,4);
 const past=new Set(prior.manifest.map(r=>r.sourceId+'|'+r.identity));
 for(const row of s.rows){
  assert.equal(past.has(row.sourceId+'|'+row.identity),false);
  const meta=manifest.find(m=>m.sourceId===row.sourceId&&m.identity===row.identity);
  assert.equal(row.bodyFingerprint,meta.bodyFingerprint);assert.equal(row.originalStatus,meta.status);assert.equal(Object.hasOwn(row,'body'),false);
 }
 for(const [path,h] of Object.entries(m.frozenContractFingerprints))assert.equal(digest(readFileSync(new URL('../'+path,import.meta.url),'utf8')),h);
 assert.equal(s.publication,'blocked');
});
