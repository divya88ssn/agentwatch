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
