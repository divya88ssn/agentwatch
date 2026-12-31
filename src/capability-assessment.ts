// C306: pure projection of *reviewed, C305-validated* assessment records.
// No release/mapping/crosswalk inputs, network, clock, or source inference.
import type { AssessmentRecord, ControlContext, CoverageCell, EvidenceState, ImplementationMode, Lifecycle, Scope, TargetRef } from './capability-assessment-contract';
import { IMPLEMENTATION_MODES } from './capability-assessment-contract';
import { buildCanonicalProfiles } from './capability-profile';
import type { Catalog, CapabilitiesDataset } from './types';

export type AssessmentQuery = TargetRef & ControlContext & {agentId:string};
type ScopeField = 'product'|'version'|'plan'|'platform'|'geography'|'deployment';
export type ScopeSelection = Partial<Pick<Scope,ScopeField>> & {availablePrerequisites?:readonly string[]; grantedPermissions?:readonly string[]};
export type SelectionOptions = {
  scope?: ScopeSelection;
  /** Explicit snapshot date; absent means use the recorded check dates, never ambient time. */
  asOf?:string;
  /** Optional caller-supplied freshness policy; requires explicit asOf. */
  maxAgeDays?:number;
};
export type Applicability = 'not-filtered'|'matched'|'indeterminate'|'prerequisites-unmet'|'outside-scope';
export type Freshness = 'recorded'|'stale'|'source-failed'|'unknown';
export type ScopedStatus = 'documented'|'conditional'|'preview'|'planned'|'withdrawn'|'unsupported'|'unverified'|'conflicting';
export type ModeDetail = {
  mode:ImplementationMode; status:ScopedStatus; freshness:Freshness; lastEvidenceCheck:string|null;
  documentedCurrent:boolean; recordIds:string[];
};
export type AssessedPath = {
  key:string; pathKey:string; scope:Scope; applicability:Applicability;
  active:AssessmentRecord[]; history:AssessmentRecord[];
  /** Unsuperseded future promises retained as documentary metadata, not comparable current claims. */
  planned:AssessmentRecord[];
  modeDetails:ModeDetail[];
  status:ScopedStatus; freshness:Freshness; lastEvidenceCheck:string|null;
  modes:ImplementationMode[]; evidenceStates:EvidenceState[]; lifecycles:Lifecycle[];
  /** True only for a fresh released positive record within this path's applicable scope, never the agent. */
  documentedCurrent:boolean; reason:string;
};
export type CapabilityAssessment = {
  query:AssessmentQuery; paths:AssessedPath[]; coverage:CoverageCell|null;
  unverifiedReason:string|null;
};
const scopeFields:ScopeField[]=['product','version','plan','platform','geography','deployment'];
const norm=(v:string)=>v.trim().normalize('NFC');
const compare=(a:string,b:string)=>a<b?-1:a>b?1:0;
const listKey=(v:readonly string[])=>[...new Set(v.map(norm))].sort(compare);
const keyScope=(s:Scope)=>[...scopeFields.map(k=>s[k]===null?null:norm(s[k])),listKey(s.prerequisites),listKey(s.permissions)];
export const assessmentTargetKey=(q:AssessmentQuery)=>JSON.stringify([q.agentId,q.targetKind,q.targetId,q.controlProbeId??null,q.controlAction??null]);
export const scopedPathKey=(r:AssessmentRecord)=>JSON.stringify([assessmentTargetKey(r),r.pathKey,keyScope(r.scope)]);
const orderRecord=(a:AssessmentRecord,b:AssessmentRecord)=>Date.parse(b.checkedAt)-Date.parse(a.checkedAt)||compare(a.id,b.id);
const asMs=(s:string)=>Date.parse(s);
const positiveWithdrawal=(r:AssessmentRecord)=>r.lifecycle==='removed-withdrawn'&&r.assertion==='positive';
const explicitMode=(r:AssessmentRecord)=>r.mode!=='unsupported'&&r.mode!=='unverified'&&r.assertion==='positive';
/** Defensive check: a contextual change/observation alone cannot create a material mode.
 * C305 validates lineage; independent source review adjudicates exact wording (including
 * whether a release locator is a substantive capability assertion or only a patch).
 */
