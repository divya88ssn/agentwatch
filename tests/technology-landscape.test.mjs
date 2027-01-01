import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {webcrypto} from 'node:crypto';
import {composeEvidenceExpansion} from '../src/capability-evidence-expansion.mjs';
import {fingerprint} from '../scripts/validate-capability-evidence-expansion.mjs';
import {landscape,loadLandscapeContext,validateTechnologyLandscape,verifyLandscapeInputPins,checkLandscapeForApp,LandscapeSnapshotStale,verifyLandscapeAuthorities} from '../scripts/validate-technology-landscape.mjs';

// Continue testing the frozen approved Landscape fixture after a future
// independently accepted refresh. No skips, no fabricating current assertions:
// strict feature CLI rejects stale pins, ordinary app check explicitly warns.
const actualRead=path=>readFileSync(new URL('../'+path,import.meta.url));
let baselineRead=actualRead,inputs;
try{inputs=loadLandscapeContext();}catch(error){
 if(!(error instanceof LandscapeSnapshotStale))throw error;
 const repo=fileURLToPath(new URL('../',import.meta.url));
 baselineRead=path=>execFileSync('git',['show',landscape.LANDSCAPE_BASELINE+':'+path],{cwd:repo,maxBuffer:64*1024*1024});
 const inputHashes=verifyLandscapeInputPins(baselineRead);
 const read=name=>JSON.parse(baselineRead('data/'+name+'.json'));
 const {assessments,coverage}=composeEvidenceExpansion(read('capability-assessments'),read('capability-assessment-coverage'),read('capability-evidence-expansion'));
 const context={catalog:read('catalog'),legacy:read('capabilities'),taxonomy:read('capability-taxonomy-v2'),releases:read('releases'),changes:read('changes'),mappings:read('mappings'),market:read('market-coverage')};
 const composedFingerprint=fingerprint({assessments,coverage}),runtimeFingerprint=fingerprint({catalog:context.catalog,taxonomy:context.taxonomy,records:assessments.records,coverage:coverage.cells});
 assert.equal(composedFingerprint,landscape.LANDSCAPE_COMPOSED_FINGERPRINT);assert.equal(runtimeFingerprint,landscape.LANDSCAPE_RUNTIME_FINGERPRINT);
 inputs={inputHashes,composedFingerprint,runtimeFingerprint,projection:landscape.buildLandscapeProjection(context.catalog,context.taxonomy,assessments.records,coverage.cells,context),context,assessments,coverage};
}
const {context,assessments,coverage,projection}=inputs;
const pilot=JSON.parse(readFileSync(new URL('../docs/engineering/phase3b-technology-landscape/candidates/pilot.json',import.meta.url),'utf8'));
// Candidate remains useful whether coordinator has already recorded the independent
// pilot review or is still working. The following cloned review metadata is a
// synthetic validation fixture only, not publication evidence.
const pending=()=>{const p=structuredClone(pilot);for(const f of p.findings){Object.assign(f,{reviewStatus:'pending',reviewedAt:'',reviewRef:''});}return p;};
const reviewed=()=>{const p=pending();for(const f of p.findings){Object.assign(f,{reviewStatus:'reviewed',reviewedAt:'2027-01-01T23:59:59Z',reviewRef:'synthetic-test-only'});}return p;};
const ref=pilot.findings[0].examples[0].refs[0];
const build=(records=assessments.records,cells=coverage.cells,options={},c=context)=>landscape.buildLandscapeProjection(c.catalog,c.taxonomy,records,cells,c,options);
const resolve=(p=projection,r=ref,c=context)=>landscape.resolveLandscapeRef(p,r,c);
const target=assessments.records.find(r=>r.id===ref.recordId);
const update=(fn,opts={})=>{const p=reviewed();fn(p,p.findings[0],p.findings[0].examples[0],p.findings[0].examples[0].refs[0]);return landscape.projectLandscapeFindings(p,projection,context,opts);};

