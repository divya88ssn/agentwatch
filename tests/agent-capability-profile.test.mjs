import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateTaxonomyV2,validateFrozenTaxonomy} from '../scripts/validate-capability-taxonomy-v2.mjs';
import {buildCanonicalProfiles,buildTaxonomyIndex,capabilityTargetKey} from '../src/capability-profile.ts';
const read=name=>readFileSync(new URL('../data/'+name+'.json',import.meta.url));
const raw=read('capability-taxonomy-v2'),legacyRaw=read('capabilities'),v2=JSON.parse(raw),legacy=JSON.parse(legacyRaw),catalog=JSON.parse(read('catalog'));
test('C303 frozen validator baseline and structural negative fixtures',()=>{
 assert.deepEqual(validateFrozenTaxonomy(raw,legacyRaw),{domains:12,leaves:56,legacy:18,facets:1});
 for(const mutate of [
  x=>x.domains[1].id=x.domains[0].id,
  x=>x.leaves[1].id=x.leaves[0].id,
  x=>x.leaves[0].domainId='absent',
  x=>x.leaves[0].id=legacy.capabilities[0].id,
  x=>x.leaves[0].definition=' ',
  x=>x.leaves[0].excludes=[],
  x=>x.legacyLinks.pop(),
  x=>x.legacyLinks[1].legacyCapabilityId=x.legacyLinks[0].legacyCapabilityId,
  x=>x.legacyLinks[0].leafIds=['missing'],
  x=>x.legacyLinks[0].leafIds=[x.leaves[0].id,x.leaves[0].id],
  x=>x.legacyLinks[0].relation='unknown',
  x=>x.legacyLinks[0].relation='equivalent',
  x=>x.legacyLinks[0].rationale=' ',
  x=>x.legacyLinks[0].supported=true,
  x=>x.legacyLinks.find(l=>l.legacyCapabilityId==='model-provider').facetIds=['missing'],
  x=>x.legacyLinks.find(l=>l.legacyCapabilityId==='model-provider').facetIds=[],
  x=>x.facets[0].id=x.leaves[0].id,
  x=>x.leaves.forEach(l=>{if(l.domainId==='memory')l.domainId='reasoning';}),
 ]) {const modified=structuredClone(v2);mutate(modified);assert.throws(()=>validateTaxonomyV2(modified,legacy));}
 const changed=structuredClone(v2);changed.leaves[0].definition+=' different';assert.throws(()=>validateFrozenTaxonomy(JSON.stringify(changed),legacyRaw),/drift/);
 const old=structuredClone(legacy);old.capabilities[0].themeId=legacy.themes[1].id;assert.throws(()=>validateFrozenTaxonomy(raw,JSON.stringify(old)),/drift/);
});
test('C303 all 21 ordered profiles retain 18 canonical rows across six themes, all unknown initially',()=>{
 const profiles=buildCanonicalProfiles(catalog,legacy);
 assert.equal(profiles.size,21);
 assert.equal([...profiles.values()].reduce((n,p)=>n+p.totalCapabilities,0),378);
 for(const a of catalog.agents){
  const profile=profiles.get(a.id);
  assert.deepEqual(profile.groups.map(g=>g.theme),legacy.themes);
  assert.deepEqual(profile.groups.flatMap(g=>g.rows.map(r=>r.targetId)),legacy.capabilities.map(c=>c.id));
  for(const g of profile.groups) assert(g.rows.every(r=>r.agentId===a.id&&r.assessment==='unverified'&&r.targetKind==='legacy'&&r.reason));
 }
 const broken=structuredClone(catalog);broken.agents.pop();assert.throws(()=>buildCanonicalProfiles(broken,legacy));
});
test('C303 typed discovery joins and legacy mapping/workflow foreign keys unchanged; no positive evidence inferred',()=>{
 const index=buildTaxonomyIndex(v2);
 assert.equal(index.targets.size,57);assert.equal(index.links.size,18);assert.equal(index.domains.size,12);
 assert.notEqual(capabilityTargetKey('legacy','model-provider'),capabilityTargetKey('facet','model-provider'));
 assert.equal(index.links.get(capabilityTargetKey('legacy','model-provider')).facetIds[0],'platform-model-provider');
 assert.equal(index.targets.get(capabilityTargetKey('facet','platform-model-provider')).kind,'facet');
 assert([...index.targets.values()].every(v=>!('assessment' in v)&&!('support' in v)));
 const ids=new Set(legacy.capabilities.map(c=>c.id));
 const releases=new Set(JSON.parse(read('releases')).entries.map(e=>e.id));
 const changes=new Map(JSON.parse(read('changes')).changes.map(c=>[c.id,c]));
 assert(JSON.parse(read('mappings')).mappings.every(m=>ids.has(m.capabilityId)&&changes.has(m.changeId)&&releases.has(changes.get(m.changeId).releaseId)));
 const workflows=JSON.parse(read('workflows')).workflows;assert.equal(workflows.length,5);
 assert(workflows.every(w=>w.requiredCapabilityIds.every(id=>ids.has(id))));
 const stepData=JSON.parse(read('workflow-steps'));const workflowIds=new Set(workflows.map(w=>w.id));
 assert(stepData.steps.every(s=>workflowIds.has(s.workflowId)));
});
