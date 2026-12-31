import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateCoverage,coverageAgentIds,loadCoverageFreeze} from '../scripts/validate-capability-coverage.mjs';
import {loadAssessmentContext} from '../scripts/validate-capability-assessments.mjs';

const json=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const freeze=loadCoverageFreeze(),context=loadAssessmentContext();
const accepted=json('data/capability-assessment-coverage.json');
const empty={schemaVersion:1,records:[]};
const ids='content-ingestion semantic-retrieval long-term-memory procedural-memory task-planning task-decomposition browser-execution file-operations mcp-client app-connectors recurring-execution event-execution agent-delegation parallel-agents skill-authoring feedback-refinement background-execution task-resumption app-creation workflow-creation trace-access behavior-evaluation chat-interface email-interface'.split(' ');
const targetKey=x=>JSON.stringify([x.agentId,x.targetKind,x.targetId,x.controlProbeId,x.controlAction]);
function baseline(mode='pilot',reviewed=true){
 // Synthetic independently generated cells: tests remain valid after real research is published.
 const m=freeze.manifest;
 const cells=coverageAgentIds(mode).flatMap(agentId=>[...m.canonicalTargets,...m.granularTargets,...m.controlTargets].map(t=>({agentId,...t,status:'not-attempted',checkedAt:null,lastSuccessAt:null,sourceChecks:[],searchScope:null,limitations:['Synthetic unattempted'],nextAction:'Synthetic check planned',assessmentIds:[],reviewRef:null})));
 return {schemaVersion:1,planned:structuredClone(freeze.planned),manifest:{...structuredClone(m),reviewStatus:reviewed?'reviewed':'pending',reviewRef:reviewed?'synthetic-review':null},cells};
}
const validate=(b,a=empty,mode='pilot',ctx=context,previous=null)=>validateCoverage(b,a,mode,ctx,previous);
const invalid=(pattern,mutate,a=empty,mode='pilot',ctx=context)=>{const b=baseline(mode);mutate(b);assert.throws(()=>validate(b,a,mode,ctx),pattern);};
const selected=b=>b.cells.find(c=>c.agentId==='hermes'&&c.targetKind==='legacy'&&c.targetId==='scheduled-tasks');
const source={sourceId:'hermes-docs',url:'https://hermesagent.com/docs/synthetic-fixture',status:'checked',checkedAt:'2026-12-31T10:00:00Z',note:'Synthetic section checked; no real source claim.'};
const attempt={status:'checked-no-qualifying-evidence',checkedAt:source.checkedAt,lastSuccessAt:source.checkedAt,sourceChecks:[source],searchScope:'Synthetic product and section search',limitations:['Synthetic evidence gap'],nextAction:'Check alternate approved source',assessmentIds:[],reviewRef:'synthetic-cell-review'};
const record={id:'synthetic-coverage-record',agentId:'hermes',targetKind:'legacy',targetId:'scheduled-tasks',pathKey:'synthetic-local',pathTitle:'Synthetic local path',pathSummary:'Fictional fixture',scope:{product:'Hermes Agent',version:null,plan:null,platform:null,geography:null,deployment:'local',prerequisites:[],permissions:[]},mode:'native',evidenceState:'documented-direct',lifecycle:'released',assertion:'positive',evidenceNote:'Synthetic note describes native local scheduling.',limitations:[],evidenceRefs:[{sourceId:source.sourceId,url:source.url,kind:'official-doc',locator:'Synthetic section'}],checkedAt:source.checkedAt,sourcePublishedAt:null,observedEventDate:null,reviewRef:'synthetic-review'};
const data=(...records)=>({schemaVersion:1,records});
const documented=(patch={})=>({...structuredClone(attempt),status:'documented',assessmentIds:[record.id],...patch});
test('exact published frozen all-21 matrix, 24 independent leaf IDs, full-vs-pilot separate denominators',()=>{
 const report=validateCoverage(accepted,json('data/capability-assessments.json'));
 assert.deepEqual(report.counts,{canonical:378,granular:504,controls:147});
 assert.deepEqual(freeze.manifest.granularTargets.map(t=>t.targetId),ids);
 assert.equal(freeze.manifest.agentIds.length,21);assert.equal(freeze.manifest.controlTargets.length,7);
 assert.equal(Object.values(freeze.sources).flat().length,51);
 assert.deepEqual(coverageAgentIds('pilot'),['hermes','openclaw','dots']);
 const initial=validate(baseline('full'),empty,'full');
 assert.deepEqual(initial.reviewed,{canonical:0,granular:0,controls:0});
 assert.deepEqual(initial.states,{canonical:{'not-attempted':378},granular:{'not-attempted':504},controls:{'not-attempted':147}});
 assert.deepEqual(validate(baseline()).counts,{canonical:54,granular:72,controls:21});
 assert.equal(validate(baseline()).fullBaseline,false);
});
test('exact category subsets disjoint, pilot included once; absent siblings fail strict combined gate',()=>{
 const categories=['managed','self-hosted','emerging'];
 const subsets=categories.map(mode=>baseline(mode));
 assert.deepEqual(subsets.map(s=>s.cells.length),[392,294,343]);
 assert.deepEqual(categories.map(mode=>coverageAgentIds(mode).length),[8,6,7]);
 for(let i=0;i<categories.length;i++)validate(subsets[i],empty,categories[i]);
 const cells=subsets.flatMap(s=>s.cells);
 assert.equal(new Set(cells.map(targetKey)).size,1029);
 assert.deepEqual(validate({...baseline('full'),cells},empty,'full').counts,{canonical:378,granular:504,controls:147});
 assert.throws(()=>validate(subsets[0],empty,'full'),/Missing assigned/);
 assert.throws(()=>validate(baseline('full'),empty,'pilot'),/Unexpected/);
 assert.throws(()=>validate({...baseline('full'),cells:[...cells,...baseline().cells]},empty,'full'),/excessive|Duplicate/);
});
test('reject missing/extra/duplicate targets, kind collision, control target/action drift',()=>{
 invalid(/Missing assigned/,b=>b.cells.pop());
 invalid(/Duplicate/,b=>b.cells.push(b.cells[0]));
 invalid(/Unexpected/,b=>b.cells[0].agentId='muse');
 invalid(/Unexpected/,b=>b.cells[0].targetKind='v2-leaf');
 invalid(/Unexpected/,b=>b.cells[0].targetId='not-real');
 invalid(/Unexpected/,b=>b.cells.find(c=>c.controlProbeId).controlAction='rollback');
 invalid(/Missing paired/,b=>delete b.cells.find(c=>c.controlProbeId).controlAction);
 invalid(/Unexpected/,b=>b.cells.find(c=>c.controlProbeId).controlProbeId='unknown-probe');
 invalid(/Unexpected/,b=>b.cells.find(c=>c.controlProbeId).targetId='platform-model-provider');
});
test('reject modified denominator/immutable manifest, omitted exclusion, unreviewed attempts and source registry drift',()=>{
 invalid(/denominator/,b=>b.planned.canonical++);
 for(const k of ['manifestId','baselineCommit','frozenAt','taxonomyVersion','taxonomyHash','controlsVersion','controlsHash','agentIds','canonicalTargets','granularTargets','controlTargets','sourceScope','exclusionReason']){
  invalid(/Missing|Invalid|manifest drift/,b=>delete b.manifest[k]);
 }
 invalid(/manifest drift/,b=>b.manifest.granularTargets[0].targetId='episodic-memory');
 invalid(/manifest drift/,b=>b.manifest.agentIds.reverse());
 invalid(/manifest drift/,b=>b.manifest.exclusionReason=null);
 invalid(/review disposition/,b=>b.manifest.reviewRef=null);
 invalid(/requires reviewed/,b=>{b.manifest.reviewStatus='pending';b.manifest.reviewRef=null;Object.assign(selected(b),attempt);});
 assert.throws(()=>validate(baseline(),empty,'pilot',{...context,catalog:{...context.catalog,agents:context.catalog.agents.map(a=>a.id==='hermes'?{...a,categoryId:'emerging'}:a)}}),/category membership/);
 assert.throws(()=>validate(baseline(),empty,'pilot',{...context,catalog:{...context.catalog,agents:context.catalog.agents.map(a=>a.id==='hermes'?{...a,sources:[]}:a)}}),/source identity/);
});
test('not-attempted must be honest: no dates, source outcome, claim, review or fabricated status',()=>{
 for(const patch of [{checkedAt:'2026-12-31'},{lastSuccessAt:'2026-12-31'},{sourceChecks:[source]},{searchScope:'searched'},{reviewRef:'fake'},{assessmentIds:[record.id]},{limitations:[]},{nextAction:null}]){
  invalid(/Not-attempted|last-success/,b=>Object.assign(selected(b),patch));
 }
 invalid(/requires actual/,b=>selected(b).status='checked-no-qualifying-evidence');
 invalid(/requires actual/,b=>Object.assign(selected(b),attempt,{reviewRef:null}));
 invalid(/requires actual/,b=>Object.assign(selected(b),attempt,{sourceChecks:[]}));
 invalid(/requires actual/,b=>Object.assign(selected(b),attempt,{searchScope:null}));
 invalid(/Documented requires/,b=>Object.assign(selected(b),attempt,{status:'documented'}));
});
test('verify source ownership, approved URL/lineage, source status and real chronological dates',()=>{
 const b=baseline();Object.assign(selected(b),structuredClone(attempt));
 assert.equal(validate(b).reviewed.canonical,1);
 for(const patch of [{sourceId:'dots-help'},{sourceId:'unapproved-source'},{url:'https://example.invalid/'},{url:'https://hermesagent.com/docs-evil/synthetic'},{url:'https://hermesagent.com/docs/synthetic-fixture?q=bad'},{url:'https://user@hermesagent.com/docs'},{checkedAt:'2026-02-30'},{checkedAt:'2026-12-31T25:00:00Z'},{checkedAt:'2026-12-30'},{checkedAt:'2026-12-31T11:00:00Z'}]){
  invalid(/source|URL|date|time|calendar|chronology/i,b=>Object.assign(selected(b),attempt,{sourceChecks:[{...source,...patch}]}));
 }
 invalid(/Duplicate source/,b=>Object.assign(selected(b),attempt,{sourceChecks:[source,source]}));
 invalid(/latest actual/,b=>Object.assign(selected(b),attempt,{checkedAt:'2026-12-31T11:00:00Z',lastSuccessAt:'2026-12-31T11:00:00Z'}));
 invalid(/Completed review/,b=>Object.assign(selected(b),attempt,{sourceChecks:[{...source,status:'partial'}]}));
});
test('documented/negative/unknown records respect exact typed scope and actual checked evidence',()=>{
 const b=baseline();Object.assign(selected(b),documented());assert.equal(validate(b,data(record)).reviewed.canonical,1);
 assert.equal(validate(b,data({...record,mode:'unsupported',assertion:'negative',evidenceNote:'Synthetic explicit scoped negative'})).reviewed.canonical,1);
 invalid(/No qualifying evidence/,b=>Object.assign(selected(b),attempt,{assessmentIds:[record.id]}),data(record));
 invalid(/Unknown or cross-agent/,b=>Object.assign(selected(b),documented()),data({...record,targetKind:'v2-leaf',targetId:'recurring-execution'}));
 invalid(/Unknown or cross-agent/,b=>Object.assign(selected(b),documented({assessmentIds:['missing']})),data(record));
 invalid(/Duplicate assessment/,b=>Object.assign(selected(b),documented({assessmentIds:[record.id,record.id]})),data(record));
 invalid(/matching actual/,b=>Object.assign(selected(b),documented({sourceChecks:[{...source,url:'https://hermesagent.com/docs/synthetic-other'}]})),data(record));
 invalid(/postdates/,b=>Object.assign(selected(b),documented()),data({...record,checkedAt:'2026-12-31T11:00:00Z'}));
 invalid(/Documented requires/,b=>Object.assign(selected(b),documented()),data({...record,mode:'unverified',assertion:'unknown',evidenceState:'unknown',evidenceRefs:[]}));
 invalid(/Unlinked in-scope/,()=>{},data(record));
 invalid(/outside assigned subset/,()=>{},data({...record,agentId:'poke',scope:{...record.scope,product:'Poke'},evidenceRefs:[{sourceId:'poke-notes',url:'https://poke.com/docs/release-notes',kind:'official-doc',locator:'Synthetic section'}]}));
 const outside={...record,targetKind:'v2-leaf',targetId:'episodic-memory'};
 assert.deepEqual(validate(baseline(),data(outside)).reviewed,{canonical:0,granular:0,controls:0});
});
test('partial/unavailable cannot manufacture last success; preserve previous reviewed evidence',()=>{
 const b=baseline();Object.assign(selected(b),documented());
 validate(b,data(record));
 const prior=structuredClone(b), later='2026-12-31T12:00:00Z';
 Object.assign(selected(b),documented({status:'unavailable',checkedAt:later,lastSuccessAt:source.checkedAt,sourceChecks:[{...source,checkedAt:later,status:'unavailable'}],limitations:['Synthetic access blocked'],nextAction:'Retry later'}));
 const result=validate(b,data(record),'pilot',context,prior);
 assert.equal(result.reviewed.canonical,0);assert.equal(result.states.canonical.unavailable,1);
 assert.throws(()=>validate({...b,cells:b.cells.map(c=>c===selected(b)?{...c,lastSuccessAt:later}:c)},data(record),'pilot',context,prior),/cannot create/);
 assert.throws(()=>validate({...b,cells:b.cells.map(c=>c===selected(b)?{...c,lastSuccessAt:null}:c)},data(record),'pilot',context,prior),/preserved/);
 assert.throws(()=>validate({...b,cells:b.cells.map(c=>c===selected(b)?{...c,assessmentIds:[]}:c)},data(record),'pilot',context,prior),/removed/);
 invalid(/Unavailable/,b=>Object.assign(selected(b),attempt,{status:'unavailable',lastSuccessAt:null}));
 invalid(/Partial/,b=>Object.assign(selected(b),attempt,{status:'partial',lastSuccessAt:null,sourceChecks:[{...source,status:'unavailable'}]}));
 invalid(/cannot create/,b=>Object.assign(selected(b),attempt,{status:'partial'}));
 const partial=baseline();Object.assign(selected(partial),attempt,{status:'partial',lastSuccessAt:null,sourceChecks:[{...source,status:'partial'}]});
 assert.equal(validate(partial).states.canonical.partial,1);
});
test('conflicting requires two current documentary sources/path assertions with explicit rationale',()=>{
 invalid(/Conflicting requires/,b=>Object.assign(selected(b),documented({status:'conflicting'})),data(record));
 const other={...record,id:'synthetic-contrary',mode:'unsupported',assertion:'negative',evidenceNote:'Synthetic contradictory applicable negative'};
 const b=baseline();Object.assign(selected(b),documented({status:'conflicting',assessmentIds:[record.id,other.id]}));
 assert.equal(validate(b,data(record,other)).states.canonical.conflicting,1);
 assert.throws(()=>validate(b,data(record,{...other,pathKey:'different-context'})),/Conflicting requires/);
 selected(b).status='documented';
 assert.throws(()=>validate(b,data(record,other)),/must be labeled conflicting/);
});

