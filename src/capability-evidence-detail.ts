// C307: pure documentary drilldown. This module joins reviewed scoped records to
// exact provenance; it does not classify capabilities or establish source truth.
import { assessmentTargetKey, scopedPathKey } from './capability-assessment';
import type { AssessmentQuery, CapabilityAssessment, ModeDetail, AssessedPath } from './capability-assessment';
import type { AssessmentRecord, EvidenceRef, ImplementationMode } from './capability-assessment-contract';
import type { TaxonomyV2 } from './capability-profile';
import type { Catalog, Agent, Source, Dataset, Entry, ChangesDataset, FeatureChange, MappingsDataset, MarketCoverage, MarketObservation, CapabilitiesDataset } from './types';

export type EvidenceDetailContext = {
  catalog:Catalog; legacy:CapabilitiesDataset; taxonomy:TaxonomyV2;
  releases:Dataset; changes:ChangesDataset; mappings:MappingsDataset; market:MarketCoverage;
};
export type SafeSourceLink = {href:string; sourceId:string; label:string; registeredUrl:string};
export type ResolvedReference = {state:'resolved'; reference:EvidenceRef; link:SafeSourceLink; locator:string|null;
  role:'scoped-documentary'|'legacy-context';
  release:Entry|null; change:FeatureChange|null; observation:MarketObservation|null};
export type UnresolvedReference = {state:'unresolved'; reason:string; sourceId:string};
export type ReferenceDetail = ResolvedReference|UnresolvedReference;
export type RecordEvidenceDetail = {
  /** Raw record is retained for provenance; render links solely from resolved reference.link.href. */
  record:AssessmentRecord; references:ReferenceDetail[]; resolution:'resolved'|'unresolved';
  qualification:'mode-evidence'|'planned-metadata'|'historical'|'unqualified-metadata';
  /** Source metadata itself is not a certification of the reviewed claim. */
  hasIndependentDocumentaryReference:boolean;
};
export type ModeEvidenceDetail = ModeDetail & {
  resolution:'resolved'|'unresolved'; records:RecordEvidenceDetail[]; reason:string|null;
};
export type RelatedLegacyRelease = {
  relationship:'canonical-context'|'crosswalk-context';
  legacyCapabilityId:string; mapping:MappingsDataset['mappings'][number];
  release:Entry; change:FeatureChange; href:string|null;
  label:'Related legacy release/change (context only)';
};
export type RelatedLegacyDocument = {
  relationship:'canonical-context'|'crosswalk-context';
  legacyCapabilityId:string; observation:MarketObservation; href:string|null;
  label:'Legacy documentation observation (context only)';
};
export type CapabilityPathEvidenceDetail = {
  key:string; pathKey:string; scope:AssessedPath['scope']; applicability:AssessedPath['applicability'];
  status:AssessedPath['status']; freshness:AssessedPath['freshness']; lastEvidenceCheck:string|null;
  documentedCurrent:boolean; reason:string;
  modes:ModeEvidenceDetail[];
  plannedMetadata:RecordEvidenceDetail[];
  historicalEvidence:RecordEvidenceDetail[];
  unqualifiedMetadata:RecordEvidenceDetail[];
};
export type CapabilityEvidenceDetail =
  | {state:'unresolved';query:AssessmentQuery;reason:string}
  | {state:'resolved';query:AssessmentQuery;agentName:string;target:{name:string;description:string;exclusions:string[]};
      coverage:CapabilityAssessment['coverage'];unverifiedReason:string|null;paths:CapabilityPathEvidenceDetail[];
      relatedLegacyHistory:RelatedLegacyRelease[];relatedLegacyDocuments:RelatedLegacyDocument[]};

const cmp=(a:string,b:string)=>a<b?-1:a>b?1:0;
/** The original HTTPS URL is returned, not a synthesized route or sanitized redirect.
 * Diagnostics never expose an unsafe URL as a clickable link.
 */
