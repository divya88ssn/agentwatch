// TL03/TL04: additive editorial projection over accepted granular documentary evidence.
// No release/crosswalk inference, no external data retrieval, and no capability scoring.
import {assessmentTargetKey,selectCapabilityAssessment,scopedPathKey} from './capability-assessment';
import type {AssessedPath,CapabilityAssessment,ModeDetail,SelectionOptions} from './capability-assessment';
import type {AssessmentRecord,CoverageCell,CoverageStatus} from './capability-assessment-contract';
import {buildCapabilityEvidenceDetail} from './capability-evidence-detail';
import type {EvidenceDetailContext,ModeEvidenceDetail,SafeSourceLink} from './capability-evidence-detail';
import type {TaxonomyV2} from './capability-profile';
import type {Agent,Catalog} from './types';

export const LANDSCAPE_BASELINE='870e5ecefdda5b451d3e8ac2b75a31aecdfaa070';
export const LANDSCAPE_COMPOSED_FINGERPRINT='46daf63209f7ad8aab4f1dfcbfeb1023ec40be37c9c6fd1a0a1d50002a26642a';
// Runtime binds the exact parsed catalog/taxonomy and composed leaf/coverage inputs
// without shipping duplicate raw JSON. Byte pins remain an independent strict gate.
export const LANDSCAPE_RUNTIME_FINGERPRINT='c12912d2d3c9973d28d13cbf9676ba1c54ba04ef876e680059dd8f82604db70e';
const canonical=(v:unknown):unknown=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?
  Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:a>b?1:0).map(([k,value])=>[k,canonical(value)])):v;
/** Verify actual runtime inputs before constructing/rendering a Landscape narrative.
 * A future refresh must not make AgentWatch itself unavailable. Unavailable crypto
 * or an unexpected input snapshot withholds only this optional analytic view. */
export async function verifyLandscapeRuntimeSnapshot(catalog:Catalog,taxonomy:TaxonomyV2,records:readonly AssessmentRecord[],coverage:readonly CoverageCell[],
  digest:SubtleCrypto|undefined=globalThis.crypto?.subtle):Promise<{valid:boolean;reason:string|null}>{
  const stale='Technology Landscape is withheld: underlying evidence or roster changed and requires renewed narrative review.';
  if(!digest)return {valid:false,reason:'Technology Landscape is withheld: snapshot verification is unavailable in this browser.'};
  try{
    const payload=new TextEncoder().encode(JSON.stringify(canonical({catalog,taxonomy,records,coverage})));
    const bytes=new Uint8Array(await digest.digest('SHA-256',payload));
    const hash=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
    return hash===LANDSCAPE_RUNTIME_FINGERPRINT?{valid:true,reason:null}:{valid:false,reason:stale};
  }catch{return {valid:false,reason:'Technology Landscape is withheld: snapshot verification could not be completed.'};}
}

export type RecordRef={recordId:string;agentId:string;targetId:string;pathKey:string};
export type LandscapeExample={agentId:string;categoryId:string;how:string;limitations:string;refs:RecordRef[]};
export type LandscapeFinding={id:string;domainId:string;relatedDomainIds:string[];headline:string;enabledBehavior:string;significance:string;contrast:string;
  interpretation:'direct-paraphrase'|'bounded-synthesis';limitations:string;examples:LandscapeExample[];reviewedAt:string;reviewRef:string;reviewStatus:'reviewed'|'pending'};
export type LandscapeDataset={schemaVersion:1;baselineCommit:string;composedFingerprint:string;findings:LandscapeFinding[]};
export type LandscapeCell={agentId:string;categoryId:string;domainId:string;targetId:string;reviewed:boolean;material:boolean;currentOrPreview:boolean;
  coverageStatus:CoverageStatus|null;eligibleRecordIds:string[]};
