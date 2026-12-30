import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {phaseStatus,ratio,validateProductPhase} from '../scripts/phase-status.mjs';
test('phase scores are unweighted and never count partial as complete',()=>{
  const spec='| P1-01 | feature | evidence |\n| P1-02 | update | actual run |';
  const phase={requirements:[{id:'P1-01',specAcceptance:'evidence',status:'passed',evidence:['test'],remaining:''},{id:'P1-02',specAcceptance:'actual run',status:'partial',evidence:[],remaining:'wait for actual run'}]};
  assert.deepEqual(validateProductPhase(phase,spec),ratio(1,2));
  assert.equal(ratio(0,0).percent,null);
  phase.requirements[1].status='passed';assert.throws(()=>validateProductPhase(phase,spec),/Invalid requirement/);
  phase.requirements.pop();assert.throws(()=>validateProductPhase(phase,spec),/omits requirements/);
});
test('phase report integrates complete ledger, actual data coverage and product requirements',()=>{
  const root=fileURLToPath(new URL('..',import.meta.url));
  const s=phaseStatus(root);
  assert.equal(s.product.length,2);
  assert.equal(s.overallBacklog.tasks.total,s.workstreams.reduce((n,w)=>n+w.tasks.total,0));
  assert.equal(s.overallBacklog.criteria.total,s.workstreams.reduce((n,w)=>n+w.criteria.total,0));
  for(const w of s.workstreams)assert.equal(w.tasks.total,w.phases.reduce((n,p)=>n+p.tasks.total,0));
  assert.ok(s.coverage.fullyAnalyzedReleases.passed+s.coverage.partiallyAnalyzedReleases.passed<=s.coverage.fullyAnalyzedReleases.total);
  const sources=JSON.parse(readFileSync(resolve(root,'data/use-case-sources.json'),'utf8')).sources;
  assert.equal(s.coverage.agentsWithRecurringUseCaseSources.passed,new Set(sources.filter(e=>e.scope==='recurring-discovery-surface'&&e.access==='public').map(e=>e.agentId)).size);
  assert.ok(s.coverage.agentsWithRecurringUseCaseSources.passed>0);
});
