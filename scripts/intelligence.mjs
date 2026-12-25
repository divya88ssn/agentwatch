import { validate, readJson, isDate } from './data.mjs';

const assert = (condition, message) => { if (!condition) throw new Error(message); };
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const text = value => typeof value === 'string' && value.trim().length > 0;
const validId = value => text(value) && /^[a-zA-Z0-9_.:-]+$/.test(value);
const statuses = ['analyzed', 'partial', 'no_material_changes', 'unavailable'];
const kinds = ['added', 'improved', 'fixed', 'removed', 'security', 'other'];
const keys = (value, allowed, label) => {
  assert(object(value), label + ' must be an object');
  assert(Object.keys(value).every(k => allowed.includes(k)), label + ' has unknown fields');
};
const array = (value, label) => { assert(Array.isArray(value), label + ' must be an array'); return value; };
const requiredText = (value, fields, label) => fields.forEach(k => assert(text(value[k]), label + '.' + k + ' must be nonempty'));
const uniqueMap = (records, prop, label) => {
  const map = new Map();
  for (const record of array(records, label)) {
    assert(object(record) && validId(record[prop]), label + ' invalid ' + prop);
    assert(!map.has(record[prop]), label + ' duplicate ' + prop + ': ' + record[prop]);
    map.set(record[prop], record);
  }
  return map;
};
function schema(value, fields, label) {
  keys(value, ['schemaVersion', ...fields], label);
  assert(value.schemaVersion === 1, label + ' unsupported schema');
}
const canonical = value => Array.isArray(value) ? value.map(canonical) : object(value) ? Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])])) : value;
const equal = (a,b) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
const sortId = (a,b) => a.id.localeCompare(b.id);
const sortRelease = (a,b) => a.releaseId.localeCompare(b.releaseId);
const sortMapping = (a,b) => a.changeId.localeCompare(b.changeId) || a.capabilityId.localeCompare(b.capabilityId);
function verifySource(record, release, label) {
  assert(record.sourceUrl === release.url, label + ' sourceUrl must equal registered release URL: ' + release.id);
}
export async function loadIntelligence(paths = {}) {
  const [catalog, releases, changes, capabilities, workflows, mappings] = await Promise.all([
    readJson(paths.catalog ?? 'data/catalog.json'), readJson(paths.releases ?? 'data/releases.json'),
    readJson(paths.changes ?? 'data/changes.json'), readJson(paths.capabilities ?? 'data/capabilities.json'),
    readJson(paths.workflows ?? 'data/workflows.json'), readJson(paths.mappings ?? 'data/mappings.json')
  ]);
  return {catalog, releases, changes, capabilities, workflows, mappings};
}

export function validateIntelligence({catalog, releases, changes, capabilities, workflows, mappings}) {
  validate(catalog, releases);
  const releaseIndex = new Map(releases.entries.map(r => [r.id,r]));
  schema(capabilities, ['themes','capabilities'], 'Capabilities');
  const themes = uniqueMap(capabilities.themes, 'id', 'Themes');
  for (const theme of themes.values()) {
    keys(theme,['id','name','description'],'Theme'); requiredText(theme,['name','description'],'Theme');
  }
  const caps = uniqueMap(capabilities.capabilities,'id','Capabilities');
  for (const cap of caps.values()) {
    keys(cap,['id','themeId','name','description'],'Capability');
    requiredText(cap,['themeId','name','description'],'Capability');
    assert(themes.has(cap.themeId),'Unknown capability theme '+cap.themeId);
  }
  schema(workflows,['workflows'],'Workflows');
  for (const flow of uniqueMap(workflows.workflows,'id','Workflows').values()) {
    keys(flow,['id','name','description','requiredCapabilityIds','limitations'],'Workflow');
    requiredText(flow,['name','description','limitations'],'Workflow');
    const ids = array(flow.requiredCapabilityIds,'Workflow requiredCapabilityIds');
    assert(ids.length > 0 && new Set(ids).size === ids.length, 'Workflow needs unique requirements');
    ids.forEach(id => assert(caps.has(id),'Unknown workflow capability '+id));
  }
  schema(changes,['releaseAnalyses','changes'],'Changes');
  const analyses = uniqueMap(changes.releaseAnalyses,'releaseId','Release analyses');
  for (const a of analyses.values()) {
    keys(a,['releaseId','status','summary','checkedAt','sourceUrl','sourceFingerprint'],'Release analysis');
    requiredText(a,['summary','sourceUrl'],'Release analysis');
    assert(statuses.includes(a.status),'Unknown analysis status '+a.status);
    const release = releaseIndex.get(a.releaseId);
    assert(release,'Unknown release '+a.releaseId);
    verifySource(a,release,'Release analysis');
    assert(isDate(a.checkedAt) && (release.status === 'planned' || a.checkedAt >= release.date),'Invalid analysis date '+a.releaseId);
    if (a.sourceFingerprint !== undefined)
      assert(typeof a.sourceFingerprint === 'string' && /^sha256:[0-9a-f]{64}$/.test(a.sourceFingerprint),'Malformed source fingerprint '+a.releaseId);
  }
  const featureIndex = uniqueMap(changes.changes,'id','Feature changes');
  for(const change of featureIndex.values()) {
    keys(change,['id','releaseId','title','summary','kind','sourceUrl','evidenceNote'],'Feature change');
    requiredText(change,['releaseId','title','summary','sourceUrl','evidenceNote'],'Feature change');
    assert(kinds.includes(change.kind),'Unknown change kind '+change.kind);
    const release = releaseIndex.get(change.releaseId), a = analyses.get(change.releaseId);
    assert(release && a,'Feature change must have release and analysis '+change.id);
    assert(['analyzed','partial'].includes(a.status),'Feature changes not allowed for '+a.status+': '+change.id);
    verifySource(change, release, 'Feature change');
  }
  for(const a of analyses.values()) {
    if (a.status === 'analyzed') assert(changes.changes.some(c=>c.releaseId===a.releaseId),'Analyzed release has no changes: use no_material_changes if warranted '+a.releaseId);
  }
  schema(mappings,['mappings'],'Mappings');
  const mappedPairs = new Set();
  for(const m of array(mappings.mappings,'Mappings')) {
    keys(m,['changeId','capabilityId','relevance','rationale'],'Mapping');
    requiredText(m,['changeId','capabilityId','rationale'],'Mapping');
    assert(featureIndex.has(m.changeId),'Unknown mapped feature '+m.changeId);
    assert(caps.has(m.capabilityId),'Unknown mapped capability '+m.capabilityId);
    assert(['direct','inferred'].includes(m.relevance),'Invalid mapping relevance');
    const k = m.changeId + '|' + m.capabilityId;
    assert(!mappedPairs.has(k),'Duplicate mapping '+k); mappedPairs.add(k);
  }
  return {analyses, features:featureIndex, caps};
}