type Counts={total:number;reviewed:number;material:number;currentOrPreview:number;noMaterial:number};
export type LandscapeRow=Counts&{agentId:string;categoryId:string;domainId:string;cells:LandscapeCell[]};
export type LandscapeProjection={rows:LandscapeRow[];cells:LandscapeCell[];summary:Counts&{agentDomainRows:number;categoryCounts:Record<string,number>;canonicalCoverage:number;controlCoverage:number;facetCoverage:number;facetOutsideScope:number};
  agentById:Map<string,Agent>;leafById:Map<string,TaxonomyV2['leaves'][number]>;domainById:Map<string,TaxonomyV2['domains'][number]>;
  recordById:Map<string,AssessmentRecord>;assessmentsByCell:Map<string,CapabilityAssessment>};
export type ResolvedLandscapeRef={state:'resolved';record:AssessmentRecord;path:AssessedPath;mode:ModeEvidenceDetail;sourceLinks:SafeSourceLink[]};
export type LandscapeRefResolution=ResolvedLandscapeRef|{state:'unresolved';reason:string};
export type ResolvedLandscapeExample=LandscapeExample&{resolvedRefs:ResolvedLandscapeRef[]};
export type ResolvedLandscapeFinding=Omit<LandscapeFinding,'examples'>&{examples:ResolvedLandscapeExample[]};
export type LandscapeFindingsProjection={findings:ResolvedLandscapeFinding[];rejected:{id:string;reason:string}[];error:string|null};

const compare=(a:string,b:string)=>a<b?-1:a>b?1:0;
const categoryCounts=Object.freeze({'managed':8,'self-hosted':6,'emerging':7});
const presentStatuses=new Set(['documented','conditional','preview']);
const acceptableModes=new Set(['native','configurable','integration-dependent','custom-build-required']);
const positive=(r:AssessmentRecord)=>r.assertion==='positive'&&['released','beta-preview'].includes(r.lifecycle)&&acceptableModes.has(r.mode)&&
  ['documented-direct','documented-conditional'].includes(r.evidenceState)&&Boolean(r.reviewRef?.trim());
const isGranular=(r:{targetKind:string;controlProbeId?:string;controlAction?:string})=>r.targetKind==='v2-leaf'&&!r.controlProbeId&&!r.controlAction;
const key=(agentId:string,targetId:string)=>assessmentTargetKey({agentId,targetKind:'v2-leaf',targetId});
const distinctMap=<T>(items:readonly T[],get:(v:T)=>string,label:string)=>{
  const m=new Map<string,T>();for(const v of items){const id=get(v);if(!id||m.has(id))throw new Error('Duplicate or missing '+label+' identity '+id);m.set(id,v);}return m;
};
const text=(v:unknown):v is string=>typeof v==='string'&&Boolean(v.trim())&&v===v.trim()&&v.length<=8192&&
  !/[\x00-\x1f\x7f]/.test(v)&&!/<\/?[a-zA-Z][^>]*>/.test(v);
const id=(v:unknown):v is string=>text(v)&&/^[a-z0-9][a-z0-9_-]*$/i.test(v);
const exact=(v:unknown,fields:readonly string[]):v is Record<string,unknown>=>Boolean(v&&typeof v==='object'&&!Array.isArray(v)&&
  Object.keys(v).length===fields.length&&fields.every(k=>Object.prototype.hasOwnProperty.call(v,k)));
const counts=(cells:readonly LandscapeCell[]):Counts=>({total:cells.length,reviewed:cells.filter(c=>c.reviewed).length,material:cells.filter(c=>c.material).length,
  currentOrPreview:cells.filter(c=>c.currentOrPreview).length,noMaterial:cells.filter(c=>!c.material).length});
function eligibleDetail(path:AssessedPath,r:AssessmentRecord):ModeDetail|undefined{
  if(!positive(r)||path.key!==scopedPathKey(r)||path.pathKey!==r.pathKey||!path.active.some(v=>v.id===r.id)||
    !presentStatuses.has(path.status)||path.freshness!=='recorded'||!['matched','not-filtered'].includes(path.applicability))return;
  const mode=path.modeDetails.find(d=>d.mode===r.mode&&presentStatuses.has(d.status)&&d.freshness==='recorded'&&d.recordIds.includes(r.id));
  return mode;
}