const material=(r:AssessmentRecord)=>r.assertion!=='unknown'&&!['unknown','reproducibly-tested'].includes(r.evidenceState)&&Boolean(r.reviewRef)&&
  r.evidenceRefs.some(ref=>Boolean(ref.locator)&&!ref.changeId&&!ref.observationId&&ref.kind!=='reproducible-test')&&
  (explicitMode(r)||(r.mode==='unsupported'&&r.assertion==='negative'&&['documented-direct','documented-conditional'].includes(r.evidenceState)));
function applicability(scope:Scope,selection?:ScopeSelection):Applicability {
  if(!selection||!Object.keys(selection).length)return 'not-filtered';
  let uncertain=false;
  for(const k of scopeFields){
    if(selection[k]===undefined)continue;
    if(selection[k]===null||scope[k]===null){uncertain=true;continue;}
    if(norm(selection[k]!)!==norm(scope[k]!))return 'outside-scope';
  }
  if(selection.availablePrerequisites!==undefined&&scope.prerequisites.some(p=>!listKey(selection.availablePrerequisites!).includes(norm(p))))return 'prerequisites-unmet';
  if(selection.grantedPermissions!==undefined&&scope.permissions.some(p=>!listKey(selection.grantedPermissions!).includes(norm(p))))return 'prerequisites-unmet';
  if((scope.prerequisites.length&&selection.availablePrerequisites===undefined)||(scope.permissions.length&&selection.grantedPermissions===undefined))uncertain=true;
  return uncertain?'indeterminate':'matched';
}
function freshness(active:AssessmentRecord[],coverage:CoverageCell|null,options:SelectionOptions):{freshness:Freshness;lastEvidenceCheck:string|null} {
  const reviewed=active.filter(material).sort(orderRecord);
  if(!reviewed.length)return {freshness:'unknown',lastEvidenceCheck:null};
  const lastEvidenceCheck=reviewed[0].checkedAt;
  const horizon=options.asOf?asMs(options.asOf):Infinity;
  const urlKey=(url:string)=>{const u=new URL(url);u.hash='';u.pathname=u.pathname.replace(/\/$/,'')||'/';return u.href;};
  const relevantFailure=reviewed.some(r=>r.evidenceRefs.some(ref=>{
    const checks=(coverage?.sourceChecks??[]).filter(c=>asMs(c.checkedAt)>=asMs(r.checkedAt)&&asMs(c.checkedAt)<=horizon&&ref.sourceId===c.sourceId&&urlKey(ref.url)===urlKey(c.url));
    const latest=Math.max(...checks.map(c=>asMs(c.checkedAt)));
    return checks.some(c=>asMs(c.checkedAt)===latest&&c.status!=='checked');
  }));
  // Where a cell-wide failure has no precise source checks, conservatively qualify
  // retained prior records; do not turn an unrelated source failure into a path failure.
  const cellFailure=coverage?.status==='unavailable'&&!coverage.sourceChecks.length&&coverage.checkedAt!==null&&asMs(coverage.checkedAt)>=asMs(lastEvidenceCheck)&&asMs(coverage.checkedAt)<=horizon;
  if(relevantFailure||cellFailure)return {freshness:'source-failed',lastEvidenceCheck};
  if(options.maxAgeDays!==undefined&&reviewed.some(r=>horizon-asMs(r.checkedAt)>options.maxAgeDays!*86400000))return {freshness:'stale',lastEvidenceCheck};
  return {freshness:'recorded',lastEvidenceCheck};
}
function effectiveStatus(active:AssessmentRecord[]):ScopedStatus {
  const claims=active.filter(material);
  if(!claims.length)return 'unverified';
  // Only mutually comparable claims in the same normalized path+scope can conflict.
  // Separate implementation routes and contexts remain independent.
  const distinct=new Set(claims.map(r=>JSON.stringify([r.mode,r.assertion,r.lifecycle])));
  if(distinct.size>1)return 'conflicting';
  const claim=claims[0];
  if(claim.lifecycle==='removed-withdrawn')return 'withdrawn';
  if(claim.lifecycle==='planned')return 'planned';
  if(claim.lifecycle==='beta-preview')return 'preview';
  if(claim.assertion==='negative')return claim.lifecycle==='released'&&claims.every(r=>r.evidenceState==='documented-direct')?'unsupported':'conditional';
  if(claim.lifecycle!=='released'||claims.some(r=>r.evidenceState!=='documented-direct'&&r.evidenceState!=='reproducibly-tested'))return 'conditional';
  return 'documented';
}
function coverageReason(cell:CoverageCell|null):string {
  switch(cell?.status){
    case 'checked-no-qualifying-evidence':return 'Checked official sources; no qualifying evidence. Not unsupported.';
    case 'partial':return 'Research partial; scope or evidence remains unresolved.';
    case 'conflicting':return 'Research found conflicting evidence; independent resolution required.';
    case 'unavailable':return 'Source unavailable; absence does not establish unsupported.';
    case 'documented':return 'No applicable independently reviewed path in the selected context.';
    case 'not-attempted':return 'Research not attempted.';
    default:return 'No reviewed coverage cell; not established or outside research scope.';
  }
}
export function selectCapabilityAssessment(records:readonly AssessmentRecord[],coverageCells:readonly CoverageCell[],query:AssessmentQuery,options:SelectionOptions={}):CapabilityAssessment {
  if(options.asOf!==undefined&&!Number.isFinite(asMs(options.asOf)))throw new Error('Invalid assessment snapshot date');
  if(options.maxAgeDays!==undefined&&(!options.asOf||!Number.isFinite(options.maxAgeDays)||options.maxAgeDays<0))throw new Error('Freshness age requires explicit asOf and nonnegative maxAgeDays');
  const target=assessmentTargetKey(query);
  const horizon=options.asOf?asMs(options.asOf):Infinity;
  const coverage=coverageCells.find(c=>assessmentTargetKey(c)===target&&(!c.checkedAt||asMs(c.checkedAt)<=horizon))??null;
  const matching=records.filter(r=>assessmentTargetKey(r)===target&&asMs(r.checkedAt)<=horizon).sort(orderRecord);
  const byId=new Map(matching.map(r=>[r.id,r]));
  const superseded=new Set<string>();
  for(const r of matching){
    // A future merely planned transition does not erase an existing currently released path.
    const at=options.asOf?asMs(options.asOf):asMs(r.checkedAt);
    if(!material(r)||r.lifecycle==='planned'||r.observedEventDate!==null&&asMs(r.observedEventDate)>at)continue;
    for(const id of r.supersedes??[]){
      const former=byId.get(id);
      if(former&&scopedPathKey(former)===scopedPathKey(r)&&asMs(former.checkedAt)<=asMs(r.checkedAt))superseded.add(id);
    }
  }
  const grouped=new Map<string,AssessmentRecord[]>();
  for(const r of matching){
    const key=scopedPathKey(r);
    grouped.set(key,[...(grouped.get(key)??[]),r]);
  }
  const paths=[...grouped].sort(([a],[b])=>compare(a,b)).map(([key,all]):AssessedPath=>{
    const active=all.filter(r=>!superseded.has(r.id)&&!positiveWithdrawal(r));
    const history=all.filter(r=>superseded.has(r.id)||positiveWithdrawal(r));
    const planned=active.filter(r=>r.lifecycle==='planned');
    const comparable=active.filter(r=>r.lifecycle!=='planned');
    const currentClaims=comparable.filter(material), futureClaims=planned.filter(material);
    // A positive withdrawal describes history, not current native/configurable support.
    // Where it remains unresolved in this exact scope, keep earlier observations
    // available, but withhold current mode credit until a scoped correction is reviewed.
    const unresolvedWithdrawal=all.some(r=>positiveWithdrawal(r)&&material(r)&&!superseded.has(r.id))&&
      !currentClaims.some(r=>r.assertion==='negative');
    const representative=active[0]??all[0];
    const scope=representative.scope;
    const applicable=applicability(scope,options.scope);
    const status:ScopedStatus=unresolvedWithdrawal?'unverified':currentClaims.length?effectiveStatus(comparable):futureClaims.length?'planned':'unverified';
    const fresh=freshness(currentClaims.length?comparable:planned,coverage,options);
    if(fresh.lastEvidenceCheck===null)fresh.lastEvidenceCheck=history.find(material)?.checkedAt??null;
    const applicableNow=['not-filtered','matched'].includes(applicable);
    const known=active.filter(material);
    const modes=IMPLEMENTATION_MODES.filter(mode=>known.some(r=>r.mode===mode)||mode==='unverified'&&(status==='unverified'||active.some(r=>!material(r))));
    const documentedCurrent=status==='documented'&&fresh.freshness==='recorded'&&applicableNow;
    const modeDetails=IMPLEMENTATION_MODES.flatMap((mode):ModeDetail[]=>{
      const current=currentClaims.filter(r=>r.mode===mode), future=futureClaims.filter(r=>r.mode===mode);
      if(!current.length&&!future.length)return [];
      const records=current.length?current:future;
      const modeStatus:ScopedStatus=current.length?status:'planned';
      const modeFresh=freshness(records,coverage,options);
      return [{mode,status:modeStatus,...modeFresh,documentedCurrent:modeStatus==='documented'&&modeFresh.freshness==='recorded'&&applicableNow,recordIds:records.map(r=>r.id)}];
    });
    const reason=applicable==='outside-scope'?'Documented in another scope; no claim for this selection.':
      applicable==='prerequisites-unmet'?'Prerequisites or permissions are not satisfied; not unsupported.':
      applicable==='indeterminate'?'Selected context cannot be established from the recorded scope.':
      fresh.freshness==='source-failed'?'Source check failed or is partial; previous evidence retained.':
      fresh.freshness==='stale'?'Evidence exceeds selected freshness policy; previous evidence retained.':
      status==='conflicting'?'Conflicting claims in the same scoped path; review both sources.':
      unresolvedWithdrawal?'Historical positive withdrawal; current scope requires authoritative clarification.':
      status==='unverified'?'No qualifying explicit evidence for this path.':
      status==='planned'?'Documented plan, not released even after the planned date.':
      status==='withdrawn'?'Scoped withdrawal; earlier evidence retained in history.':
      'Scoped documentary observation; no global support or runtime execution implied.';
    return {key,pathKey:representative.pathKey,scope,applicability:applicable,active,history,planned,modeDetails,status,...fresh,modes:[...modes],evidenceStates:[...new Set((active.length?active:history).map(r=>r.evidenceState))].sort(compare),lifecycles:[...new Set((active.length?active:history).map(r=>r.lifecycle))].sort(compare),documentedCurrent,reason};
  });
  const unresolved=paths.some(p=>p.status==='unverified'||p.status==='conflicting'||p.modes.includes('unverified')||p.freshness!=='recorded'||p.modeDetails.some(m=>m.freshness!=='recorded')||!['not-filtered','matched'].includes(p.applicability));
  const hasApplicable=paths.some(p=>p.status!=='unverified'&&p.status!=='conflicting'&&p.freshness==='recorded'&&['not-filtered','matched'].includes(p.applicability));
  const reason=paths.find(p=>p.status==='conflicting'||p.freshness==='source-failed'||p.freshness==='stale'||!['not-filtered','matched'].includes(p.applicability))?.reason??coverageReason(coverage);
  return {query,paths,coverage,unverifiedReason:!hasApplicable?reason:unresolved||coverage&&coverage.status!=='documented'?reason:null};
}
export type ModeGroup={mode:ImplementationMode;paths:AssessedPath[];placeholder:string|null};
/** Mode badges preserve original documented semantics, but stale/conflicting/out-of-context
 * paths do not contribute an applicable positive or negative mode member.
 */
