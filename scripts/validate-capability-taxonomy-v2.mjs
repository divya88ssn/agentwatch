import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const pins = {
  legacy: '35fc4b0c07f2962c148ed3171ef8a45e66a9e55ff83885baf5e71c8557e88edb',
  v2: 'e29fa28a60cdc93f45f2dd095f3110e2ee717357556ad0c056e949c25436cd56'
};
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const assert = (ok, message) => { if (!ok) throw new Error(message); };
const id = x => typeof x === 'string' && /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(x);
const str = x => typeof x === 'string' && x.trim().length > 0;
const plain = x => x && typeof x === 'object' && !Array.isArray(x);
function fields(obj, required, optional = []) {
  assert(plain(obj) && required.every(k => Object.hasOwn(obj,k)) &&
    Object.keys(obj).every(k => required.includes(k) || optional.includes(k)), 'Invalid schema fields');
}
function inventory(rows, label, count, seen) {
  assert(Array.isArray(rows) && rows.length === count, 'Invalid '+label+' count');
  for (const r of rows) {
    assert(plain(r) && id(r.id) && !seen.has(r.id), 'Invalid/duplicate/colliding '+label+' ID');
    seen.add(r.id);
  }
  return new Set(rows.map(r => r.id));
}
function refs(xs, known, label) {
  assert(Array.isArray(xs) && new Set(xs).size === xs.length && xs.every(x=>id(x)&&known.has(x)), 'Invalid/duplicate '+label+' references');
}
export function validateTaxonomyV2(v2, legacy) {
  fields(legacy,['schemaVersion','themes','capabilities']);
  fields(v2,['schemaVersion','domains','leaves','legacyLinks','facets']);
  assert(legacy.schemaVersion===1 && v2.schemaVersion===1,'Invalid taxonomy schema version');
  const seen=new Set();
  const themes=inventory(legacy.themes,'theme',6,seen);
  const legacyIds=inventory(legacy.capabilities,'legacy capability',18,seen);
  for(const t of legacy.themes) {fields(t,['id','name','description']);assert(str(t.name)&&str(t.description),'Invalid theme definition');}
  for(const c of legacy.capabilities) {fields(c,['id','themeId','name','description']);assert(themes.has(c.themeId)&&str(c.name)&&str(c.description),'Invalid legacy capability definition or theme');}
  assert([...themes].every(t=>legacy.capabilities.some(c=>c.themeId===t)),'Orphan legacy theme');
  // Domain and theme namespaces intentionally share slugs such as automation/execution.
  // The approved domain namespace is separate from theme identifiers, but target IDs must not collide.
  const targetIds=new Set(legacyIds);
  const domains=inventory(v2.domains,'domain',12,targetIds);
  const leaves=inventory(v2.leaves,'leaf',56,targetIds);
  const facets=inventory(v2.facets,'facet',1,targetIds);
  for(const d of [...v2.domains,...v2.facets]) {fields(d,['id','name','description']);assert(str(d.name)&&str(d.description),'Invalid domain/facet definition');}
  for(const l of v2.leaves) {
    fields(l,['id','domainId','name','definition','excludes']);
    assert(domains.has(l.domainId)&&str(l.name)&&str(l.definition)&&Array.isArray(l.excludes)&&l.excludes.length&&l.excludes.every(str)&&new Set(l.excludes).size===l.excludes.length,'Invalid leaf definition or owner');
  }
  assert([...domains].every(d=>v2.leaves.some(l=>l.domainId===d)),'Orphan domain');
  assert(facets.has('platform-model-provider'),'Missing model-provider facet');
  assert(Array.isArray(v2.legacyLinks)&&v2.legacyLinks.length===legacyIds.size,'Invalid crosswalk count');
  const mapped=new Set();
  for(const l of v2.legacyLinks) {
    fields(l,['legacyCapabilityId','leafIds','relation','rationale'],['facetIds']);
    assert(legacyIds.has(l.legacyCapabilityId)&&!mapped.has(l.legacyCapabilityId),'Unknown/duplicate legacy crosswalk ID');
    mapped.add(l.legacyCapabilityId);
    refs(l.leafIds,leaves,'leaf');
    const fr=l.facetIds??[];
    if(Object.hasOwn(l,'facetIds')) refs(l.facetIds,facets,'facet');
    assert(['broader','related','equivalent','facet','retained'].includes(l.relation),'Invalid crosswalk relation');
    assert(str(l.rationale)&&l.rationale.includes('No evidence or support transfers'),'Missing explicit non-transfer rationale');
    assert(l.relation==='facet'?fr.length>0:fr.length===0,'Invalid facet link');
    if(l.relation==='equivalent') assert(l.leafIds.length===1,'Equivalent requires one leaf');
    if(l.relation==='broader'||l.relation==='related') assert(l.leafIds.length>0,'Relation requires leaf reference');
    if(l.relation==='retained') assert(l.leafIds.length===0,'Retained link must not claim leaf relation');
  }
  const model=v2.legacyLinks.find(x=>x.legacyCapabilityId==='model-provider');
  assert(model?.relation==='facet'&&model.facetIds?.includes('platform-model-provider'),'Missing explicit legacy model-provider facet relationship');
  return {domains:domains.size,leaves:leaves.size,legacy:legacyIds.size,facets:facets.size};
}
export function validateFrozenTaxonomy(v2Bytes, legacyBytes) {
  const result=validateTaxonomyV2(JSON.parse(v2Bytes),JSON.parse(legacyBytes));
  assert(sha(legacyBytes)===pins.legacy,'Frozen legacy taxonomy drift; requires reviewed contract revision');
  assert(sha(v2Bytes)===pins.v2,'Frozen v2 taxonomy drift; requires reviewed contract revision');
  return result;
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  try {
    const result=validateFrozenTaxonomy(readFileSync(new URL('../data/capability-taxonomy-v2.json',import.meta.url)),readFileSync(new URL('../data/capabilities.json',import.meta.url)));
    console.log('Validated frozen Phase 3 taxonomy:', JSON.stringify(result));
  } catch(error) { console.error(error.message); process.exitCode=1; }
}