/** The denominator represents every leaf for every roster agent, even if there is
 * no material evidence. Optional evidenceContext applies exact source resolution
 * to eligibility counts; selectionOptions allow explicit freshness/scope replay. */
export function buildLandscapeProjection(catalog:Catalog,taxonomy:TaxonomyV2,records:readonly AssessmentRecord[],coverage:readonly CoverageCell[],
  evidenceContext?:EvidenceDetailContext,selectionOptions:SelectionOptions={}):LandscapeProjection{
  const agentById=distinctMap(catalog.agents,a=>a.id,'agent');
  const categoryById=distinctMap(catalog.categories,c=>c.id,'category');
  const domainById=distinctMap(taxonomy.domains,d=>d.id,'domain');
  const leafById=distinctMap(taxonomy.leaves,l=>l.id,'leaf');
  if(agentById.size!==21||categoryById.size!==3||Object.entries(categoryCounts).some(([category,n])=>!categoryById.has(category)||
    catalog.agents.filter(a=>a.categoryId===category).length!==n))throw new Error('Invalid Landscape roster/category membership');
  if(domainById.size!==12||leafById.size!==56||[...leafById.values()].some(l=>!domainById.has(l.domainId))||
    [...domainById.keys()].some(d=>![...leafById.values()].some(l=>l.domainId===d)))throw new Error('Invalid Landscape granular taxonomy');
  const recordById=distinctMap(records,r=>r.id,'assessment record');
  const granularCoverage=coverage.filter(isGranular);
  const coverageByKey=distinctMap(granularCoverage,r=>key(r.agentId,r.targetId),'granular coverage');
  const granularRecords=records.filter(isGranular);
  if([...granularRecords,...granularCoverage].some(r=>!agentById.has(r.agentId)||!leafById.has(r.targetId)))throw new Error('Foreign granular agent or target');
  const recordsByCell=new Map<string,AssessmentRecord[]>();
  for(const r of granularRecords){const k=key(r.agentId,r.targetId);const rs=recordsByCell.get(k)??[];rs.push(r);recordsByCell.set(k,rs);}
  const assessmentsByCell=new Map<string,CapabilityAssessment>();
  const rows:LandscapeRow[]=[],cells:LandscapeCell[]=[];
  const summary={total:0,reviewed:0,material:0,currentOrPreview:0,noMaterial:0,agentDomainRows:0,categoryCounts:{...categoryCounts},
    canonicalCoverage:coverage.filter(c=>c.targetKind==='legacy'&&!c.controlProbeId&&!c.controlAction).length,
    controlCoverage:coverage.filter(c=>c.controlProbeId&&c.controlAction).length,
    facetCoverage:coverage.filter(c=>c.targetKind==='facet'&&!c.controlProbeId&&!c.controlAction).length,
    facetOutsideScope:catalog.agents.length*taxonomy.facets.length-coverage.filter(c=>c.targetKind==='facet'&&!c.controlProbeId&&!c.controlAction).length};
  const result:LandscapeProjection={rows,cells,summary,agentById,leafById,domainById,recordById,assessmentsByCell};
  for(const agent of [...agentById.values()].sort((a,b)=>compare(a.id,b.id))){
    for(const domain of [...domainById.values()].sort((a,b)=>compare(a.id,b.id))){
      const slice:LandscapeCell[]=[];
      for(const leaf of [...leafById.values()].filter(l=>l.domainId===domain.id).sort((a,b)=>compare(a.id,b.id))){
        const k=key(agent.id,leaf.id),rs=recordsByCell.get(k)??[],cv=coverageByKey.get(k);
        const query={agentId:agent.id,targetKind:'v2-leaf' as const,targetId:leaf.id};
        const assessment=selectCapabilityAssessment(rs,cv?[cv]:[],query,selectionOptions);
        assessmentsByCell.set(k,assessment);
        const eligibleRecordIds=rs.filter(r=>assessment.paths.some(p=>eligibleDetail(p,r))).filter(r=>!evidenceContext||
          resolveLandscapeRef(result,{recordId:r.id,agentId:r.agentId,targetId:r.targetId,pathKey:r.pathKey},evidenceContext).state==='resolved').map(r=>r.id).sort(compare);
        const c:LandscapeCell={agentId:agent.id,categoryId:agent.categoryId,domainId:domain.id,targetId:leaf.id,
          reviewed:Boolean(cv&&cv.status!=='not-attempted'),material:rs.some(r=>r.assertion==='positive'||r.assertion==='negative'),
          currentOrPreview:eligibleRecordIds.length>0,coverageStatus:cv?.status??null,eligibleRecordIds};
        slice.push(c);cells.push(c);
      }
      rows.push({agentId:agent.id,categoryId:agent.categoryId,domainId:domain.id,...counts(slice),cells:slice});
    }
  }
  Object.assign(summary,counts(cells),{agentDomainRows:rows.length});
  return result;
}

