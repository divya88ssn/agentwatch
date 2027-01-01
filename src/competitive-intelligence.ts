// CI02/CI03 — product-level comparisons over the accepted Landscape evidence.
// No temporal inference or evidence authority copied into this analytic view.
import type {Catalog,Agent} from './types';
import type {EvidenceDetailContext} from './capability-evidence-detail';
import {resolveLandscapeRef} from './technology-landscape';
import type {LandscapeProjection,ResolvedLandscapeRef,ResolvedLandscapeFinding,ResolvedLandscapeExample} from './technology-landscape';

export type ProductSelection={categoryId:string|'all';agentIds:readonly string[]|null};
export type CurrentState='released'|'preview-only'|'not-established';
export type ProductLeaf={agent:Agent;state:CurrentState;paths:ResolvedLandscapeRef[]};
export type LeafPrevalence={
 targetId:string;domainId:string;name:string;description:string;
 products:ProductLeaf[];population:number;released:number;previewOnly:number;notEstablished:number;
};
export type OutcomeComparison={
 outcome:ResolvedLandscapeFinding;examples:ResolvedLandscapeExample[];
 withoutNamedExample:Agent[];comparedAgents:number;leafPrevalence:LeafPrevalence[];
 comparisonState:'shared'|'single'|'none';
};
export const DEFAULT_OUTCOME='learning-save-and-reuse-a-procedure';
export const CURRENT_PREVALENCE_LIMIT='Current documented availability, not adoption, market share, exclusivity, or evidence of growth over time.';
export const TREND_LIMIT='Becoming standard is a historical question. This granular snapshot does not establish a comparable sequence of dated product observations; current prevalence is not proof of a trend.';
const compare=(a:string,b:string)=>a<b?-1:a>b?1:0;

/** null means all agents in the category; [] means none.
 * Unknown IDs cannot add products or silently reset an explicit cohort. */
export function selectCompetitiveAgents(catalog:Catalog,selection:ProductSelection):Agent[]{
 const selected=selection.agentIds===null?null:new Set(selection.agentIds);
 return catalog.agents.filter(a=>(selection.categoryId==='all'||selection.categoryId===a.categoryId)&&(!selected||selected.has(a.id)))
  .sort((a,b)=>compare(a.name,b.name)||compare(a.id,b.id));
}

/** Compare like leaf definitions only, retaining each exact path, scope and
 * lifecycle. A product has one mutually exclusive prevalence bucket even with
 * multiple eligible records or modes. No material-only/planned/latest-release
 * shortcut, and no crosswalk inheritance from legacy capability evidence. */
export function buildCompetitivePrevalence(projection:LandscapeProjection,context:EvidenceDetailContext,agents:readonly Agent[]):LeafPrevalence[]{
 const unique=Array.from(new Map(agents.filter(a=>projection.agentById.has(a.id)).map(a=>[a.id,projection.agentById.get(a.id)!])).values())
  .sort((a,b)=>compare(a.name,b.name)||compare(a.id,b.id));
 const cells=new Map(projection.cells.map(c=>[JSON.stringify([c.agentId,c.targetId]),c]));
 return Array.from(projection.leafById.values()).map(leaf=>{
  const products:ProductLeaf[]=unique.map(agent=>{
   const cell=cells.get(JSON.stringify([agent.id,leaf.id]));
   const paths:ResolvedLandscapeRef[]=[];
   for(const recordId of new Set(cell?.eligibleRecordIds??[])){
    const record=projection.recordById.get(recordId);
    if(!record)continue;
    const r=resolveLandscapeRef(projection,{agentId:agent.id,targetId:leaf.id,recordId,pathKey:record.pathKey},context);
    if(r.state==='resolved')paths.push(r);
   }
   paths.sort((a,b)=>compare(a.record.id,b.record.id));
   const state:CurrentState=paths.some(p=>p.record.lifecycle==='released')?'released':paths.some(p=>p.record.lifecycle==='beta-preview')?'preview-only':'not-established';
   return {agent,state,paths};
  });
  return {targetId:leaf.id,domainId:leaf.domainId,name:leaf.name,description:leaf.definition,
   products,population:products.length,released:products.filter(p=>p.state==='released').length,
   previewOnly:products.filter(p=>p.state==='preview-only').length,notEstablished:products.filter(p=>p.state==='not-established').length};
 }).sort((a,b)=>b.released-a.released||b.previewOnly-a.previewOnly||compare(a.name,b.name)||compare(a.targetId,b.targetId));
}

/** Narrow only the independently reviewed named examples. The larger
 * evidence census is relevant leaf breadth, never proof that all counted
 * products enable a multi-capability combined outcome. */
export function compareCompetitiveOutcome(outcome:ResolvedLandscapeFinding,agents:readonly Agent[],allLeaves:readonly LeafPrevalence[]):OutcomeComparison{
 const unique=Array.from(new Map(agents.map(a=>[a.id,a])).values());
 const selected=new Set(unique.map(a=>a.id));
 const examples=outcome.examples.filter(e=>selected.has(e.agentId));
 const named=new Set(examples.map(e=>e.agentId));
 const targets=new Set(outcome.examples.flatMap(e=>e.resolvedRefs.map(r=>r.record.targetId)));
 return {outcome,examples,withoutNamedExample:unique.filter(a=>!named.has(a.id)),comparedAgents:unique.length,
  leafPrevalence:allLeaves.filter(l=>targets.has(l.targetId)),comparisonState:named.size>=2?'shared':named.size===1?'single':'none'};
}
