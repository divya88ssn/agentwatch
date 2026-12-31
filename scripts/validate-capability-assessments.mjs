import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { frozenControlLens,validateControlLens,validateControlRecord } from './validate-controllability-lens.mjs';

const root = new URL('../', import.meta.url);
const json = path => JSON.parse(readFileSync(new URL(path, root), 'utf8'));
const defs = json('docs/engineering/phase3-capability-atlas/contracts/c304-v1.schema.json').$defs;
const check = (condition, message) => { if (!condition) throw new Error(message); };
const own = (obj, key) => Object.hasOwn(obj, key);
const stable = value => JSON.stringify(value);
const normalized = text => text.trim().normalize('NFC');
const idPattern = /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,199}$/;
const scopeFields = ['product','version','plan','platform','geography','deployment'];
const uniqueSorted = values => [...new Set(values)].sort();
const substantive = r => r.assertion !== 'unknown';

// Only the constructs used by the frozen assessment shape are interpreted here.
// Strict semantic checks below supplement (never mutate) the frozen shape.
function shape(value, schema, path) {
  if (schema.$ref) return shape(value, defs[schema.$ref.split('/').at(-1)], path);
  if (schema.anyOf) {
    check(schema.anyOf.some(s => { try { shape(value,s,path); return true; } catch { return false; } }), 'Invalid '+path);
    return;
  }
  if (own(schema,'const')) check(value===schema.const,'Invalid '+path);
  if (schema.type==='object') {
    check(value!==null && typeof value==='object' && !Array.isArray(value),'Invalid '+path);
    for (const key of schema.required??[]) check(own(value,key),'Missing '+path+'.'+key);
    for (const key of Object.keys(value)) {
      check(own(schema.properties,key),'Unknown field '+path+'.'+key);
      shape(value[key],schema.properties[key],path+'.'+key);
    }
    for (const [key,required] of Object.entries(schema.dependentRequired??{})) {
      if (own(value,key)) for (const dep of required) check(own(value,dep),'Missing paired '+path+'.'+dep);
    }
  } else if (schema.type==='array') {
    check(Array.isArray(value),'Invalid '+path);
    check(value.length <= (path==='dataset.records'?100000:256),'Excessive '+path);
    value.forEach((item,i)=>shape(item,schema.items,path+'['+i+']'));
  } else if (schema.type==='string') {
    check(typeof value==='string' && value.trim()===value && value.length>0 && value.length<=8192 && !/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(value),'Invalid text '+path);
    if (schema.enum) check(schema.enum.includes(value),'Invalid enum '+path);
    if (schema.pattern) check(new RegExp(schema.pattern).test(value),'Invalid date shape '+path);
  } else if (schema.type==='null') check(value===null,'Invalid '+path);
}
function id(value, path) { check(idPattern.test(value),'Malformed ID '+path); }
export function timestamp(value, path) {
  if (value===null) return null;
  const parts=/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,3})?(Z|[+-]\d{2}:\d{2}))?$/.exec(value);
  check(parts,'Invalid ISO date '+path);
  const [,year,month,day,hour,minute,second,zone]=parts;
  const calendar = new Date(year+'-'+month+'-'+day+'T00:00:00Z');
  check(Number.isFinite(calendar.getTime()) && calendar.toISOString().slice(0,10)===year+'-'+month+'-'+day,'Invalid calendar date '+path);
  if(hour!==undefined) {
    check(+hour<24 && +minute<60 && +second<60,'Invalid ISO time '+path);
    if(zone!=='Z') check(+zone.slice(1,3)<=23 && +zone.slice(4,6)<60,'Invalid ISO offset '+path);
  }
  const ms=Date.parse(value);
  check(Number.isFinite(ms),'Invalid ISO date '+path);
  return ms;
}
function urlValue(value) {
  // WHATWG standalone parsing repairs https:host and https:/host, while a
  // browser resolving those strings against an HTTPS app base can treat them
  // as same-origin paths. Require an explicit nonempty HTTPS authority first.
  check(/^https:\/\/[^/?#@\\\s\x00-\x1f\x7f]+(?:[/?#]|$)/i.test(value) &&
    !/[\x00-\x1f\x7f\\\s]/.test(value),'Unsafe absolute HTTPS URL '+value);
  let url;
  try { url = new URL(value); } catch { throw new Error('Malformed URL '+value); }
  check(url.protocol==='https:' && !url.username && !url.password && !url.port &&
    !/[\s\\]/.test(value) && !/%(?:2f|5c|2e)/i.test(url.pathname), 'Unsafe URL '+value);
  return url;
}
export function urlKey(value) {
  const url=urlValue(value); url.hash='';
  url.pathname=url.pathname.replace(/\/$/,'')||'/';
  return url.href;
}
const scopes = scope => [...scopeFields.map(k=>scope[k]===null?null:normalized(scope[k])),uniqueSorted(scope.prerequisites.map(normalized)),uniqueSorted(scope.permissions.map(normalized))];
const pathIdentity = r=>stable([r.agentId,r.targetKind,r.targetId,r.pathKey,scopes(r.scope),r.controlProbeId??null,r.controlAction??null]);
const refKey = ref=>stable([ref.sourceId,urlKey(ref.url),ref.kind,ref.releaseId??null,ref.changeId??null,ref.observationId??null,ref.testArtifact??null,ref.locator?normalized(ref.locator):null,new URL(ref.url).hash]);
const assertionKey = r=>stable([pathIdentity(r),r.mode,r.assertion,r.evidenceState,uniqueSorted(r.evidenceRefs.map(refKey))]);
const bareSource = source => new URL(source.url).pathname==='/' || /(?:\bresearch\b|customer story|case study)/i.test(source.label);
// Explicitly product-scoped collection roots, pinned to registered URL and ID.
// Generic provider collections do NOT grant access to descendant articles.
const productCollections = new Map([
  ['hermes-docs','https://hermesagent.com/docs'],
  ['openclaw-notes','https://docs.openclaw.ai/releases'],
  ['grok-bot-changelog','https://grok.com/product/bot/changelog'],
  ['poke-notes','https://poke.com/docs/release-notes'],
  ['lindy-notes','https://www.lindy.ai/changelog'],
  ['hermes-github','https://github.com/NousResearch/hermes-agent/releases'],
  ['openclaw-github','https://github.com/openclaw/openclaw/releases'],
  ['nod-github','https://github.com/n8n-io/nod/releases'],
  ['khoj-github','https://github.com/khoj-ai/khoj/releases'],
  ['open-interpreter-github','https://github.com/openinterpreter/openinterpreter/releases'],
  ['nanoclaw-github','https://github.com/nanocoai/nanoclaw/releases']
]);
export function registeredPage(ref, source) {
  const page=urlValue(ref.url), registered=urlValue(source.url);
  if (urlKey(ref.url)===urlKey(source.url)) return true;
  // Official catalogue documentation / changelog collections may have child pages.
  // A generic homepage or blog index does not silently authorize arbitrary site content.
  const prefix=registered.pathname.replace(/\/$/,'')+'/';
  return productCollections.get(source.id)===source.url && page.origin===registered.origin &&
    !registered.search && page.pathname.startsWith(prefix) && !page.search;
}
export function loadAssessmentContext() {
  return {catalog:json('data/catalog.json'),legacy:json('data/capabilities.json'),taxonomy:json('data/capability-taxonomy-v2.json'),
    lens:frozenControlLens(),releases:json('data/releases.json'),changes:json('data/changes.json'),mappings:json('data/mappings.json'),market:json('data/market-coverage.json')};
}
export function validateAssessments(dataset, context=loadAssessmentContext()) {
  shape(dataset,defs.assessmentDataset,'dataset');
  const agents=new Map(context.catalog.agents.map(a=>[a.id,a]));
  const targets=new Map([['legacy',context.legacy.capabilities],['v2-leaf',context.taxonomy.leaves],['facet',context.taxonomy.facets]].map(([kind,rows])=>[kind,new Set(rows.map(r=>r.id))]));
  const probes=validateControlLens(context.lens??frozenControlLens(),context.legacy,context.taxonomy);
  const releases=new Map(context.releases.entries.map(r=>[r.id,r]));
  const changes=new Map(context.changes.changes.map(c=>[c.id,c]));
  const observations=new Map(context.market.agents.flatMap(a=>a.observations.map(o=>[o.id,{...o,agentId:a.agentId}])));
  const byId=new Map(), assertions=new Set();
  for(const r of dataset.records) {
    const p='assessment '+r.id;
    for(const key of ['id','agentId','targetId','pathKey','controlProbeId']) if(own(r,key)) id(r[key],p+' '+key);
    check(!byId.has(r.id),'Duplicate assessment ID '+r.id); byId.set(r.id,r);
    check(agents.has(r.agentId),'Unknown agent '+p);
    const agent=agents.get(r.agentId);
    check(targets.get(r.targetKind)?.has(r.targetId),'Unknown/mismatched typed target '+p);
    validateControlRecord(r,probes);
    check(r.scope.product===agent.name || r.scope.product===agent.id,'Scope product must be exact catalog identity '+p);
    for(const list of [r.scope.prerequisites,r.scope.permissions,r.limitations]) check(uniqueSorted(list.map(normalized)).length===list.length,'Duplicate scope or limitation entry '+p);
    for(const k of ['pathTitle','reviewRef']) check(r[k].length<=512,'Excessive '+k+' '+p);
    for(const k of scopeFields) check(r.scope[k]===null || r.scope[k].length<=512,'Excessive scope '+k+' '+p);
    const checked=timestamp(r.checkedAt,p+' checkedAt'), published=timestamp(r.sourcePublishedAt,p+' sourcePublishedAt'), event=timestamp(r.observedEventDate,p+' observedEventDate');
    check(published===null || published<=checked,'Source published after check '+p);
    check(event===null || event<=checked || r.lifecycle==='planned','Event after check '+p);
    check(r.mode!=='unverified'||r.assertion==='unknown','Unverified cannot assert support/unsupported '+p);
    check(r.assertion!=='unknown'||r.mode==='unverified','Unknown requires unverified mode '+p);
    check(r.evidenceState!=='unknown'||r.assertion==='unknown','Unknown evidence cannot assert support '+p);
    check(r.mode!=='unsupported'||r.assertion==='negative','Unsupported requires scoped negative assertion '+p);
    check(r.assertion!=='negative'||r.mode==='unsupported','Negative requires unsupported mode '+p);
    check(r.evidenceState!=='reproducibly-tested'||r.evidenceRefs.some(ref=>ref.kind==='reproducible-test'&&ref.testArtifact),'Tested requires reviewable artifact '+p);
    check(r.evidenceState!=='reproducibly-tested','Phase 3 documentary records cannot claim runtime test '+p);
    check(!substantive(r)||r.evidenceRefs.length>0,'Material assertion requires source evidence '+p);
    check(r.mode!=='unsupported'||['documented-direct','documented-conditional'].includes(r.evidenceState),'Unsupported requires scoped authoritative negative evidence '+p);
    let independentDocumentary=0;
    const refs=new Set();
    for(const ref of r.evidenceRefs) {
      for(const key of ['sourceId','releaseId','changeId','observationId']) if(own(ref,key)) id(ref[key],p+' '+key);
      const key=refKey(ref); check(!refs.has(key),'Duplicate evidence ref '+p); refs.add(key);
      const source=agent.sources.find(s=>s.id===ref.sourceId);
      check(source,'Unknown or cross-agent source '+p);
      check(ref.kind!=='reproducible-test'||ref.testArtifact,'Tested source requires reviewable artifact '+p);
      check(ref.kind!=='reproducible-test'&&!own(ref,'testArtifact'),'Phase 3 documentary evidence cannot claim runtime test '+p);
      const release=ref.releaseId?releases.get(ref.releaseId):null;
      const change=ref.changeId?changes.get(ref.changeId):null;
      const observation=ref.observationId?observations.get(ref.observationId):null;
      if (ref.releaseId) {
        check(release&&release.agentId===r.agentId&&release.sourceId===source.id&&urlKey(release.url)===urlKey(ref.url),'Mismatched release agent/source/URL '+p);
        check(ref.kind==='official-release','Release reference must be official-release '+p);
        check(timestamp(release.date,p+' linked release date')<=checked,'Linked release postdates check '+p);
      }
      if (ref.changeId) {
        check(change && release && change.releaseId===release.id && urlKey(change.sourceUrl)===urlKey(ref.url),'Mismatched change lineage/URL '+p);
        check(r.targetKind==='legacy' && context.mappings.mappings.some(m=>m.changeId===change.id&&m.capabilityId===r.targetId),'Mismatched change target; crosswalk not evidence '+p);
      }
      if (ref.observationId) {
        check(observation&&observation.agentId===r.agentId&&urlKey(observation.sourceUrl)===urlKey(ref.url),'Mismatched observation agent/URL '+p);
        check(ref.kind==='official-doc'&&!release&&!change&&r.targetKind==='legacy'&&observation.capabilityId===r.targetId,'Mismatched observation kind/target; crosswalk not evidence '+p);
        check(timestamp(observation.checkedAt,p+' linked observation date')<=checked,'Linked observation postdates check '+p);
      }
      check(registeredPage(ref,source) || Boolean(release&&urlKey(ref.url)===urlKey(release.url)),'Unregistered source URL '+p);
      // Existing release/change/observation IDs are contextual lineage, not automatic support.
      // Precise independently located documentary evidence is mandatory even for native/direct or negative.
      if (!bareSource(source) && ref.locator && !release && !change && !observation) independentDocumentary++;
      if (release && ref.locator && !change && !observation && !bareSource(source)) independentDocumentary++;
    }
    check(!substantive(r)||independentDocumentary>0,'Material assertion needs independently located official evidence; historical mapping/marketing alone is insufficient '+p);
    const key=assertionKey(r); check(!assertions.has(key),'Duplicate scoped assertion '+p); assertions.add(key);
    if(own(r,'supersedes')) {
      check(new Set(r.supersedes).size===r.supersedes.length,'Duplicate supersession '+p);
      r.supersedes.forEach(x=>id(x,p+' supersedes'));
    }
  }
  // Scope and check date alone are insufficient: a copied positive record must
  // not be relabelled into a withdrawal or another mode. Require new documentary
  // provenance or a changed evidence rationale and distinct review disposition.
  // Semantic verification of that evidence remains mandatory.
  const normalizedNote = note => normalized(note).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  // A copied generic rationale with only the required probe/action header is
  // still inherited evidence, not a separate action-specific review.
  const genericNotes=new Set(dataset.records.filter(r=>!r.controlProbeId&&substantive(r)).map(r=>stable([r.agentId,normalizedNote(r.evidenceNote)])));
  for(const r of dataset.records.filter(r=>r.controlProbeId&&substantive(r))){
    const prefix='Probe '+r.controlProbeId+'/'+r.controlAction+': ';
    check(!genericNotes.has(stable([r.agentId,normalizedNote(r.evidenceNote.slice(prefix.length))])),
      'Control assertion cannot copy a generic capability evidence note '+r.id);
  }
  const newer = (a,b) => a!==null && b!==null && timestamp(a,'correction date')>timestamp(b,'prior date');
  const independentKeys = r => r.evidenceRefs.filter(ref=>ref.locator&&!ref.changeId&&!ref.observationId&&!bareSource(agents.get(r.agentId).sources.find(source=>source.id===ref.sourceId))).map(refKey);
  for(const r of dataset.records) for(const oldId of r.supersedes??[]) {
    const old=byId.get(oldId);
    check(old&&old!==r,'Dangling/self supersession '+r.id);
    check(pathIdentity(old)===pathIdentity(r),'Cross-target/path/scope supersession '+r.id);
    check(timestamp(r.checkedAt,r.id)>=timestamp(old.checkedAt,old.id),'Stale supersession '+r.id);
    check(substantive(r)&&['documented-direct','documented-conditional'].includes(r.evidenceState)&&r.evidenceRefs.length>0,'Supersession requires authoritative documentary evidence '+r.id);
    const oldKeys=new Set(independentKeys(old));
    const changedSource=independentKeys(r).some(key=>!oldKeys.has(key));
    const newerEvidence=newer(r.sourcePublishedAt,old.sourcePublishedAt)||newer(r.observedEventDate,old.observedEventDate);
    const changedNote=normalizedNote(r.evidenceNote)!==normalizedNote(old.evidenceNote);
    const changedReview=normalized(r.reviewRef)!==normalized(old.reviewRef);
    check(changedNote&&(changedSource||newerEvidence||changedReview),
      'Supersession requires new applicable evidence or explicitly reviewed correction provenance '+r.id);
  }
  // Iterative topological traversal bounds stack use on hostile long chains.
  const incoming=new Map(dataset.records.map(r=>[r.id,0]));
  for(const r of dataset.records) for(const old of r.supersedes??[]) incoming.set(old,incoming.get(old)+1);
  const queue=[...incoming].filter(([,n])=>n===0).map(([k])=>k);
  for(let i=0;i<queue.length;i++) for(const old of byId.get(queue[i]).supersedes??[]) {
    incoming.set(old,incoming.get(old)-1); if(incoming.get(old)===0) queue.push(old);
  }
  check(queue.length===byId.size,'Cyclic supersession');
  return {records:byId.size};
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  try { console.log('Capability assessment validation passed:',validateAssessments(json('data/capability-assessments.json'))); }
  catch(error) {console.error(error.message);process.exitCode=1;}
}