/** Exact identity and normalized scoped path; source drilldown is reused, not reimplemented.
 * A material record in history/planned/unknown or an unsafe/unresolved URL never qualifies. */
export function resolveLandscapeRef(projection:LandscapeProjection,ref:RecordRef,context:EvidenceDetailContext):LandscapeRefResolution{
  const fail=(reason:string):LandscapeRefResolution=>({state:'unresolved',reason});
  if(!exact(ref,['recordId','agentId','targetId','pathKey'])||!text(ref.recordId)||!id(ref.agentId)||!id(ref.targetId)||!text(ref.pathKey))return fail('Invalid exact record reference');
  const r=projection.recordById.get(ref.recordId);
  if(!r||!isGranular(r)||r.agentId!==ref.agentId||r.targetId!==ref.targetId||r.pathKey!==ref.pathKey||
    !projection.agentById.has(ref.agentId)||!projection.leafById.has(ref.targetId))return fail('Missing or mismatched granular agent/target/path record');
  const assessment=projection.assessmentsByCell.get(key(ref.agentId,ref.targetId)),path=assessment?.paths.find(p=>p.key===scopedPathKey(r));
  if(!assessment||!path||!eligibleDetail(path,r))return fail('Record not current, qualifying released/preview evidence in exact scoped path');
  const detail=buildCapabilityEvidenceDetail(context,assessment,assessment.query,{pathKey:path.key,mode:r.mode});
  if(detail.state!=='resolved'||detail.paths.length!==1||!presentStatuses.has(detail.paths[0].status))return fail('Exact scope/source could not be resolved');
  const mode=detail.paths[0].modes.find(m=>m.mode===r.mode),resolved=mode?.records.find(v=>v.record.id===r.id);
  if(!mode||mode.resolution!=='resolved'||mode.freshness!=='recorded'||!presentStatuses.has(mode.status)||!resolved||
    resolved.resolution!=='resolved'||resolved.qualification!=='mode-evidence'||!resolved.hasIndependentDocumentaryReference)return fail('Mode/record source not independently resolvable');
  const sourceLinks=resolved.references.flatMap(v=>v.state==='resolved'&&v.role==='scoped-documentary'?[v.link]:[]);
  if(!sourceLinks.length)return fail('No scoped documentary source link');
  return {state:'resolved',record:r,path,mode,sourceLinks};
}

