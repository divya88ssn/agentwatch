// C312: stable typed hash routes, strict allowlisted identities and exact scoped path keys.
import type {CapabilityTargetKind,TaxonomyV2} from './capability-profile';
import type {AssessmentRecord,CoverageCell,ImplementationMode,ControlAction} from './capability-assessment-contract';
import {IMPLEMENTATION_MODES} from './capability-assessment-contract';
import {selectCapabilityAssessment} from './capability-assessment';
import {buildCapabilityEvidenceDetail} from './capability-evidence-detail';
import type {ScopeSelection,AssessmentQuery} from './capability-assessment';
import type {EvidenceDetailContext} from './capability-evidence-detail';
import type {EvidenceAgePolicy} from './capability-atlas-view';
import type {ControlLens,ControlProbe} from './capability-controls-view';
import type {Catalog,CapabilitiesDataset,Dataset,WorkflowsDataset} from './types';
export type AtlasOrigin='agents'|'domains'|'compare'|'controls';
export type AtlasDetailRoute={kind:'detail';agentId:string;targetKind:CapabilityTargetKind;targetId:string;pathKey?:string;mode?:ImplementationMode;from:AtlasOrigin;controlProbeId?:string;controlAction?:ControlAction};
export type AtlasRoute={kind:'agents';agentId?:string}|{kind:'domains';leafId?:string;facetId?:string}|{kind:'compare'}|{kind:'controls';agentId?:string}|AtlasDetailRoute;
export type Route={view:'agent';id?:string;releaseId?:string}|{view:'capability';id?:string;atlas?:AtlasRoute}|{view:'workflow';id?:string}|{view:'use-cases';id?:string}|{view:'landscape';id?:string}|{view:'competitive';id?:never}|{view:'evolution';id?:never};
export type RouteContext={agents:ReadonlySet<string>;legacy:ReadonlySet<string>;leaves:ReadonlySet<string>;facets:ReadonlySet<string>;landscapeDomains:ReadonlySet<string>;workflows:ReadonlySet<string>;releaseOwners:ReadonlyMap<string,string>;paths:ReadonlyMap<string,ReadonlySet<ImplementationMode>>;probes:ReadonlyMap<string,ControlProbe>};
const pathToken=(a:string,k:CapabilityTargetKind,t:string,p:string,probe?:string,action?:ControlAction)=>JSON.stringify([a,k,t,p,probe??null,action??null]);
export function buildRouteContext(catalog:Pick<Catalog,'agents'>,legacy:CapabilitiesDataset,taxonomy:TaxonomyV2,releases:Dataset,workflows:WorkflowsDataset,records:readonly AssessmentRecord[],lens?:ControlLens):RouteContext{
 const paths=new Map<string,Set<ImplementationMode>>();
 const probes=new Map((lens?.probes??[]).map(p=>[p.id,p]));
 const queries=new Map<string,AssessmentQuery>();
 for(const r of records){
  const probe=r.controlProbeId?probes.get(r.controlProbeId):undefined;
  if((r.controlProbeId||r.controlAction)&&(!probe||probe.action!==r.controlAction||probe.targetKind!==r.targetKind||probe.targetId!==r.targetId))continue;
  const target={agentId:r.agentId,targetKind:r.targetKind,targetId:r.targetId};
  const query:AssessmentQuery=probe?{...target,controlProbeId:probe.id,controlAction:probe.action}:target;
  queries.set(JSON.stringify(query),query);
 }
 for(const query of queries.values()){
  const assessment=selectCapabilityAssessment(records,[],query);
  for(const path of assessment.paths)paths.set(pathToken(query.agentId,query.targetKind,query.targetId,path.key,query.controlProbeId,query.controlAction),new Set(path.modeDetails.map(m=>m.mode)));
 }
 return {agents:new Set(catalog.agents.map(a=>a.id)),legacy:new Set(legacy.capabilities.map(c=>c.id)),leaves:new Set(taxonomy.leaves.map(l=>l.id)),facets:new Set(taxonomy.facets.map(f=>f.id)),landscapeDomains:new Set(taxonomy.domains.map(d=>d.id)),workflows:new Set(workflows.workflows.map(w=>w.id)),releaseOwners:new Map(releases.entries.map(r=>[r.id,r.agentId])),paths,probes};
}
const atlasFallback:Route={view:'capability'};
const safeId=(s:string)=>typeof s==='string'&&/^[a-z0-9][a-z0-9_-]*$/i.test(s);
const modeSet=new Set<string>(IMPLEMENTATION_MODES);
const origins=new Set<string>(['agents','domains','compare','controls']);
function parseDetail(parts:string[],offset:number,agentId:string,targetKind:CapabilityTargetKind,targetId:string,from:AtlasOrigin,ctx:RouteContext,probe?:ControlProbe):Route{
 if(!ctx.agents.has(agentId)||!safeId(agentId)||!safeId(targetId))return atlasFallback;
 const set=targetKind==='legacy'?ctx.legacy:targetKind==='v2-leaf'?ctx.leaves:ctx.facets;
 if(!set.has(targetId))return atlasFallback;
 let pathKey:string|undefined,mode:ImplementationMode|undefined;
 if(parts[offset]==='path'){
  pathKey=parts[offset+1];if(!pathKey)return atlasFallback;
  const permitted=ctx.paths.get(pathToken(agentId,targetKind,targetId,pathKey,probe?.id,probe?.action));
  if(!permitted)return atlasFallback;
  offset+=2;
  if(parts[offset]==='mode'){
   const m=parts[offset+1];if(!modeSet.has(m)||!permitted.has(m as ImplementationMode))return atlasFallback;
   mode=m as ImplementationMode;offset+=2;
  }
 }
 if(parts[offset]==='from'){
  const origin=parts[offset+1];if(!origins.has(origin)||origin==='controls'||probe)return atlasFallback;
  // Only comparison can return to either typed taxonomy; no cross-taxonomy spoof.
  if(origin!=='compare'&&origin!==from)return atlasFallback;
  from=origin as AtlasOrigin;offset+=2;
 }
 if(offset!==parts.length)return atlasFallback;
 return {view:'capability',atlas:{kind:'detail',agentId,targetKind,targetId,pathKey,mode,from,...(probe?{controlProbeId:probe.id,controlAction:probe.action}:{})}};
}
export function parseRoute(hash:string,ctx:RouteContext):Route{
 if(!hash||hash==='#')return {view:'agent'};
 const raw=hash.startsWith('#')?hash.slice(1):hash;
 // Oversized or malformed input must never navigate to an arbitrary URL.
 if(raw.length>16384)return raw.startsWith('atlas-v2')?atlasFallback:{view:'agent'};
 let p:string[];
 try {p=raw.split('/').map(decodeURIComponent)}catch{return raw.startsWith('atlas-v2')?atlasFallback:{view:'agent'};}
 if(p.some(x=>!x||/[\u0000-\u001f\u007f]/.test(x)))return p[0]==='atlas-v2'?atlasFallback:{view:'agent'};
 const [view,id,part,release]=p;
 if(view==='atlas-v2'){
  if(p.length===1)return atlasFallback;
  if(id==='agent'){
   if(!ctx.agents.has(part)||!safeId(part))return atlasFallback;
   if(p.length===3)return {view:'capability',atlas:{kind:'agents',agentId:part}};
   return parseDetail(p,4,part,'legacy',release,'agents',ctx);
  }
  if(id==='controls'){
   if(p.length===2)return {view:'capability',atlas:{kind:'controls'}};
   if(part==='agent')return p.length===4&&safeId(release)&&ctx.agents.has(release)?{view:'capability',atlas:{kind:'controls',agentId:release}}:atlasFallback;
   const probe=ctx.probes.get(part);if(!probe)return atlasFallback;
   return parseDetail(p,4,release,probe.targetKind,probe.targetId,'controls',ctx,probe);
  }
  if(id==='domains'||id==='compare')return p.length===2?{view:'capability',atlas:{kind:id}}:atlasFallback;
  if(id==='facet'){
   if(!safeId(part)||!ctx.facets.has(part))return atlasFallback;
   if(p.length===3)return {view:'capability',atlas:{kind:'domains',facetId:part}};
   return parseDetail(p,4,release,'facet',part,'domains',ctx);
  }
  if(!safeId(id)||!ctx.leaves.has(id))return atlasFallback;
  if(p.length===2)return {view:'capability',atlas:{kind:'domains',leafId:id}};
  return parseDetail(p,3,part,'v2-leaf',id,'domains',ctx);
 }
 if(view==='capability')return {view,id:p.length===2&&safeId(id)&&ctx.legacy.has(id)?id:undefined};
 if(view==='workflow')return {view,id:p.length===2&&safeId(id)&&ctx.workflows.has(id)?id:undefined};
 if(view==='landscape')return p.length===2&&safeId(id)&&ctx.landscapeDomains.has(id)?{view,id}:{view};
 if(view==='competitive'||view==='evolution')return {view};
 if(view==='use-cases')return {view,id:p.length===2&&safeId(id)&&ctx.agents.has(id)?id:undefined};
 if(view==='agent'&&safeId(id)&&ctx.agents.has(id))return {view,id,releaseId:p.length===4&&part==='release'&&ctx.releaseOwners.get(release)===id?release:undefined};
 if(p.length===1&&safeId(view)&&ctx.agents.has(view))return {view:'agent',id:view};
 return {view:'agent'};
}
const enc=encodeURIComponent;
export function atlasHash(route:AtlasRoute):string{
 if(route.kind==='agents')return route.agentId?'#atlas-v2/agent/'+enc(route.agentId):'#capability';
 if(route.kind==='controls')return '#atlas-v2/controls'+(route.agentId?'/agent/'+enc(route.agentId):'');
 if(route.kind==='compare')return '#atlas-v2/compare';
 if(route.kind==='domains')return route.facetId?'#atlas-v2/facet/'+enc(route.facetId):route.leafId?'#atlas-v2/'+enc(route.leafId):'#atlas-v2/domains';
 const detail=route as AtlasDetailRoute;
 let hash=detail.controlProbeId?'#atlas-v2/controls/'+enc(detail.controlProbeId)+'/'+enc(detail.agentId):detail.targetKind==='legacy'?'#atlas-v2/agent/'+enc(detail.agentId)+'/'+enc(detail.targetId):detail.targetKind==='facet'?'#atlas-v2/facet/'+enc(detail.targetId)+'/'+enc(detail.agentId):'#atlas-v2/'+enc(detail.targetId)+'/'+enc(detail.agentId);
 if(detail.pathKey){hash+='/path/'+enc(detail.pathKey);if(detail.mode)hash+='/mode/'+enc(detail.mode)}
 const normal=detail.controlProbeId?'controls':detail.targetKind==='legacy'?'agents':'domains';
 if(detail.from!==normal)hash+='/from/'+detail.from;
 return hash;
}
export function routeHash(route:Route):string{
 if(route.view==='agent')return route.id?(route.releaseId?'#agent/'+enc(route.id)+'/release/'+enc(route.releaseId):'#'+enc(route.id)):'#';
 if(route.view==='capability'&&route.atlas)return atlasHash(route.atlas);
 return '#'+route.view+(route.id?'/'+enc(route.id):'');
}
export function returnAtlasRoute(route:AtlasDetailRoute):AtlasRoute{
 if(route.from==='compare')return {kind:'compare'};
 if(route.from==='controls')return {kind:'controls'};
 if(route.targetKind==='legacy')return {kind:'agents',agentId:route.agentId};
 return route.targetKind==='facet'?{kind:'domains',facetId:route.targetId}:{kind:'domains',leafId:route.targetId};
}

export function evidenceForRoute(context:EvidenceDetailContext,records:AssessmentRecord[],coverage:CoverageCell[],route:AtlasDetailRoute,scope?:ScopeSelection,agePolicy?:EvidenceAgePolicy){
 const target={agentId:route.agentId,targetKind:route.targetKind,targetId:route.targetId};
 if(Boolean(route.controlProbeId)!==Boolean(route.controlAction)||route.from==='controls'&&!route.controlProbeId||route.controlProbeId&&route.from!=='controls')return {state:'unresolved' as const,query:target,reason:'Incomplete or incompatible control route context.'};
 const query:AssessmentQuery=route.controlProbeId&&route.controlAction?{...target,controlProbeId:route.controlProbeId,controlAction:route.controlAction}:target;
 const assessment=selectCapabilityAssessment(records,coverage,query,{scope,...(agePolicy??{})});
 return buildCapabilityEvidenceDetail(context,assessment,query,route.pathKey?{pathKey:route.pathKey,mode:route.mode}:undefined);
}