test('pinned accepted all-agent/12-domain granular denominator, category membership and documentary vs material counts',()=>{
 assert.deepEqual(projection.summary,{total:1176,reviewed:1176,material:422,currentOrPreview:413,noMaterial:754,
  agentDomainRows:252,categoryCounts:{managed:8,'self-hosted':6,emerging:7},canonicalCoverage:378,controlCoverage:147,facetCoverage:0,facetOutsideScope:21});
 assert.equal(projection.rows.length,252);
 assert.equal(new Set(projection.cells.map(c=>JSON.stringify([c.agentId,c.targetId]))).size,1176);
 for(const a of context.catalog.agents){
   assert.equal(projection.rows.filter(r=>r.agentId===a.id).length,12);
   assert.equal(projection.cells.filter(c=>c.agentId===a.id).length,56);
 }
 assert.equal(projection.rows.reduce((n,r)=>n+r.material,0),422);
 assert.equal(projection.rows.reduce((n,r)=>n+r.currentOrPreview,0),413);
 assert.equal(projection.rows.reduce((n,r)=>n+r.noMaterial,0),754);
});
test('projection deterministic under input reordering; no material/mode double count; absence remains unknown',()=>{
 const p=build([...assessments.records].reverse(),[...coverage.cells].reverse());
 assert.deepEqual(p.cells,projection.cells);
 assert.deepEqual(p.rows,projection.rows);
 const absent=build(assessments.records.filter(r=>r.agentId!==ref.agentId||r.targetId!==ref.targetId),coverage.cells.filter(c=>c.agentId!==ref.agentId||c.targetId!==ref.targetId));
 const c=absent.cells.find(c=>c.agentId===ref.agentId&&c.targetId===ref.targetId);
 assert.equal(c.reviewed,false);assert.equal(c.currentOrPreview,false);assert.equal(c.material,false);assert.equal(c.coverageStatus,null);
 assert.equal(absent.summary.total,1176);
});
test('reject duplicate assessment IDs, duplicate granular coverage, unknown granular keys and wrong roster/domain memberships',()=>{
 assert.throws(()=>build([...assessments.records,target]),/Duplicate/);
 const cell=coverage.cells.find(c=>c.agentId===ref.agentId&&c.targetId===ref.targetId&&c.targetKind==='v2-leaf'&&!c.controlProbeId);
 assert.throws(()=>build(undefined,[...coverage.cells,cell]),/Duplicate/);
 assert.throws(()=>build([...assessments.records,{...target,id:'foreign',targetId:'not-a-leaf'}]),/Foreign/);
 const c=structuredClone(context);c.catalog.agents[0].categoryId='emerging';
 assert.throws(()=>build(undefined,undefined,{},c),/membership/);
 const d=structuredClone(context);d.taxonomy.leaves[0].domainId='not-a-domain';
 assert.throws(()=>build(undefined,undefined,{},d),/taxonomy/);
});
test('actual pilot exact mode membership, scoped keys, resolved source links and preview/candidate gate',()=>{
 for(const e of pilot.findings[0].examples)for(const r of e.refs){
  const res=resolve(projection,r);assert.equal(res.state,'resolved',res.reason);
  assert.equal(res.record.id,r.recordId);assert.ok(res.mode.recordIds.includes(r.recordId));assert.equal(res.path.pathKey,r.pathKey);
  assert.notEqual(res.path.key,r.pathKey);assert.ok(res.sourceLinks.length);
  assert.ok(res.sourceLinks.every(s=>s.href.startsWith('https://')&&res.record.evidenceRefs.some(r=>r.url===s.href)));
 }
 const staged=validateTechnologyLandscape(pending(),inputs,{candidate:true});
 assert.equal(staged.findings,1);assert.equal(staged.referencedRecords,4);assert.equal(staged.publishedFindingCount,0);
 assert.throws(()=>validateTechnologyLandscape(pending(),inputs),/pending is not publishable/);
 const simulated=validateTechnologyLandscape(reviewed(),inputs);
 assert.equal(simulated.findings,1);assert.equal(simulated.referencedRecords,4);
});
test('same raw pathKey in another scope resolves its own normalized path, never an arbitrary sibling',()=>{
 const sibling={...structuredClone(target),id:'synthetic-sibling-scope',scope:{...target.scope,version:'synthetic-other-version'}};
 const p=build([...assessments.records,sibling]);
 const one=resolve(p),two=resolve(p,{...ref,recordId:sibling.id});
 assert.equal(one.state,'resolved');assert.equal(two.state,'resolved');assert.notEqual(one.path.key,two.path.key);
 assert.equal(two.record.scope.version,'synthetic-other-version');
 assert.equal(p.summary.material,projection.summary.material);
});
test('foreign exact IDs/path, planned/unknown/withdrawn/conflicting/source-failed/stale and unsafe URL cannot qualify',()=>{
 for(const patch of [{agentId:'hermes'},{targetId:'procedural-memory'},{pathKey:'wrong'},{recordId:'missing'}])assert.equal(resolve(projection,{...ref,...patch}).state,'unresolved');
 for(const lifecycle of ['planned','unknown','removed-withdrawn']){
  const p=build(assessments.records.map(r=>r.id===target.id?{...r,lifecycle}:r));assert.equal(resolve(p).state,'unresolved',lifecycle);
 }
 const conflict={...structuredClone(target),id:'synthetic-conflict',mode:'configurable'};
 assert.equal(resolve(build([...assessments.records,conflict])).state,'unresolved');
 const p=build(assessments.records,coverage.cells,{asOf:'2027-12-31T23:00:00Z',maxAgeDays:30});
 assert.equal(resolve(p).state,'unresolved');
 const failed=coverage.cells.map(c=>c.agentId===ref.agentId&&c.targetId===ref.targetId&&c.targetKind==='v2-leaf'&&!c.controlProbeId?
   {...c,status:'unavailable',checkedAt:'2027-01-01T00:00:00Z',sourceChecks:[...c.sourceChecks,{sourceId:target.evidenceRefs[0].sourceId,url:target.evidenceRefs[0].url,status:'unavailable',checkedAt:'2027-01-01T00:00:00Z',note:'Synthetic failure'}]}:c);
 assert.equal(resolve(build(assessments.records,failed)).state,'unresolved');
 for(const url of ['javascript:alert(1)','https://example.invalid/unsafe']){
  const bad=assessments.records.map(r=>r.id===target.id?{...r,evidenceRefs:r.evidenceRefs.map(e=>({...e,url}))}:r);
  assert.equal(resolve(build(bad)).state,'unresolved');
 }
});
test('structural validator rejects missing/extra fields, duplicate IDs/refs, cross-agent/category/domain and stale review/snapshot',()=>{
 const bad=(fn,opts={})=>{const r=update(fn,opts);assert.ok(r.error||r.rejected.length);assert.equal(r.findings.length,0);};
 bad(p=>{p.composedFingerprint='0'.repeat(64)});
 bad(p=>{p.baselineCommit='0'.repeat(40)});
 bad(p=>{p.extra='not contracted'});
 bad((p,f)=>delete f.significance);
 bad((p,f)=>f.headline='<script>hi</script>');
 bad((p,f)=>f.reviewedAt='2020-01-01T00:00:00Z');
 bad((p,f)=>f.reviewRef='');
 bad((p,f)=>f.relatedDomainIds=['memory']);
 bad((p,f)=>f.domainId='memory');
 bad((p,f,e)=>e.categoryId='emerging');
 bad((p,f,e,r)=>r.agentId='hermes');
 bad((p,f,e,r)=>e.refs.push(structuredClone(r)));
 bad((p,f)=>p.findings.push(structuredClone(f)));
 bad(()=>{}, {composedFingerprint:'0'.repeat(64)});
});
test('authoritative byte pins independently reject changes, without relying only on composed fingerprint',()=>{
 assert.equal(Object.keys(verifyLandscapeInputPins(baselineRead)).length,5);
 const original=baselineRead;
 for(const path of Object.keys(verifyLandscapeInputPins(baselineRead))){
  assert.throws(()=>verifyLandscapeInputPins(name=>name===path?Buffer.concat([original(name),Buffer.from(' ')]):original(name)),/authoritative input changed/);
 }
});