export function safeEvidenceHref(value:string):string|null {
  // URL() accepts noncanonical scheme forms (https:host/path, https:/host/path,
  // https:///host/path), while a browser's href may resolve relative to the app.
  // Require a literal absolute HTTPS authority before parsing; never return an
  // original string that might navigate somewhere other than its validated URL.
  if(typeof value!=='string'||!/^https:\/\/[^/?#\s\\]+(?:[/?#]|$)/i.test(value)||/[\x00-\x20\x7f]/.test(value))return null;
  try {
    const url=new URL(value);
    if(url.protocol!=='https:'||url.username||url.password||url.port||/[\s\\]/.test(value)||/%(?:2f|5c|2e)/i.test(url.pathname))return null;
    return value;
  } catch {return null;}
}
function urlKey(value:string):string|null{
  if(!safeEvidenceHref(value))return null;
  const u=new URL(value);u.hash='';u.pathname=u.pathname.replace(/\/$/,'')||'/';return u.href;
}
const sameUrl=(a:string,b:string)=>urlKey(a)!==null&&urlKey(a)===urlKey(b);
// Mirror C305's bounded, explicitly product-scoped collection policy. New
// source registration/expansion requires C305 review; a provider-wide index
// is never authority to synthesize a descendant link.
const productCollections=new Map([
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
function registeredPage(url:string,source:Source){
  if(!safeEvidenceHref(url)||!safeEvidenceHref(source.url))return false;
  if(sameUrl(url,source.url))return true;
  const page=new URL(url),root=new URL(source.url);
  return productCollections.get(source.id)===source.url&&page.origin===root.origin&&!root.search&&!page.search&&page.pathname.startsWith(root.pathname.replace(/\/$/,'')+'/');
}
const bareSource=(source:Source)=>new URL(source.url).pathname==='/'||/(?:\bresearch\b|customer story|case study)/i.test(source.label);
function targetMeaning(q:AssessmentQuery,c:EvidenceDetailContext){
  if(q.targetKind==='legacy'){
    const t=c.legacy.capabilities.find(t=>t.id===q.targetId);
    return t?{name:t.name,description:t.description,exclusions:[]}:null;
  }
  if(q.targetKind==='v2-leaf'){
    const t=c.taxonomy.leaves.find(t=>t.id===q.targetId);
    return t?{name:t.name,description:t.definition,exclusions:t.excludes}:null;
  }
  if(q.targetKind==='facet'){
    const t=c.taxonomy.facets.find(t=>t.id===q.targetId);
    return t?{name:t.name,description:t.description,exclusions:[]}:null;
  }
  return null;
}
function resolveReference(record:AssessmentRecord,ref:EvidenceRef,agent:Agent,c:EvidenceDetailContext):ReferenceDetail{
  const unavailable=(reason:string):UnresolvedReference=>({state:'unresolved',sourceId:ref.sourceId,reason});
  if(record.agentId!==agent.id)return unavailable('Evidence record belongs to another agent.');
  const source=agent.sources.find(s=>s.id===ref.sourceId);
  if(!source)return unavailable('Unknown or cross-agent source ID.');
  const href=safeEvidenceHref(ref.url);
  if(!href||!safeEvidenceHref(source.url))return unavailable('Unsafe source URL.');
  if(!['official-doc','official-release'].includes(ref.kind)||ref.testArtifact)return unavailable('Phase 3 documentary evidence cannot contain runtime test claims.');
  const release=ref.releaseId?c.releases.entries.find(r=>r.id===ref.releaseId):null;
  const change=ref.changeId?c.changes.changes.find(x=>x.id===ref.changeId):null;
  const observation=ref.observationId?c.market.agents.find(x=>x.agentId===agent.id)?.observations.find(o=>o.id===ref.observationId):null;
  if(ref.releaseId&&(!release||release.agentId!==agent.id||release.sourceId!==source.id||!sameUrl(release.url,href)||ref.kind!=='official-release'||Date.parse(release.date)>Date.parse(record.checkedAt)))return unavailable('Dangling or mismatched release agent, source, URL, kind or date.');
  if(ref.changeId&&(!change||!release||change.releaseId!==release.id||!sameUrl(change.sourceUrl,href)||record.targetKind!=='legacy'||!c.mappings.mappings.some(m=>m.changeId===change.id&&m.capabilityId===record.targetId)))return unavailable('Dangling or mismatched change release, URL or canonical target.');
  if(ref.observationId&&(!observation||release||change||record.targetKind!=='legacy'||observation.capabilityId!==record.targetId||ref.kind!=='official-doc'||!sameUrl(observation.sourceUrl,href)||Date.parse(observation.checkedAt)>Date.parse(record.checkedAt)))return unavailable('Dangling or mismatched observation agent, target, URL, kind or date.');
  if(!registeredPage(href,source)&&!(release&&sameUrl(release.url,href)))return unavailable('URL not authorized by exact source or attributed release.');
  const role=change||observation||!ref.locator?.trim()||bareSource(source)?'legacy-context':'scoped-documentary';
  return {state:'resolved',reference:ref,link:{href,sourceId:source.id,label:source.label,registeredUrl:source.url},
    locator:ref.locator??null,role,release:release??null,change:change??null,observation:observation??null};
}
function recordDetail(record:AssessmentRecord,qualification:RecordEvidenceDetail['qualification'],agent:Agent,c:EvidenceDetailContext):RecordEvidenceDetail{
  const references=record.evidenceRefs.map(r=>resolveReference(record,r,agent,c));
  const hasIndependentDocumentaryReference=references.some(x=>x.state==='resolved'&&x.role==='scoped-documentary');
  const material=record.assertion!=='unknown';
  const resolution=references.some(r=>r.state==='unresolved')||material&&(!hasIndependentDocumentaryReference||!record.reviewRef.trim())?'unresolved':'resolved';
  return {record,references,qualification,resolution,hasIndependentDocumentaryReference};
}
function pathDetail(path:AssessedPath,query:AssessmentQuery,agent:Agent,c:EvidenceDetailContext):CapabilityPathEvidenceDetail|null{
  const records=[...path.active,...path.history];
  // All records in a drilldown must be exactly the requested typed/action and
  // normalized path scope. Never silently include a foreign sibling.
  if(!records.length||new Set(records.map(r=>r.id)).size!==records.length||
     records.some(r=>assessmentTargetKey(r)!==assessmentTargetKey(query)||scopedPathKey(r)!==path.key||r.pathKey!==path.pathKey||
       (r.scope.product!==agent.id&&r.scope.product!==agent.name)))return null;
  const ids=new Map(path.active.map(r=>[r.id,r]));
  const selectedIds=new Set<string>();
  const modes=path.modeDetails.map((mode):ModeEvidenceDetail=>{
    const resolved:RecordEvidenceDetail[]=[];
    let invalid=new Set(mode.recordIds).size!==mode.recordIds.length||!mode.recordIds.length;
    for(const id of mode.recordIds){
      const record=ids.get(id);
      if(!record||record.mode!==mode.mode||selectedIds.has(id)||(mode.status==='planned')!==(record.lifecycle==='planned')||
         record.lifecycle==='removed-withdrawn'&&record.assertion==='positive'){invalid=true;continue;}
      selectedIds.add(id);
      resolved.push(recordDetail(record,'mode-evidence',agent,c));
    }
    const currentEligible=mode.status==='documented'&&mode.freshness==='recorded'&&['not-filtered','matched'].includes(path.applicability)&&
      resolved.every(x=>x.record.lifecycle==='released'&&x.record.assertion==='positive'&&x.record.evidenceState==='documented-direct');
    if(resolved.some(r=>r.resolution==='unresolved'))invalid=true;
    if(mode.status==='documented'&&resolved.some(x=>x.record.lifecycle!=='released'||x.record.assertion!=='positive'||x.record.evidenceState!=='documented-direct'))invalid=true;
    if(mode.documentedCurrent&&!currentEligible)invalid=true;
    return {...mode,records:resolved,resolution:invalid?'unresolved':'resolved',
      status:invalid?'unverified':mode.status,documentedCurrent:!invalid&&mode.documentedCurrent,
      reason:invalid?'Mode evidence could not be resolved exactly. No support asserted.':null};
  });
  const unresolved=modes.some(m=>m.resolution==='unresolved')||path.documentedCurrent&&!modes.some(m=>m.documentedCurrent);
  return {key:path.key,pathKey:path.pathKey,scope:records[0].scope,applicability:path.applicability,
    status:unresolved?'unverified':path.status,freshness:path.freshness,lastEvidenceCheck:path.lastEvidenceCheck,
    documentedCurrent:!unresolved&&modes.some(m=>m.documentedCurrent),
    reason:unresolved?'One or more scoped mode evidence references are unresolved.':path.reason,
    modes,
    plannedMetadata:path.active.filter(r=>r.lifecycle==='planned'&&!selectedIds.has(r.id)).map(r=>recordDetail(r,'planned-metadata',agent,c)),
    historicalEvidence:path.history.map(r=>recordDetail(r,'historical',agent,c)),
    unqualifiedMetadata:path.active.filter(r=>r.lifecycle!=='planned'&&!selectedIds.has(r.id)).map(r=>recordDetail(r,'unqualified-metadata',agent,c))};
}
function legacyContext(query:AssessmentQuery,agent:Agent,c:EvidenceDetailContext){
  const ids=query.targetKind==='legacy'?[query.targetId]:c.taxonomy.legacyLinks.filter(l=>query.targetKind==='v2-leaf'?l.leafIds.includes(query.targetId):l.facetIds?.includes(query.targetId)).map(l=>l.legacyCapabilityId);
  // Even on canonical targets, legacy history has never established a scoped
  // path or probe action. Crosswalk history stays context-only for all views.
  const relationship:RelatedLegacyRelease['relationship']=query.targetKind==='legacy'?'canonical-context':'crosswalk-context';
  const changes=new Map(c.changes.changes.map(x=>[x.id,x]));
  const releases=new Map(c.releases.entries.filter(r=>r.agentId===agent.id).map(r=>[r.id,r]));
  const relatedLegacyHistory:RelatedLegacyRelease[]=c.mappings.mappings.flatMap(mapping=>{
    if(!ids.includes(mapping.capabilityId))return [];
    const change=changes.get(mapping.changeId),release=change?releases.get(change.releaseId):null;
    if(!change||!release||!agent.sources.some(s=>s.id===release.sourceId)||!sameUrl(change.sourceUrl,release.url))return [];
    return [{relationship,legacyCapabilityId:mapping.capabilityId,mapping,release,change,href:safeEvidenceHref(change.sourceUrl),label:'Related legacy release/change (context only)' as const}];
  }).sort((a,b)=>cmp(b.release.date,a.release.date)||cmp(a.change.id,b.change.id)||cmp(a.legacyCapabilityId,b.legacyCapabilityId));
  const relatedLegacyDocuments:RelatedLegacyDocument[]=(c.market.agents.find(a=>a.agentId===agent.id)?.observations??[]).filter(o=>ids.includes(o.capabilityId)).map(observation=>({
    relationship,legacyCapabilityId:observation.capabilityId,observation,href:safeEvidenceHref(observation.sourceUrl),label:'Legacy documentation observation (context only)' as const
  })).sort((a,b)=>cmp(b.observation.checkedAt,a.observation.checkedAt)||cmp(a.observation.id,b.observation.id));
  return {relatedLegacyHistory,relatedLegacyDocuments};
}
/** Use the original C306 selection and its exact scoped key (not human title or
 * pathKey alone). Optional mode selects only its distinct record IDs. Without a
 * pathKey, show all scoped paths from that exact typed query, including unknowns.
 */
export function buildCapabilityEvidenceDetail(context:EvidenceDetailContext,assessment:CapabilityAssessment,query:AssessmentQuery,selection?:{pathKey:string;mode?:ImplementationMode}):CapabilityEvidenceDetail{
  const unresolved=(reason:string):CapabilityEvidenceDetail=>({state:'unresolved',query,reason});
  if(assessmentTargetKey(assessment.query)!==assessmentTargetKey(query)||Boolean(query.controlProbeId)!==Boolean(query.controlAction))return unresolved('Selection does not match exact agent, typed target or control context.');
  const agent=context.catalog.agents.find(a=>a.id===query.agentId),target=targetMeaning(query,context);
  if(!agent||!target)return unresolved('Unknown agent or typed target.');
  if(assessment.coverage&&assessmentTargetKey(assessment.coverage)!==assessmentTargetKey(query))return unresolved('Mismatched coverage identity.');
  const selected=selection?assessment.paths.filter(p=>p.key===selection.pathKey):assessment.paths;
  if(selection&&selected.length!==1)return unresolved('The exact scoped path key does not resolve uniquely.');
  if(new Set(selected.map(p=>p.key)).size!==selected.length)return unresolved('Duplicate scoped path key.');
  const paths:CapabilityPathEvidenceDetail[]=[];
  for(const path of selected){
    const detail=pathDetail(path,query,agent,context);
    if(!detail)return unresolved('Scoped path contains dangling or foreign records.');
    if(selection?.mode){
      const mode=detail.modes.filter(m=>m.mode===selection.mode);
      if(mode.length!==1)return unresolved('Requested mode is not a qualified mode of this exact path.');
      // Path context remains available, but highlighted status and evidence must
      // be the selected mode’s qualification, not another active mode.
      paths.push({...detail,modes:mode,status:mode[0].status,freshness:mode[0].freshness,lastEvidenceCheck:mode[0].lastEvidenceCheck,documentedCurrent:mode[0].documentedCurrent,
        reason:mode[0].reason??(mode[0].status==='planned'?'Documented plan, not released.':detail.reason)});
    }else paths.push(detail);
  }
  return {state:'resolved',query,agentName:agent.name,target,coverage:assessment.coverage,unverifiedReason:assessment.unverifiedReason,paths,...legacyContext(query,agent,context)};
}