test('generic discovery index alone cannot qualify a material claim and all current refs must have source checks',()=>{
 const b=baseline('managed'), agent=context.catalog.agents.find(a=>a.id==='muse'), generic=agent.sources.find(s=>s.id==='muse-news');
 const c=b.cells.find(c=>c.agentId==='muse'&&c.targetKind==='legacy');
 const r={...record,agentId:'muse',targetId:c.targetId,scope:{...record.scope,product:agent.name},evidenceRefs:[{...record.evidenceRefs[0],sourceId:generic.id,url:generic.url}]};
 Object.assign(c,documented({sourceChecks:[{...source,sourceId:generic.id,url:generic.url}]}));
 assert.throws(()=>validate(b,data(r),'managed'),/Provider index alone/);
 const additional={...record,evidenceRefs:[record.evidenceRefs[0],{...record.evidenceRefs[0],url:'https://hermesagent.com/docs/additional-fixture'}]};
 invalid(/matching actual/,b=>Object.assign(selected(b),documented()),data(additional));
});

test('planned supersession cannot erase current comparable contradiction before or after promised date',()=>{
 const negative={...record,id:'synthetic-current-negative',mode:'unsupported',assertion:'negative',evidenceNote:'Synthetic current authoritative contradiction.'};
 const plan={...record,id:'synthetic-planned-correction',mode:'configurable',lifecycle:'planned',observedEventDate:'2027-01-01',supersedes:[negative.id],evidenceNote:'Synthetic planned configurable route announced; not released.',reviewRef:'synthetic-plan-review',checkedAt:'2026-12-31T11:00:00Z'};
 for(const checkedAt of [plan.checkedAt,'2027-01-02T11:00:00Z']){
  const b=baseline();
  // At later recheck no new release claim exists. Keep scoped history and
  // current contradictory claims rather than equating the roadmap date to release.
  Object.assign(selected(b),documented({checkedAt,lastSuccessAt:checkedAt,sourceChecks:[{...source,checkedAt}],assessmentIds:[record.id,negative.id,plan.id]}));
  assert.throws(()=>validate(b,data(record,negative,plan)),/must be labeled conflicting/);
  selected(b).status='conflicting';
  assert.equal(validate(b,data(record,negative,plan)).states.canonical.conflicting,1);
 }
 // A reviewed applicable released correction does supersede the contradiction.
 const correction={...plan,lifecycle:'released',mode:'native',observedEventDate:'2026-12-31',evidenceNote:'Synthetic released correction of earlier negative.',evidenceRefs:[{...record.evidenceRefs[0],locator:'Synthetic released correction section'}]};
 const b=baseline();Object.assign(selected(b),documented({checkedAt:correction.checkedAt,lastSuccessAt:correction.checkedAt,sourceChecks:[{...source,checkedAt:source.checkedAt},{...source,url:'https://hermesagent.com/docs/unused-fixture',checkedAt:correction.checkedAt}],assessmentIds:[record.id,negative.id,correction.id]}));
 assert.equal(validate(b,data(record,negative,correction)).states.canonical.documented,1);
});
test('positive withdrawal remains historical and does not itself create a current comparable conflict',()=>{
 const withdrawal={...record,id:'synthetic-withdrawal',lifecycle:'removed-withdrawn',evidenceNote:'Synthetic withdrawal of historical positive.',evidenceRefs:[{...record.evidenceRefs[0],locator:'Synthetic withdrawal section'}]};
 const b=baseline();Object.assign(selected(b),documented({status:'conflicting',assessmentIds:[record.id,withdrawal.id]}));
 assert.throws(()=>validate(b,data(record,withdrawal)),/Conflicting requires/);
});
test('exact agent-specific reviewed release lineage from provider-wide index can qualify; index alone cannot',()=>{
 const b=baseline('managed'), agent=context.catalog.agents.find(a=>a.id==='siri'), release=context.releases.entries.find(r=>r.agentId==='siri'&&r.sourceId==='siri-newsroom'&&r.status==='beta');
 const c=b.cells.find(c=>c.agentId==='siri'&&c.targetKind==='legacy');
 const r={...record,agentId:'siri',targetId:c.targetId,scope:{...record.scope,product:agent.name},lifecycle:'beta-preview',evidenceRefs:[{sourceId:release.sourceId,url:release.url,kind:'official-release',releaseId:release.id,locator:'Synthetic agent-specific release section'}]};
 Object.assign(c,documented({sourceChecks:[{...source,sourceId:release.sourceId,url:release.url}]}));
 assert.equal(validate(b,data(r),'managed').states.canonical.documented,1);
 assert.throws(()=>validate(b,data({...r,evidenceRefs:[{...r.evidenceRefs[0],url:'https://www.apple.com/newsroom/'}]}),'managed'),/Mismatched release/);
});