test('runtime verifies exact parsed snapshot and withholds stale roster, taxonomy, record or coverage inputs independently',async()=>{
 const verify=(catalog=context.catalog,taxonomy=context.taxonomy,records=assessments.records,cells=coverage.cells,digest=webcrypto.subtle)=>
   landscape.verifyLandscapeRuntimeSnapshot(catalog,taxonomy,records,cells,digest);
 assert.deepEqual(await verify(),{valid:true,reason:null});
 const roster=structuredClone(context.catalog);roster.agents[0].categoryId='different';
 const taxonomy=structuredClone(context.taxonomy);taxonomy.leaves[0].name+=' changed';
 const records=structuredClone(assessments.records);records[0].pathSummary+=' changed';
 const cells=structuredClone(coverage.cells);cells[0].limitations.push('Changed limitation');
 for(const value of [await verify(roster),await verify(undefined,taxonomy),await verify(undefined,undefined,records),await verify(undefined,undefined,undefined,cells)]){
  assert.equal(value.valid,false);assert.match(value.reason,/withheld.*changed/i);
 }
 const unavailable=await landscape.verifyLandscapeRuntimeSnapshot(context.catalog,context.taxonomy,assessments.records,coverage.cells,null);
 assert.equal(unavailable.valid,false);assert.match(unavailable.reason,/unavailable/);
 const failed=await verify(undefined,undefined,undefined,undefined,{digest(){throw Error('simulated crypto failure');}});
 assert.equal(failed.valid,false);assert.match(failed.reason,/could not be completed/);
});
test('ordinary app-check tolerates only stale authoritative inputs, not malformed current editorial data or other errors',()=>{
 const stale=checkLandscapeForApp(reviewed(),()=>{throw new LandscapeSnapshotStale('Authoritative inputs changed');});
 assert.deepEqual(stale,{stale:true,runtimeVerificationRequired:true,warning:'Authoritative inputs changed'});
 assert.equal(checkLandscapeForApp(reviewed(),()=>inputs).stale,false);
 assert.throws(()=>checkLandscapeForApp(pending(),()=>inputs),/pending is not publishable/);
 assert.throws(()=>checkLandscapeForApp(reviewed(),()=>{throw Error('unrelated validation failure');}),/unrelated validation failure/);
 // Same authority validator invoked before pin checks by the real CLI: a
 // malformed changed catalog is not an expected LandscapeSnapshotStale.
 const malformed=structuredClone(context);malformed.catalog.agents[0].positioning='';
 assert.throws(()=>checkLandscapeForApp(reviewed(),()=>verifyLandscapeAuthorities({context:malformed})),/positioning must be nonempty/);
 assert.throws(()=>validateTechnologyLandscape(reviewed(),{...inputs,composedFingerprint:'0'.repeat(64)}),/stale/);
});
