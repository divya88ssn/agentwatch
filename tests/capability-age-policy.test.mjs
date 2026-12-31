import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const json=n=>JSON.parse(read('data/'+n+'.json'));
const compile=(module,imports={})=>{
 let source=ts.transpileModule(read('src/'+module+'.ts'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
 for(const [key,value] of Object.entries(imports))source=source.replaceAll("'./"+key+"'",JSON.stringify(value)).replaceAll('"./'+key+'"',JSON.stringify(value));
 return 'data:text/javascript;base64,'+Buffer.from(source).toString('base64');
};
const contract=compile('capability-assessment-contract'),profile=compile('capability-profile'),assessment=compile('capability-assessment',{'capability-assessment-contract':contract,'capability-profile':profile});
const detail=compile('capability-evidence-detail',{'capability-assessment':assessment});
const view=compile('capability-atlas-view',{'capability-assessment-contract':contract,'capability-assessment':assessment,'capability-evidence-detail':detail});
const distribution=compile('capability-mode-distribution',{'capability-assessment-contract':contract});
const controls=compile('capability-controls-view',{'capability-assessment-contract':contract,'capability-assessment':assessment,'capability-atlas-view':view,'capability-mode-distribution':distribution});
const {defaultAtlasFilters:f,createEvidenceAgePolicy,atlasSelectionOptions,agePolicyLabel,canonicalProfile,evaluateAtlasCell,presentAssessment}=await import(view);
const {controlCell,profileModeDistribution}=await import(controls);
const {scopedPathKey}=await import(assessment);
const {evidenceForRoute}=await import(compile('atlas-routing',{'capability-assessment-contract':contract,'capability-assessment':assessment,'capability-evidence-detail':detail}));
const catalog=json('catalog'),legacy=json('capabilities'),taxonomy=json('capability-taxonomy-v2'),records=json('capability-assessments').records, lens=json('controllability-lens');
const context={catalog,legacy,taxonomy,releases:json('releases'),changes:json('changes'),mappings:json('mappings'),market:json('market-coverage')};
const checked='2026-12-01T00:00:00.000Z',asOf='2026-12-31T00:00:00.000Z';
const old=(r)=>({...r,checkedAt:checked,sourcePublishedAt:null,observedEventDate:null});
const canonical=old(records.find(r=>r.agentId==='hermes'&&r.targetKind==='legacy'&&r.targetId==='persistent-memory'));
const leaf=old(records.find(r=>r.agentId==='hermes'&&r.targetKind==='v2-leaf'&&r.targetId==='long-term-memory'&&!r.controlProbeId));
const probe=lens.probes.find(p=>p.id==='model-provider-edit');
const control=old(records.find(r=>r.agentId==='hermes'&&r.controlProbeId===probe.id));
const fixture=[canonical,leaf,control];
const filters={...f,agePolicy:createEvidenceAgePolicy(7,asOf)};
const target=r=>({targetKind:r.targetKind,targetId:r.targetId,name:r.targetId,description:'Fixture',excludes:[]});
test('C321 remediation optional display policy, UTC snapshot fixed explicitly, no default cutoff',()=>{
 assert.equal(f.agePolicy,undefined);
 assert.deepEqual(atlasSelectionOptions(f),{scope:undefined});
 assert.deepEqual(createEvidenceAgePolicy(7,'2026-12-30T19:00:00-05:00'),{maxAgeDays:7,asOf});
 assert.deepEqual(createEvidenceAgePolicy(30,asOf),{maxAgeDays:30,asOf});
 assert.deepEqual(createEvidenceAgePolicy(90,asOf),{maxAgeDays:90,asOf});
 assert.equal(createEvidenceAgePolicy(31,asOf),undefined);
 assert.equal(createEvidenceAgePolicy(7,'bad-date'),undefined);
 assert.deepEqual(atlasSelectionOptions(filters),{scope:undefined,maxAgeDays:7,asOf});
 assert.match(agePolicyLabel(filters.agePolicy),/not unsupported/);
 assert.match(agePolicyLabel(filters.agePolicy),/No source recheck or schedule implied/);
 assert.match(agePolicyLabel(),/No age cutoff/);
});
function stale(cell,r){
 assert.equal(cell.assessment.paths[0].freshness,'stale');
 assert.equal(cell.assessment.paths[0].lastEvidenceCheck,checked);
 assert.equal(cell.assessment.paths[0].documentedCurrent,false);
 assert.equal(cell.groups.find(g=>g.mode===r.mode).items.length,0);
 const item=cell.groups.find(g=>g.mode==='unverified').items.find(i=>i.records.some(x=>x.id===r.id));
 assert(item);assert.equal(item.detail.freshness,'stale');assert.equal(item.detail.documentedCurrent,false);
 assert.deepEqual(item.records.find(x=>x.id===r.id).evidenceRefs,r.evidenceRefs);
}
test('C321 stale policy identical across canonical profile/distribution, domain/comparison and exact control queries; no native or control mode credit',()=>{
 const defaultProfile=canonicalProfile(catalog,legacy,fixture,[],'hermes',f);
 const oldProfile=canonicalProfile(catalog,legacy,fixture,[],'hermes',filters);
 const row=p=>p.groups.flatMap(g=>g.rows).find(r=>r.targetId===canonical.targetId);
 assert.equal(row(defaultProfile).result.paths[0].freshness,'recorded');
 stale(presentAssessment(row(oldProfile).result,filters),canonical);
 const distribution=profileModeDistribution(oldProfile,filters,'all');
 assert.equal(distribution.full.fullDenominator,18);
 assert.equal(distribution.filtered.visibleDenominator,18);
 assert.equal(distribution.full.currentCounts[canonical.mode],0);
 assert.equal(distribution.filtered.currentCounts[canonical.mode],0);
 assert.equal(distribution.full.counts.unknown.unverified,18);
 assert.equal(distribution.filtered.counts.unknown.unverified,18);
 stale(evaluateAtlasCell(fixture,[],'hermes',target(leaf),filters),leaf);
 stale(evaluateAtlasCell(fixture,[],'hermes',target(canonical),filters),canonical);
 stale(controlCell(fixture,[],'hermes',probe,filters),control);
 // A 30-day boundary is not stale (strictly older); default restores original evidence.
 assert.equal(evaluateAtlasCell(fixture,[],'hermes',target(leaf),{...f,agePolicy:createEvidenceAgePolicy(30,asOf)}).assessment.paths[0].freshness,'recorded');
 assert.equal(controlCell(fixture,[],'hermes',probe,f).assessment.paths[0].freshness,'recorded');
});
test('C321 exact C307 detail shares the same age snapshot and preserves source and record history/checks',()=>{
 for(const r of fixture){
  const route={kind:'detail',agentId:r.agentId,targetKind:r.targetKind,targetId:r.targetId,pathKey:scopedPathKey(r),mode:r.mode,from:r.controlProbeId?'controls':r.targetKind==='legacy'?'agents':'domains',...(r.controlProbeId?{controlProbeId:r.controlProbeId,controlAction:r.controlAction}:{})};
  const model=evidenceForRoute(context,fixture,[],route,undefined,filters.agePolicy);
  assert.equal(model.state,'resolved');
  const path=model.paths[0],mode=path.modes[0];
  assert.equal(mode.freshness,'stale');assert.equal(path.freshness,'stale');
  assert.equal(mode.documentedCurrent,false);assert.equal(path.documentedCurrent,false);
  assert.equal(mode.lastEvidenceCheck,checked);
  assert.equal(mode.records[0].record.checkedAt,checked);
  assert.deepEqual(mode.records[0].record.evidenceRefs,r.evidenceRefs);
  assert.equal(mode.records[0].references[0].link.href,r.evidenceRefs[0].url);
  assert.equal(evidenceForRoute(context,fixture,[],route).paths[0].modes[0].freshness,'recorded');
 }
});

test('C321 retained reviewed disposition follow-up uses historical check wording, not pending acceptance',()=>{
 const corpus=json('capability-assessment-coverage').cells;
 const recovery=corpus.find(c=>c.agentId==='hermes'&&c.targetKind==='legacy'&&c.targetId==='state-recovery'&&!c.controlProbeId);
 assert(recovery.reviewRef&&recovery.nextAction);
 const result=evidenceForRoute(context,records,corpus,{kind:'detail',agentId:'hermes',targetKind:'legacy',targetId:'state-recovery',from:'agents'});
 assert.equal(result.state,'resolved');assert.equal(result.coverage.nextAction,recovery.nextAction);assert.equal(result.coverage.reviewRef,recovery.reviewRef);
 const ui=read('src/CapabilityPathDetail.tsx');assert.match(ui,/Research follow-up recorded at check: \{model.coverage.nextAction\}/);
 assert.match(ui,/recorded review step may already be complete, while unresolved research gaps remain/);
 assert.doesNotMatch(ui,/Next research action:/);
});
