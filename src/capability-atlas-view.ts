// C311 presentation only: no taxonomy or evidence inference.
import { IMPLEMENTATION_MODES } from './capability-assessment-contract';
import type { AssessmentRecord, CoverageCell, EvidenceState, ImplementationMode, Lifecycle } from './capability-assessment-contract';
import { groupAssessmentModes, projectCanonicalProfiles, selectCapabilityAssessment } from './capability-assessment';
import type { AssessedPath, CapabilityAssessment, ScopeSelection, ModeDetail, SelectionOptions } from './capability-assessment';
import type { TaxonomyV2 } from './capability-profile';
import type { Catalog, CapabilitiesDataset } from './types';
import {buildCapabilityEvidenceDetail} from './capability-evidence-detail';
import type {EvidenceDetailContext,RecordEvidenceDetail} from './capability-evidence-detail';

export type EvidenceAgePolicy={asOf:string;maxAgeDays:7|30|90};
export const AGE_DISPLAY_CUTOFFS=[7,30,90] as const;
export type AtlasFilters = {mode:'all'|ImplementationMode;evidence:'all'|EvidenceState;lifecycle:'all'|Lifecycle;scopeField:'deployment'|'platform'|'plan'|'version'|'geography';scopeValue:string;agePolicy?:EvidenceAgePolicy};
export const defaultAtlasFilters:AtlasFilters={mode:'all',evidence:'all',lifecycle:'all',scopeField:'deployment',scopeValue:''};
export const modeLabel:Record<ImplementationMode,string>={native:'Native',configurable:'Configurable','integration-dependent':'Integration-dependent','custom-build-required':'Custom-build required',unsupported:'Explicitly unsupported',unverified:'Unverified'};
export const evidenceLabel:Record<EvidenceState,string>={'documented-direct':'Documented direct','documented-conditional':'Documented conditional','analyst-inferred':'Analyst inferred','reproducibly-tested':'Reproducibly tested',unknown:'Unknown'};
export const lifecycleLabel:Record<Lifecycle,string>={released:'Released','beta-preview':'Beta / preview',planned:'Planned','removed-withdrawn':'Removed / withdrawn',unknown:'Unknown'};
export const statusLabel:Record<ModeDetail['status'],string>={documented:'Documented',conditional:'Conditional',preview:'Preview',planned:'Planned — not released',withdrawn:'Withdrawn — not current',unsupported:'Explicit scoped negative',unverified:'Unverified',conflicting:'Conflicting'};
export function scopeSelection(filters:AtlasFilters):ScopeSelection|undefined{
 return filters.scopeValue?{[filters.scopeField]:filters.scopeValue}:undefined;
}
// Display-only age policy. No ambient clock in projections; the UI captures UTC
// once at selection. Default does not age-expire reviewed evidence.
export function createEvidenceAgePolicy(days:number,snapshot:string):EvidenceAgePolicy|undefined{
 if(!AGE_DISPLAY_CUTOFFS.includes(days as EvidenceAgePolicy['maxAgeDays'])||!Number.isFinite(Date.parse(snapshot)))return undefined;
 return {maxAgeDays:days as EvidenceAgePolicy['maxAgeDays'],asOf:new Date(snapshot).toISOString()};
}
export function atlasSelectionOptions(filters:AtlasFilters):SelectionOptions{
 return {scope:scopeSelection(filters),...(filters.agePolicy??{})};
}
export function agePolicyLabel(policy?:EvidenceAgePolicy):string{
 return policy?'Display cutoff: '+policy.maxAgeDays+' days · UTC snapshot '+policy.asOf+'. Older reviewed evidence flagged stale, not unsupported. No source recheck or schedule implied.':'No age cutoff (display policy only). Reviewed evidence is shown as recorded, not a current source recheck.';
}
export function visibleAgents(catalog:Pick<Catalog,'agents'>,category:string,query:string){
 return catalog.agents.filter(a=>(category==='all'||a.categoryId===category)&&[a.name,a.provider].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
}
/** An explicit agent hash is authoritative over old mounted filters.
 * Retain compatible category/search independently; clear only the exclusion. */
export function reconcileExplicitAgentFilters(catalog:Pick<Catalog,'agents'>,agentId:string|undefined,category:string,query:string){
 if(!agentId)return {category,query};
 const requested=catalog.agents.find(a=>a.id===agentId);
 if(!requested)return {category,query};
 return {category:category==='all'||requested.categoryId===category?category:'all',
   query:visibleAgents(catalog,'all',query).some(a=>a.id===agentId)?query:''};
}
/** User-driven filters may change a selection, but never leave an explicit
 * agent hash pointing at a different visible agent. Null means no route update;
 * empty agentId means the generic selector with zero matches. */
export function agentRouteForFilter(catalog:Pick<Catalog,'agents'>,explicitId:string|undefined,category:string,query:string):{kind:'agents';agentId?:string}|null{
 if(!explicitId)return null;
 const visible=visibleAgents(catalog,category,query);
 return visible.some(a=>a.id===explicitId)?null:{kind:'agents',agentId:visible[0]?.id};
}
export function selectedComparisonAgents(catalog:Pick<Catalog,'agents'>,selected:readonly string[],category:string,query:string) {
 const set=new Set(selected);return visibleAgents(catalog,category,query).filter(a=>set.has(a.id));
}
export const targetKey=(target:{targetKind:string;targetId:string})=>JSON.stringify([target.targetKind,target.targetId]);
export type AtlasTarget={targetKind:'legacy'|'v2-leaf'|'facet';targetId:string;name:string;description:string;excludes:string[]};
export type AtlasGroup={id:string;name:string;description:string;targets:AtlasTarget[]};
export function domainTargets(taxonomy:TaxonomyV2):AtlasGroup[]{
 return [...taxonomy.domains.map(domain=>({id:domain.id,name:domain.name,description:domain.description,targets:taxonomy.leaves.filter(l=>l.domainId===domain.id).map(l=>({targetKind:'v2-leaf' as const,targetId:l.id,name:l.name,description:l.definition,excludes:l.excludes}))})),
 {id:'model-provider-facet',name:'Model / provider facet',description:'Separate facet, not a thirteenth domain.',targets:taxonomy.facets.map(f=>({targetKind:'facet' as const,targetId:f.id,name:f.name,description:f.description,excludes:[] as string[]}))}];
}
export function canonicalTargets(taxonomy:CapabilitiesDataset):AtlasGroup[]{
 return taxonomy.themes.map(t=>({id:t.id,name:t.name,description:t.description,targets:taxonomy.capabilities.filter(c=>c.themeId===t.id).map(c=>({targetKind:'legacy' as const,targetId:c.id,name:c.name,description:c.description,excludes:[] as string[]}))}));
}
export type PathDisplay={path:AssessedPath;detail:ModeDetail|null;records:AssessmentRecord[];reason:string};
export type AtlasModeGroup={mode:ImplementationMode;items:PathDisplay[];placeholder:string|null};
export type AtlasCell={assessment:CapabilityAssessment;groups:AtlasModeGroup[];hasMatch:boolean;coverageLabel:string};
function coverageLabel(a:CapabilityAssessment){
 const c=a.coverage;
 if(!c)return 'Outside frozen research scope — unassessed';
 if(c.status==='not-attempted')return 'Research not attempted';
 if(!c.reviewRef)return 'Not independently reviewed';
 return ({documented:'Reviewed documented coverage',partial:'Reviewed partial research',conflicting:'Conflicting evidence',unavailable:'Source unavailable','checked-no-qualifying-evidence':'Checked — no qualifying evidence'} as const)[c.status];
}
function passesRecord(r:AssessmentRecord,f:AtlasFilters){
 return (f.evidence==='all'||r.evidenceState===f.evidence)&&(f.lifecycle==='all'||r.lifecycle===f.lifecycle);
}
export function presentAssessment(assessment:CapabilityAssessment,filters:AtlasFilters):AtlasCell{
 // Group using the C306 projection: never borrow another mode's evidence/status.
 const base=groupAssessmentModes(assessment);
 const unknownFilter=(filters.evidence==='all'||filters.evidence==='unknown')&&(filters.lifecycle==='all'||filters.lifecycle==='unknown');
 const groups=base.map(group=>{
  const items:PathDisplay[]=[];
  if(filters.mode!=='all'&&filters.mode!==group.mode)return {mode:group.mode,items,placeholder:null};
  for(const projected of group.paths){
   const path=assessment.paths.find(p=>p.key===projected.key)!;
   if(group.mode==='unverified'){
    // Unknown/conflicting/stale/other-scope paths remain inspectable but never
    // qualify as current support. Their actual mode is preserved in the display.
    const inapplicable=!['not-filtered','matched'].includes(path.applicability);
    const unresolved=path.modeDetails.filter(d=>inapplicable||d.freshness!=='recorded'||d.status==='conflicting'||d.status==='unverified');
    const covered=new Set(unresolved.flatMap(d=>d.recordIds));
    for(const detail of unresolved){const records=path.active.filter(r=>detail.recordIds.includes(r.id)&&passesRecord(r,filters));if(records.length)items.push({path,detail,records,reason:detail.freshness==='stale'?'Evidence stale for this mode; not a current support claim.':detail.freshness==='source-failed'?'Source failed for this mode; not a current support claim.':path.reason});}
    const residual=[...path.active.filter(r=>!covered.has(r.id)&&(!path.modeDetails.some(d=>d.recordIds.includes(r.id))||path.status==='unverified'||inapplicable)),...path.history].filter(r=>passesRecord(r,filters));
    if(residual.length||!unresolved.length&&unknownFilter)items.push({path,detail:null,records:residual,reason:path.reason});
   }else{
    const detail=path.modeDetails.find(d=>d.mode===group.mode);
    if(!detail)continue;
    const records=path.active.filter(r=>detail.recordIds.includes(r.id)&&passesRecord(r,filters));
    if(records.length)items.push({path,detail,records,reason:projected.reason});
   }
  }
  const placeholder=group.mode==='unverified'&&unknownFilter?group.placeholder:null;
  return {mode:group.mode,items,placeholder};
 });
 return {assessment,groups,hasMatch:groups.some(g=>g.items.length||g.placeholder!==null),coverageLabel:coverageLabel(assessment)};
}
export function canonicalProfile(catalog:Pick<Catalog,'agents'>,legacy:CapabilitiesDataset,records:AssessmentRecord[],coverage:CoverageCell[],agentId:string,filters:AtlasFilters){
 return projectCanonicalProfiles(catalog,legacy,records,coverage,atlasSelectionOptions(filters)).get(agentId);
}
export function evaluateAtlasCell(records:AssessmentRecord[],coverage:CoverageCell[],agentId:string,target:AtlasTarget,filters:AtlasFilters){
 return presentAssessment(selectCapabilityAssessment(records,coverage,{agentId,targetKind:target.targetKind,targetId:target.targetId},atlasSelectionOptions(filters)),filters);
}
/** Mode counts are distinct displayed target IDs; one row can qualify in multiple
 * groups, and a known scoped path may coexist with a partial/unknown remainder. */
export const displayModeCounts=(rows:readonly {target:AtlasTarget;cell:AtlasCell}[])=>Object.fromEntries(IMPLEMENTATION_MODES.map(mode=>[mode,new Set(rows.filter(r=>r.cell.groups.some(g=>g.mode===mode&&(g.items.length||g.placeholder!==null))).map(r=>targetKey(r.target))).size])) as Record<ImplementationMode,number>;

/** Resolve exactly the C306 path and mode selected for this card via C307.
 * Never expose a raw evidence URL; only resolved same-agent source links. */
export function resolveAtlasPathRecords(context:EvidenceDetailContext,assessment:CapabilityAssessment,item:PathDisplay){
 const detail=buildCapabilityEvidenceDetail(context,assessment,assessment.query,{pathKey:item.path.key,...(item.detail?{mode:item.detail.mode}:{})});
 const result=new Map<string,RecordEvidenceDetail>();
 if(detail.state==='unresolved')return {records:result,unresolved:true,reason:detail.reason};
 const path=detail.paths[0];
 const resolved=[...path.modes.flatMap(m=>m.records),...path.plannedMetadata,...path.historicalEvidence,...path.unqualifiedMetadata];
 for(const record of resolved)if(item.records.some(r=>r.id===record.record.id))result.set(record.record.id,record);
 const unresolved=item.records.some(r=>result.get(r.id)?.resolution!=='resolved')||Boolean(item.detail&&path.modes.some(m=>m.resolution==='unresolved'));
 return {records:result,unresolved,reason:unresolved?'One or more source references could not be resolved for this exact path; no support asserted.':null};
}

/** Main-panel mode overlay: qualify exact scoped evidence before presenting a compact badge.
 * The selected mode filters badges within their domain; no taxonomy or support inference. */
export function summarizeDomainCell(records:AssessmentRecord[],coverage:CoverageCell[],agentId:string,target:AtlasTarget,filters:AtlasFilters,context:EvidenceDetailContext,annotate=false){
  const cell=evaluateAtlasCell(records,coverage,agentId,target,{...filters,mode:'all'});
  const marks=new Map<string,{mode:ImplementationMode;label:string;uncertainty?:string}>();
  for(const g of cell.groups){
   if(g.placeholder!==null)marks.set(g.mode+':'+modeLabel[g.mode],{mode:g.mode,label:modeLabel[g.mode]});
   for(const item of g.items){
    const qualification=resolveAtlasPathRecords(context,cell.assessment,item);
    const status=qualification.unresolved||item.detail?.freshness==='stale'||item.path.freshness==='stale'?'unverified':item.detail?.status??item.path.status;
    const mode=qualification.unresolved||status==='unverified'||status==='conflicting'?'unverified':g.mode;
    const label=mode==='unverified'?modeLabel.unverified:modeLabel[mode]+' · '+statusLabel[status];marks.set(mode+':'+label,{mode,label});
   }
  }
  if(annotate){
   const unknown=[...marks.values()].find(m=>m.mode==='unverified');
   if(unknown)unknown.uncertainty=uncertaintyLabel(cell.assessment,[...marks.values()].some(m=>m.mode!=='unverified'&&m.mode!=='unsupported'));
  }
  return [...marks.values()].filter(m=>filters.mode==='all'||m.mode===filters.mode);
}

/** IMO-03 display qualification only; never changes the underlying mode. */
export function uncertaintyLabel(assessment:Pick<CapabilityAssessment,'coverage'|'paths'>,knownPath:boolean){
 const c=assessment.coverage, paths=assessment.paths;
 const reason=paths.some(p=>p.status==='conflicting'||p.modeDetails.some(m=>m.status==='conflicting'))||c?.status==='conflicting'?'Conflicting evidence':
  paths.some(p=>p.freshness==='stale'||p.modeDetails.some(m=>m.freshness==='stale'))?'Stale evidence':
  paths.some(p=>p.freshness==='source-failed'||p.modeDetails.some(m=>m.freshness==='source-failed'))||c?.status==='unavailable'?'Source unavailable / incomplete':
  !c?'Outside research scope':c.status==='not-attempted'?'Not yet researched':
  c.status==='checked-no-qualifying-evidence'?'Checked, no qualifying evidence':
  c.status==='partial'?'Partial research':'Unresolved evidence';
 return knownPath?'Known path + unresolved: '+reason:reason;
}