// A scoped batch contains complete replacement records for its listed releases only.
// Known good prior evidence is never silently deleted/reclassified.
export function applyIntelligence(previous,batch) {
  validateIntelligence(previous);
  schema(batch,['releaseAnalyses','changes','mappings','reviewedReleaseIds'],'Batch');
  const reviewed = new Set(array(batch.reviewedReleaseIds ?? [],'Reviewed release IDs'));
  assert(reviewed.size === (batch.reviewedReleaseIds ?? []).length,'Duplicate reviewed release ID');
  const candidates = { ...previous,
    changes:{schemaVersion:1,releaseAnalyses:batch.releaseAnalyses,changes:batch.changes},
    mappings:{schemaVersion:1,mappings:batch.mappings}
  };
  validateIntelligence(candidates);
  const incomingIds = new Set(batch.releaseAnalyses.map(a=>a.releaseId));
  reviewed.forEach(id=>assert(incomingIds.has(id),'Review must refer to a batch release '+id));
  const accepted = new Set(), preserved = [];
  for(const a of batch.releaseAnalyses) {
    const old = previous.changes.releaseAnalyses.find(p=>p.releaseId===a.releaseId);
    if (!old) { accepted.add(a.releaseId); continue; }
    assert(a.checkedAt >= old.checkedAt,'Out-of-order analysis '+a.releaseId);
    if (a.status === 'unavailable' && old.status !== 'unavailable' ||
        a.status === 'partial' && ['analyzed','no_material_changes'].includes(old.status)) {
      preserved.push(a.releaseId); continue;
    }
    const oldChanges = previous.changes.changes.filter(c=>c.releaseId===a.releaseId).sort(sortId);
    const newChanges = batch.changes.filter(c=>c.releaseId===a.releaseId).sort(sortId);
    const oldIds = new Set(oldChanges.map(c=>c.id));
    const newIds = new Set(newChanges.map(c=>c.id));
    const oldMappings = previous.mappings.mappings.filter(m=>oldIds.has(m.changeId)).sort(sortMapping);
    const newMappings = batch.mappings.filter(m=>newIds.has(m.changeId)).sort(sortMapping);
    const {checkedAt: _oldDate, ...oldFacts} = old;
    const {checkedAt: _newDate, ...newFacts} = a;
    if (!equal(oldFacts,newFacts) || !equal(oldChanges,newChanges) || !equal(oldMappings,newMappings))
      assert(reviewed.has(a.releaseId),'Changing prior findings requires explicit review: '+a.releaseId);
    accepted.add(a.releaseId);
  }
  const removedIds = new Set(previous.changes.changes.filter(c=>accepted.has(c.releaseId)).map(c=>c.id));
  const newFeatures = batch.changes.filter(c=>accepted.has(c.releaseId));
  const newIds = new Set(newFeatures.map(c=>c.id));
  const next = { ...previous,
    changes:{schemaVersion:1,
      releaseAnalyses:[...previous.changes.releaseAnalyses.filter(a=>!accepted.has(a.releaseId)), ...batch.releaseAnalyses.filter(a=>accepted.has(a.releaseId))].sort(sortRelease),
      changes:[...previous.changes.changes.filter(c=>!accepted.has(c.releaseId)),...newFeatures].sort(sortId)},
    mappings:{schemaVersion:1,mappings:[...previous.mappings.mappings.filter(m=>!removedIds.has(m.changeId)),...batch.mappings.filter(m=>newIds.has(m.changeId))].sort(sortMapping)}
  };
  validateIntelligence(next);
  return {changes:next.changes,mappings:next.mappings,preserved,accepted:[...accepted]};
}