const findingFields=['id','domainId','relatedDomainIds','headline','enabledBehavior','significance','contrast','interpretation','limitations','examples','reviewedAt','reviewRef','reviewStatus'];
const exampleFields=['agentId','categoryId','how','limitations','refs'];
function validReviewDate(v:unknown):v is string{
  return text(v)&&/^\d{4}-\d\d-\d\d(?:T\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d))?$/.test(v)&&Number.isFinite(Date.parse(v))&&
    new Date(v.slice(0,10)+'T00:00:00Z').toISOString().slice(0,10)===v.slice(0,10);
}
function parseFinding(raw:unknown,projection:LandscapeProjection,context:EvidenceDetailContext,allowPending:boolean):ResolvedLandscapeFinding|string{
  if(!exact(raw,findingFields))return 'Invalid finding fields';
  const f=raw as unknown as LandscapeFinding;
  if(!id(f.id)||!id(f.domainId)||!projection.domainById.has(f.domainId)||!Array.isArray(f.relatedDomainIds)||
    new Set(f.relatedDomainIds).size!==f.relatedDomainIds.length||f.relatedDomainIds.some(d=>d===f.domainId||!projection.domainById.has(d))||
    ![f.headline,f.enabledBehavior,f.significance,f.contrast,f.limitations].every(text)||!['direct-paraphrase','bounded-synthesis'].includes(f.interpretation))return 'Invalid prose, domain or interpretation';
  if(f.reviewStatus==='reviewed'?(!validReviewDate(f.reviewedAt)||!text(f.reviewRef)):
    !(allowPending&&f.reviewStatus==='pending'&&f.reviewedAt===''&&f.reviewRef===''))return 'Independent review metadata is missing/invalid; pending is not publishable';
  if(!Array.isArray(f.examples)||!f.examples.length)return 'Finding requires named evidence examples';
  const domains=new Set([f.domainId,...f.relatedDomainIds]),usedDomains=new Set<string>(),usedRefs=new Set<string>(),examples:ResolvedLandscapeExample[]=[];
  for(const e of f.examples){
    if(!exact(e,exampleFields)||!id(e.agentId)||!id(e.categoryId)||projection.agentById.get(e.agentId)?.categoryId!==e.categoryId||
      !text(e.how)||!text(e.limitations)||!Array.isArray(e.refs)||!e.refs.length)return 'Invalid example fields or category membership';
    const resolvedRefs:ResolvedLandscapeRef[]=[];
    for(const ref of e.refs){
      const res=resolveLandscapeRef(projection,ref,context);
      if(res.state==='unresolved')return res.reason;
      const leafDomain=projection.leafById.get(res.record.targetId)!.domainId;
      if(res.record.agentId!==e.agentId||!domains.has(leafDomain)||usedRefs.has(res.record.id))return 'Cross-example agent, unrelated domain or duplicate evidence reference';
      if(f.reviewStatus==='reviewed'&&Date.parse(f.reviewedAt)<Date.parse(res.record.checkedAt))return 'Finding review predates referenced source check';
      usedRefs.add(res.record.id);usedDomains.add(leafDomain);resolvedRefs.push(res);
    }
    examples.push({...e,resolvedRefs});
  }
  if([...domains].some(d=>!usedDomains.has(d)))return 'Declared domain lacks a referenced granular observation';
  return {...f,examples};
}

/** UI default rejects stale dataset identity, pending findings, invalid references,
 * or duplicates; only author validators may opt into pending candidate preview. */
export function projectLandscapeFindings(dataset:unknown,projection:LandscapeProjection,context:EvidenceDetailContext,
  options:{allowPending?:boolean;composedFingerprint?:string}={}):LandscapeFindingsProjection{
  const failed=(error:string):LandscapeFindingsProjection=>({findings:[],rejected:[],error});
  if(!exact(dataset,['schemaVersion','baselineCommit','composedFingerprint','findings'])||dataset.schemaVersion!==1||
    dataset.baselineCommit!==LANDSCAPE_BASELINE||dataset.composedFingerprint!==LANDSCAPE_COMPOSED_FINGERPRINT||
    (options.composedFingerprint!==undefined&&dataset.composedFingerprint!==options.composedFingerprint)||!Array.isArray(dataset.findings)||!dataset.findings.length)
    return failed('Invalid or stale Landscape dataset/snapshot; requires renewed review');
  const findings:ResolvedLandscapeFinding[]=[],rejected:{id:string;reason:string}[]=[];
  const occurrences=new Map<string,number>();
  for(const f of dataset.findings){const v=f?.id;if(typeof v==='string')occurrences.set(v,(occurrences.get(v)??0)+1);}
  for(const [i,raw] of dataset.findings.entries()){
    const name=typeof raw?.id==='string'?raw.id:'finding-'+(i+1);
    if((occurrences.get(name)??0)>1){rejected.push({id:name,reason:'Duplicate finding ID'});continue;}
    const result=parseFinding(raw,projection,context,options.allowPending===true);
    if(typeof result==='string')rejected.push({id:name,reason:result});else findings.push(result);
  }
  return {findings,rejected,error:null};
}