export function groupAssessmentModes(assessment:CapabilityAssessment):ModeGroup[]{
  const eligible=(p:AssessedPath,d:Pick<ModeDetail,'freshness'|'status'>)=>d.freshness==='recorded'&&['not-filtered','matched'].includes(p.applicability)&&d.status!=='conflicting'&&d.status!=='unverified';
  return IMPLEMENTATION_MODES.map(mode=>({mode,
    paths:assessment.paths.flatMap(p=>{
      if(mode==='unverified')return !eligible(p,p)||p.modes.includes('unverified')||p.modeDetails.some(d=>!eligible(p,d))?[p]:[];
      const d=p.modeDetails.find(d=>d.mode===mode);
      if(!d||!eligible(p,d))return [];
      // Mode-group projection carries its own qualification: a planned alternate
      // mode never borrows the current released mode's status or freshness.
      const supporting=p.active.filter(r=>d.recordIds.includes(r.id));
      return [{...p,status:d.status,freshness:d.freshness,lastEvidenceCheck:d.lastEvidenceCheck,documentedCurrent:d.documentedCurrent,
        evidenceStates:[...new Set(supporting.map(r=>r.evidenceState))].sort(compare),lifecycles:[...new Set(supporting.map(r=>r.lifecycle))].sort(compare),
        reason:d.status==='planned'?'Documented plan, not released even after the planned date.':p.reason}];
    }),
    placeholder:mode==='unverified'?assessment.unverifiedReason:null}));
}
export function projectCanonicalProfiles(catalog:Pick<Catalog,'agents'>,taxonomy:CapabilitiesDataset,records:readonly AssessmentRecord[],coverage:readonly CoverageCell[],options:SelectionOptions={}){
  const profiles=buildCanonicalProfiles(catalog,taxonomy);
  const modeMembers=(rows:{targetId:string;modeGroups:ModeGroup[]}[])=>Object.fromEntries(IMPLEMENTATION_MODES.map(mode=>[mode,[...new Set(rows.filter(r=>r.modeGroups.some(g=>g.mode===mode&&(g.paths.length||g.placeholder!==null))).map(r=>r.targetId))]])) as Record<ImplementationMode,string[]>;
  const indexedRecords=new Map<string,AssessmentRecord[]>(),indexedCoverage=new Map<string,CoverageCell[]>();
  for(const record of records){const key=assessmentTargetKey(record);const list=indexedRecords.get(key);if(list)list.push(record);else indexedRecords.set(key,[record]);}
  for(const cell of coverage){const key=assessmentTargetKey(cell);const list=indexedCoverage.get(key);if(list)list.push(cell);else indexedCoverage.set(key,[cell]);}
  return new Map([...profiles].map(([agentId,profile])=>{
    const groups=profile.groups.map(g=>{
      const rows=g.rows.map(row=>{
        const query={agentId,targetKind:row.targetKind,targetId:row.targetId};
        const key=assessmentTargetKey(query);
        const result=selectCapabilityAssessment(indexedRecords.get(key)??[],indexedCoverage.get(key)??[],query,options);
        return {agentId,targetKind:row.targetKind,targetId:row.targetId,name:row.name,description:row.description,result,modeGroups:groupAssessmentModes(result)};
      });
      return {theme:g.theme,rows,modeMembers:modeMembers(rows)};
    });
    return [agentId,{agentId,groups,totalCapabilities:profile.totalCapabilities,modeMembers:modeMembers(groups.flatMap(g=>g.rows))}] as const;
  }));
}
