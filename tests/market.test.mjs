import test from 'node:test';
import assert from 'node:assert/strict';
import {loadMarket,integrateMarket,validateMarket,lanes} from '../scripts/market.mjs';
const base=await loadMarket();
delete base.market;
const day='2026-12-25';
const row=id=>({agentId:id,identityStatus:'unresolved',coverageStatus:'no-public-evidence',checkedAt:day,summary:'No verified identity in test fixture.',limitations:'Fixture only.',sourceChecks:[],observations:[],workflowEvidence:[]});
const make=(lane)=>({schemaVersion:1,lane,agentIds:lanes[lane],sources:[],coverage:{},entries:[],releaseAnalyses:[],changes:[],mappings:[],marketCoverage:lanes[lane].map(row)});
const batch=()=>Object.keys(lanes).map(make);
test('market baseline requires every agent, preserves release history and can be reapplied',()=>{
 const inputs=batch(),next=integrateMarket(base,inputs);
 assert.equal(next.market.agents.length,base.catalog.agents.length);
 assert.equal(next.releases.entries.length,base.releases.entries.length);
 assert.equal(next.changes.changes.length,base.changes.changes.length);
 assert.deepEqual(integrateMarket(next,inputs),next);
 assert.throws(()=>integrateMarket(base,inputs.slice(1)),/every listed agent/);
});
test('lane assignment and duplicate lane are rejected',()=>{
 const input=batch();input[0].agentIds=['fo'];assert.throws(()=>integrateMarket(base,input),/scope mismatch/);
 assert.throws(()=>integrateMarket(base,[make('managed-a'),make('managed-a')]),/duplicate lane/);
});
test('documentation evidence needs exact verified official source and does not invent releases',()=>{
 const inputs=batch(),r=inputs[0].marketCoverage[0];r.identityStatus='verified';r.coverageStatus='partial';
 const source=base.catalog.agents.find(a=>a.id==='dots').sources[0].url;
 r.sourceChecks.push({url:source,status:'verified',checkedAt:day,note:'Fixture only.'});
 r.observations.push({id:'fixture-observation',capabilityId:'scheduled-tasks',sourceUrl:source,title:'Fixture',summary:'Fixture only',evidenceNote:'Fixture only',availability:'conditional',checkedAt:day});
 r.workflowEvidence.push({id:'fixture-workflow',workflowId:'career-scout',stepId:'deliver-report',sourceUrl:source,summary:'Fixture only',evidenceNote:'Fixture only',availability:'conditional',checkedAt:day});
 const next=integrateMarket(base,inputs);assert.equal(next.releases.entries.length,base.releases.entries.length);
 r.workflowEvidence[0].stepId='fake';assert.throws(()=>integrateMarket(base,inputs),/Unknown workflow step/);
 r.workflowEvidence[0].stepId='deliver-report';r.observations[0].sourceUrl='https://example.org/fake';
 assert.throws(()=>integrateMarket(base,inputs),/exact verified source check/);
 r.observations[0].sourceUrl=source;r.identityStatus='ambiguous';assert.throws(()=>integrateMarket(base,inputs),/verified identity/);
});
test('failed source refresh preserves prior last success and immutable release conflicts fail',()=>{
 const inputs=batch(),r=inputs.find(b=>b.lane==='oss-a');
 const source=base.catalog.agents.find(a=>a.id==='openclaw').sources[0].id;
 r.coverage[source]={status:'failed',checkedAt:day,detail:'Fixture outage.'};
 const next=integrateMarket(base,inputs);assert.equal(next.releases.coverage[source].lastSuccessAt,base.releases.coverage[source].lastSuccessAt);
 const entry=base.releases.entries.find(e=>e.agentId==='openclaw');
 r.entries=[{...entry,title:'Conflict'}];assert.throws(()=>integrateMarket(base,inputs),/verified identity/);
});

test('current observations and step evidence may be reverified but not rewritten silently',()=>{
 const inputs=batch(),r=inputs[0].marketCoverage[0],src=base.catalog.agents.find(a=>a.id==='dots').sources[0].url;
 r.identityStatus='verified';r.coverageStatus='partial';r.sourceChecks=[{url:src,status:'verified',checkedAt:day,note:'Fixture only.'}];
 r.observations=[{id:'repeat-observation',capabilityId:'scheduled-tasks',sourceUrl:src,title:'Fixture',summary:'Fixture only',evidenceNote:'Fixture only',availability:'conditional',checkedAt:day}];
 r.workflowEvidence=[{id:'repeat-step',workflowId:'career-scout',stepId:'deliver-report',sourceUrl:src,summary:'Fixture only',evidenceNote:'Fixture only',availability:'conditional',checkedAt:day}];
 const first=integrateMarket(base,inputs),later='2026-12-26';
 r.checkedAt=later;r.sourceChecks[0].checkedAt=later;r.observations[0].checkedAt=later;r.workflowEvidence[0].checkedAt=later;
 const next=integrateMarket(first,[inputs[0]]);
 const updated=next.market.agents.find(a=>a.agentId==='dots');
 assert.equal(updated.sourceChecks.length,2);assert.equal(updated.observations.length,1);assert.equal(updated.observations[0].checkedAt,later);assert.equal(updated.workflowEvidence[0].checkedAt,later);
 r.observations[0].title='Silent rewrite';assert.throws(()=>integrateMarket(first,[inputs[0]]),/semantic conflict/);
 r.observations[0].title='Fixture';r.workflowEvidence[0].availability='documented';assert.throws(()=>integrateMarket(first,[inputs[0]]),/semantic conflict/);
});
test('non-successful attempt cannot advance supplied lastSuccessAt or invent first success',()=>{
 const inputs=batch(),b=inputs.find(x=>x.lane==='oss-a');
 const source=base.catalog.agents.find(a=>a.id==='openclaw').sources[0].id;
 const prior=base.releases.coverage[source].lastSuccessAt;
 // Advance beyond initial check date to exercise the guard, regardless of fixture date.
 const nextDay=new Date(Date.parse(prior)+86400000).toISOString().slice(0,10);
 for(const status of ['failed','partial','pending']){
  b.coverage[source]={status,checkedAt:nextDay,detail:'Fixture failure.',lastSuccessAt:nextDay};
  assert.throws(()=>integrateMarket(base,inputs),/actual successful check/);
  b.coverage[source].lastSuccessAt=prior;
  assert.equal(integrateMarket(base,inputs).releases.coverage[source].lastSuccessAt,prior);
 }
 b.coverage[source]={status:'checked',checkedAt:nextDay,detail:'Fixture success.'};
 assert.equal(integrateMarket(base,inputs).releases.coverage[source].lastSuccessAt,nextDay);
 const never=base.catalog.agents.find(a=>a.id==='dots').sources[0].id;
 inputs[0].coverage[never]={status:'partial',checkedAt:day,detail:'Fixture partial.',lastSuccessAt:day};
 assert.throws(()=>integrateMarket(base,inputs),/actual successful check/);
});
