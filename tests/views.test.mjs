import test from 'node:test';
import assert from 'node:assert/strict';
import {assessEvidence,buildIntelligence,coverageFor,assessCapability,assessWorkflow,groupChanges,workflowProofCounts} from '../src/intelligence.ts';

const release=(id,date,status='released',agentId='test-agent')=>({id,date,status,agentId,sourceId:'test-source',url:'https://example.invalid/'+id,checkedAt:date,summary:'Fixture',title:id,version:id});
const change=(id,releaseId,kind)=>({id,releaseId,kind,title:id,summary:'Fixture',sourceUrl:'https://example.invalid/'+releaseId,evidenceNote:'Synthetic test evidence'});
const evidence=(kind,status,relevance,date,id='x')=>({change:change('ch-'+id,id,kind),release:release(id,date,status),mapping:{changeId:'ch-'+id,capabilityId:'cap',relevance,rationale:'Synthetic test mapping'}});
test('direct released additions and improvements establish direct evidence',()=>{
  for(const kind of ['added','improved']) assert.equal(assessEvidence([evidence(kind,'released','direct','2026-01-01')]).state,'direct');
});
test('fixes, security and other changes alone do not establish capability',()=>{
  for(const kind of ['fixed','security','other']) assert.equal(assessEvidence([evidence(kind,'released','direct','2026-01-01')]).state,'unknown');
  assert.equal(assessEvidence([]).state,'unknown');
});
test('inferred and non-stable evidence are conditional',()=>{
  assert.equal(assessEvidence([evidence('added','released','inferred','2026-01-01')]).state,'conditional');
  for(const status of ['prerelease','beta','announced','planned','withdrawn']) assert.equal(assessEvidence([evidence('improved',status,'direct','2026-01-01')]).state,'conditional');
});
test('later and same-date removal invalidates unconditional assessment; newer release can reestablish',()=>{
  const add=evidence('added','released','direct','2026-01-01','a');
  const same=evidence('removed','released','direct','2026-01-01','r');
  const later=evidence('removed','released','direct','2026-01-02','r2');
  const newer=evidence('improved','released','direct','2026-01-03','b');
  assert.equal(assessEvidence([add,same]).state,'conditional');
  assert.equal(assessEvidence([later,add]).state,'conditional');
  assert.equal(assessEvidence([later,add,newer]).state,'direct');
});
test('derived joins, coverage, grouping and workflow requirements preserve explicit unknown',()=>{
  const entries=[release('r1','2026-01-01'),release('r2','2026-01-02'),release('r3','2026-01-03'),release('r4','2026-01-04'),release('r5','2026-01-05'),release('planned','2026-01-06','planned')];
  const a={id:'test-agent'};
  const b={id:'other'};
  const analysis=(releaseId,status)=>({releaseId,status,summary:'Fixture',checkedAt:'2026-01-01',sourceUrl:'https://example.invalid/'+releaseId});
  const ds={schemaVersion:1,releaseAnalyses:[analysis('r1','analyzed'),analysis('r2','partial'),analysis('r3','no_material_changes'),analysis('r4','unavailable')],changes:[change('ch1','r1','added'),change('ch2','r2','improved'),change('ch3','r1','other')]};
  const cap={schemaVersion:1,themes:[{id:'t1',name:'Theme one'},{id:'t2',name:'Theme two'}],capabilities:[{id:'c1',themeId:'t1'},{id:'c2',themeId:'t2'},{id:'c3',themeId:'t2'}]};
  const workflow={schemaVersion:1,workflows:[{id:'wf',requiredCapabilityIds:['c1','c2','c3']}]};
  const mapping=(changeId,capabilityId,relevance)=>({changeId,capabilityId,relevance,rationale:'Fixture'});
  const map={schemaVersion:1,mappings:[mapping('ch1','c1','direct'),mapping('ch1','c2','inferred'),mapping('ch2','c2','inferred')]};
  const idx=buildIntelligence({agents:[a,b]}, {entries},ds,cap,workflow,map);
  assert.deepEqual(coverageFor(idx,'test-agent'),{total:5,full:2,partial:1,unavailable:1,unanalyzed:1});
  assert.equal(coverageFor(idx,'other').total,0);
  assert.equal(assessCapability(idx,'test-agent','c1').state,'direct');
  assert.equal(assessCapability(idx,'other','c1').state,'unknown');
  assert.deepEqual(idx.evidenceByCapability.get('c2').map(e=>e.release.id),['r2','r1']);
  assert.deepEqual(groupChanges(idx,'r1').map(g=>[g.name,g.changes.map(c=>c.id)]),[['Cross-theme changes',['ch1']],['Unclassified changes',['ch3']]]);
  const summary=assessWorkflow(idx,'test-agent','wf');
  assert.deepEqual([summary.direct,summary.conditional,summary.unknown],[1,1,1]);
  assert.deepEqual(summary.requirements.map(r=>r.assessment.state),['direct','conditional','unknown']);
});

test('workflow proof summary counts documented, conditional and unknown exactly once per step',()=>{
 const steps=['capture','classify','deliver'].map(id=>({id}));const proofs=[{stepId:'capture',availability:'conditional'},{stepId:'capture',availability:'documented'},{stepId:'classify',availability:'conditional'},{stepId:'classify',availability:'conditional'}];
 assert.deepEqual(workflowProofCounts(steps,proofs),{documented:1,conditional:1,unknown:1});
});
