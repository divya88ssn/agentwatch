// Additive read-only Phase 3B.3 historical intelligence. Canonical history is not a
// proxy for current support, granular capability assessments, or actual usage.
import type {Agent, Catalog, CapabilitiesDataset, Dataset, Entry, ChangesDataset, FeatureChange, MappingsDataset, ReleaseAnalysis, Status} from './types';

export type EvolutionInputs={catalog:Catalog;releases:Dataset;changes:ChangesDataset;mappings:MappingsDataset;capabilities:CapabilitiesDataset};
type Mapping=MappingsDataset['mappings'][number];
export type EvolutionChange={change:FeatureChange;release:Entry;agent:Agent;analysis:ReleaseAnalysis;direct:Mapping[];inferred:Mapping[]};
export type EvolutionRelease={release:Entry;agent:Agent;analysis:ReleaseAnalysis|null;events:EvolutionChange[]};
export type EvolutionProjection={inputs:EvolutionInputs;releases:EvolutionRelease[];events:EvolutionChange[];agentById:Map<string,Agent>;eventById:Map<string,EvolutionChange>;capabilityById:Map<string,CapabilitiesDataset['capabilities'][number]>};
export type EvolutionFilter={categoryId:string;agentId:string;capabilityId:string;from:string;to:string;status:'all'|Status;kind:'all'|FeatureChange['kind'];includeInferred:boolean};
export const emptyEvolutionFilter:EvolutionFilter={categoryId:'all',agentId:'all',capabilityId:'all',from:'',to:'',status:'all',kind:'all',includeInferred:false};
export type EvolutionMilestone={id:string;changeId:string;releaseId:string;agentId:string;capabilityId:string;headline:string;enabledBehavior:string;practicalSignificance:string;limitations:string};
export type EvolutionDataset={schemaVersion:1;baselineCommit:string;authorityFingerprint:string;reviewStatus:'pending'|'reviewed';reviewedAt:string;reviewRef:string;milestones:EvolutionMilestone[]};
export type ResolvedMilestone=EvolutionMilestone&{event:EvolutionChange};
const need=(ok:unknown,reason:string)=>{if(!ok)throw new Error('Evolution: '+reason)};
const safeText=(x:unknown):x is string=>typeof x==='string'&&x.trim()===x&&x.length>0&&x.length<=8192&&!/[\x00-\x1f\x7f]/.test(x)&&!/<\/?[a-zA-Z][^>]*>/.test(x);
const exact=(x:unknown,keys:string[])=>Boolean(x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.prototype.hasOwnProperty.call(x,k)));
const date=(x:unknown):x is string=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const cmp=(a:string,b:string)=>a<b?-1:a>b?1:0;
const releaseCmp=(a:Entry,b:Entry)=>cmp(a.date,b.date)||cmp(a.id,b.id);
const eventCmp=(a:EvolutionChange,b:EvolutionChange)=>releaseCmp(a.release,b.release)||cmp(a.change.id,b.change.id);
const index=<T>(xs:readonly T[],key:(x:T)=>string,label:string)=>{const m=new Map<string,T>();for(const x of xs){const k=key(x);need(safeText(k)&&!m.has(k),'duplicate/invalid '+label+' '+k);m.set(k,x)}return m};
export function safeEvolutionUrl(raw:string):string{
 const url=new URL(raw);
 need(url.protocol==='https:'&&!url.username&&!url.password&&!url.port,'unsafe evidence URL');
 return raw;
}
export function buildEvolutionProjection(inputs:EvolutionInputs):EvolutionProjection{
 const {catalog,releases,changes,mappings,capabilities}=inputs;
 const agentById=index(catalog.agents,a=>a.id,'agent');
 const categoryById=index(catalog.categories,c=>c.id,'category');
 need(catalog.agents.every(a=>categoryById.has(a.categoryId)),'foreign agent category');
 const capabilityById=index(capabilities.capabilities,c=>c.id,'canonical capability');
 const themeById=index(capabilities.themes,t=>t.id,'theme');
 need(capabilities.capabilities.every(c=>themeById.has(c.themeId)),'foreign canonical capability theme');
 const releaseById=index(releases.entries,r=>r.id,'release');
 const analysisByRelease=index(changes.releaseAnalyses,a=>a.releaseId,'analysis');
 const changeById=index(changes.changes,c=>c.id,'change');
 const sourceById=index(catalog.agents.flatMap(a=>a.sources.map(s=>({...s,agentId:a.id}))),s=>s.id,'source');
 for(const r of releaseById.values()){
  need(agentById.has(r.agentId)&&sourceById.get(r.sourceId)?.agentId===r.agentId&&r.id.startsWith(r.agentId+':'),'foreign release identity '+r.id);
  need(date(r.date)&&date(r.checkedAt)&&(r.status==='planned'||r.date<=r.checkedAt)&&['released','prerelease','beta','announced','planned','withdrawn'].includes(r.status),'invalid release date/status '+r.id);
  const source=sourceById.get(r.sourceId)!;
  const releaseURL=new URL(safeEvolutionUrl(r.url));
  need(releaseURL.origin===new URL(safeEvolutionUrl(source.url)).origin,'unregistered release source '+r.id);
  if(source.method==='github')need(releaseURL.hostname==='github.com'&&Boolean(source.repository)&&releaseURL.pathname.toLowerCase().startsWith('/'+source.repository!.toLowerCase()+'/releases/'),'unregistered GitHub release path '+r.id);
 }
 function approvedOrigin(agent:Agent,url:string){return agent.sources.some(s=>new URL(safeEvolutionUrl(s.url)).origin===new URL(safeEvolutionUrl(url)).origin)}
 for(const a of analysisByRelease.values()){
  const r=releaseById.get(a.releaseId);need(r&&['analyzed','partial','no_material_changes','unavailable'].includes(a.status)&&date(a.checkedAt)&&(r.status==='planned'||r.date<=a.checkedAt),'invalid release analysis '+a.releaseId);
  need(a.sourceUrl===r!.url&&approvedOrigin(agentById.get(r!.agentId)!,a.sourceUrl),'unregistered analysis source '+a.releaseId);
 }
 const byChange=new Map<string,Mapping[]>(),seen=new Set<string>();
 for(const m of mappings.mappings){
  const key=JSON.stringify([m.changeId,m.capabilityId]);need(!seen.has(key)&&changeById.has(m.changeId)&&capabilityById.has(m.capabilityId)&&['direct','inferred'].includes(m.relevance),'duplicate/foreign historical mapping '+key);
  seen.add(key);const arr=byChange.get(m.changeId)??[];arr.push(m);byChange.set(m.changeId,arr);
 }
 const eventById=new Map<string,EvolutionChange>(),byRelease=new Map<string,EvolutionChange[]>();
 for(const change of changeById.values()){
  const release=releaseById.get(change.releaseId),analysis=analysisByRelease.get(change.releaseId);
  need(release&&analysis&&['analyzed','partial'].includes(analysis.status),'orphan or unreviewed change '+change.id);
  need(['added','improved','fixed','removed','security','other'].includes(change.kind),'invalid change kind '+change.id);
  const agent=agentById.get(release!.agentId)!;need(change.sourceUrl===release!.url&&approvedOrigin(agent,change.sourceUrl),'unregistered change source '+change.id);
  const ms=(byChange.get(change.id)??[]).sort((a,b)=>cmp(a.capabilityId,b.capabilityId));
  const event={change,release:release!,analysis:analysis!,agent,direct:ms.filter(m=>m.relevance==='direct'),inferred:ms.filter(m=>m.relevance==='inferred')};
  eventById.set(change.id,event);const rows=byRelease.get(release!.id)??[];rows.push(event);byRelease.set(release!.id,rows);
 }
 return {inputs,agentById,capabilityById,eventById,events:[...eventById.values()].sort(eventCmp),releases:[...releaseById.values()].sort(releaseCmp).map(release=>({release,agent:agentById.get(release.agentId)!,analysis:analysisByRelease.get(release.id)??null,events:(byRelease.get(release.id)??[]).sort(eventCmp)}))};
}
export function validateEvolutionFilter(proj:EvolutionProjection,f:EvolutionFilter):string|null{
 if(f.categoryId!=='all'&&!proj.inputs.catalog.categories.some(c=>c.id===f.categoryId))return 'Unknown category';
 if(f.agentId!=='all'&&(!proj.agentById.has(f.agentId)||f.categoryId!=='all'&&proj.agentById.get(f.agentId)?.categoryId!==f.categoryId))return 'Agent is outside selected category';
 if(f.capabilityId!=='all'&&!proj.capabilityById.has(f.capabilityId))return 'Unknown historical capability';
 if(f.from&&!date(f.from)||f.to&&!date(f.to)||f.from&&f.to&&f.from>f.to)return 'Enter a valid date range (from precedes to).';
 if(f.status!=='all'&&!['released','prerelease','beta','announced','planned','withdrawn'].includes(f.status)||f.kind!=='all'&&!['added','improved','fixed','removed','security','other'].includes(f.kind))return 'Unknown change or release status';
 return null;
}
export function selectEvolution(proj:EvolutionProjection,f:EvolutionFilter){
 const error=validateEvolutionFilter(proj,f);if(error)return {error,events:[],releases:[],agents:[]};
 const agents=proj.inputs.catalog.agents.filter(a=>(f.categoryId==='all'||a.categoryId===f.categoryId)&&(f.agentId==='all'||a.id===f.agentId));
 const agentIds=new Set(agents.map(a=>a.id));
 const matchingReleases=proj.releases.filter(({agent,release})=>agentIds.has(agent.id)&&(!f.from||release.date>=f.from)&&(!f.to||release.date<=f.to)&&(f.status==='all'||release.status===f.status));
 const events=matchingReleases.flatMap(r=>r.events).filter(e=>(f.kind==='all'||e.change.kind===f.kind)&&(f.capabilityId==='all'||e.direct.some(m=>m.capabilityId===f.capabilityId)||f.includeInferred&&e.inferred.some(m=>m.capabilityId===f.capabilityId))).sort(eventCmp);
 const eventReleaseIds=new Set(events.map(e=>e.release.id));
 return {error:null,agents,events,releases:matchingReleases.filter(r=>f.kind==='all'&&f.capabilityId==='all'||eventReleaseIds.has(r.release.id))};
}
export function evolutionCoverage(proj:EvolutionProjection){
 return proj.inputs.catalog.agents.map(agent=>{
  const events=proj.events.filter(e=>e.agent.id===agent.id),rows=proj.releases.filter(r=>r.agent.id===agent.id);
  return {agent,releases:rows.length,analyzed:rows.filter(r=>r.analysis?.status==='analyzed').length,partial:rows.filter(r=>r.analysis?.status==='partial').length,notAnalyzed:rows.filter(r=>!r.analysis||r.analysis.status==='unavailable').length,otherReviewed:rows.filter(r=>r.analysis?.status==='no_material_changes').length,changes:events.length,directChanges:events.filter(e=>e.direct.length>0).length};
 });
}
// Canonical parsed JSON fingerprint. Includes the exact history inputs, not any
// changing wall-clock or untrusted remote fetch. Refresh invalidates prose only.
const canonical=(x:unknown):unknown=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).sort(([a],[b])=>cmp(a,b)).map(([k,v])=>[k,canonical(v)])):x;
export const evolutionSnapshotText=(input:EvolutionInputs)=>JSON.stringify(canonical(input));
export async function evolutionFingerprint(input:EvolutionInputs,subtle=globalThis.crypto?.subtle):Promise<string|null>{
 if(!subtle)return null;try{return Array.from(new Uint8Array(await subtle.digest('SHA-256',new TextEncoder().encode(evolutionSnapshotText(input)))),n=>n.toString(16).padStart(2,'0')).join('')}catch{return null}
}
export function assertEvolutionEditorialShape(dataset:unknown,allowPending=false):EvolutionDataset{
 need(exact(dataset,['schemaVersion','baselineCommit','authorityFingerprint','reviewStatus','reviewedAt','reviewRef','milestones']),'invalid semantic dataset fields');
 const d=dataset as EvolutionDataset;
 need(d.schemaVersion===1&&/^[a-f0-9]{40}$/.test(d.baselineCommit)&&/^[a-f0-9]{64}$/.test(d.authorityFingerprint),'invalid semantic dataset identity');
 need(d.reviewStatus==='reviewed'&&date(d.reviewedAt)&&safeText(d.reviewRef)||allowPending&&d.reviewStatus==='pending'&&d.reviewedAt===''&&d.reviewRef==='','independent semantic review required');
 need(Array.isArray(d.milestones)&&d.milestones.length>0,'missing semantic milestones');
 const ids=new Set<string>(),changes=new Set<string>();
 for(const m of d.milestones){
  need(exact(m,['id','changeId','releaseId','agentId','capabilityId','headline','enabledBehavior','practicalSignificance','limitations'])&&[m.id,m.changeId,m.releaseId,m.agentId,m.capabilityId,m.headline,m.enabledBehavior,m.practicalSignificance,m.limitations].every(safeText),'invalid milestone fields');
  need(!ids.has(m.id)&&!changes.has(m.changeId),'duplicate milestone or change '+m.id);ids.add(m.id);changes.add(m.changeId);
 }
 return d;
}
export function resolveEvolutionMilestones(dataset:unknown,proj:EvolutionProjection,fingerprint:string|null,allowPending=false):ResolvedMilestone[]{
 const d=assertEvolutionEditorialShape(dataset,allowPending);
 need(fingerprint!==null&&fingerprint===d.authorityFingerprint,'historical snapshot changed or could not be verified; semantic review required');
 const ms=d.milestones.map(m=>{
  const event=proj.eventById.get(m.changeId);
  need(event&&event.release.id===m.releaseId&&event.agent.id===m.agentId&&event.direct.some(x=>x.capabilityId===m.capabilityId),'mismatched milestone provenance '+m.id);
  need(event!.release.status==='released'&&['added','improved'].includes(event!.change.kind),'nonreleased or nonpositive change cannot establish enabled behavior '+m.id);
  return {...m,event:event!};
 });
 return ms.sort((a,b)=>eventCmp(a.event,b.event));
}

// Owner UX amendment (TE-R1): chronological quarters are display sections,
// not filters. Group by existing canonical IDs, never granular capabilities.
export type CanonicalAssociation={
 theme:CapabilitiesDataset['themes'][number];
 capabilities:{capability:CapabilitiesDataset['capabilities'][number];relevance:'direct'|'inferred';rationale:string}[];
};
export function canonicalAssociations(proj:EvolutionProjection,event:EvolutionChange):CanonicalAssociation[]{
 const byCapability=new Map([...event.direct,...event.inferred].map(m=>[m.capabilityId,m]));
 return proj.inputs.capabilities.themes.flatMap(theme=>{
  const capabilities=proj.inputs.capabilities.capabilities.filter(c=>c.themeId===theme.id&&byCapability.has(c.id)).map(capability=>{
   const m=byCapability.get(capability.id)!;
   return {capability,relevance:m.relevance,rationale:m.rationale};
  });
  return capabilities.length?[{theme,capabilities}]:[];
 });
}
export type EvolutionQuarter={
 key:string;year:number;quarter:number;releases:EvolutionRelease[];
 changes:number;unmapped:number;withoutAnalysis:number;
 groups:{theme:CapabilitiesDataset['themes'][number];changes:number;capabilities:{capability:CapabilitiesDataset['capabilities'][number];direct:number;inferred:number}[]}[];
};
export function buildAgentTimeline(proj:EvolutionProjection,agentId:string):EvolutionQuarter[]{
 if(!proj.agentById.has(agentId))return [];
 const partitions=new Map<string,EvolutionRelease[]>();
 for(const row of proj.releases){
  if(row.agent.id!==agentId)continue;
  const year=row.release.date.slice(0,4),quarter=Math.ceil(Number(row.release.date.slice(5,7))/3);
  const key=year+'-Q'+quarter;
  const rows=partitions.get(key)??[];rows.push(row);partitions.set(key,rows);
 }
 return [...partitions.entries()].sort(([a],[b])=>cmp(a,b)).map(([key,releases])=>{
  const events=releases.flatMap(r=>r.events);
  const associations=events.map(event=>canonicalAssociations(proj,event));
  const groups=proj.inputs.capabilities.themes.map(theme=>{
   const perGroup=associations.flatMap(xs=>xs.filter(x=>x.theme.id===theme.id));
   const capabilities=proj.inputs.capabilities.capabilities.filter(c=>c.themeId===theme.id).map(capability=>{
    const refs=perGroup.flatMap(x=>x.capabilities.filter(m=>m.capability.id===capability.id));
    return {capability,direct:refs.filter(m=>m.relevance==='direct').length,inferred:refs.filter(m=>m.relevance==='inferred').length};
   }).filter(x=>x.direct+x.inferred>0);
   return {theme,changes:perGroup.length,capabilities};
  });
  return {key,year:Number(key.slice(0,4)),quarter:Number(key.at(-1)),releases,changes:events.length,
   unmapped:associations.filter(xs=>xs.length===0).length,
   withoutAnalysis:releases.filter(r=>!r.analysis||r.analysis.status==='unavailable').length,groups};
 });
}

// QF02: quarter-first comparison; reuses exact historical joins, never
// infers capability support or introduces release records from a gap.
export type ComparativeMappedChange={event:EvolutionChange;capabilities:CanonicalAssociation['capabilities']};
export type ComparativeRelease={row:EvolutionRelease;changes:ComparativeMappedChange[]};
export type ComparativeGroup={theme:CapabilitiesDataset['themes'][number];changes:number|null;agents:{agent:Agent;releases:ComparativeRelease[]}[]};
export type ComparativeQuarter={
 key:string;year:number;quarter:number;releases:EvolutionRelease[];releaseAgents:Agent[];
 changes:number;withoutAnalysis:number;partial:number;unmapped:number;groups:ComparativeGroup[];
};
export type ComparativeLane={category:Catalog['categories'][number];agents:Agent[];quarters:ComparativeQuarter[]};
const quarterKey=(r:Entry)=>r.date.slice(0,4)+'-Q'+Math.ceil(Number(r.date.slice(5,7))/3);
export function buildComparativeTimeline(proj:EvolutionProjection):ComparativeLane[]{
 const {catalog,capabilities}=proj.inputs;
 return catalog.categories.map(category=>{
  const agents=catalog.agents.filter(a=>a.categoryId===category.id);
  const eligible=new Set(agents.map(a=>a.id));
  const rows=proj.releases.filter(r=>eligible.has(r.agent.id));
  const partitions=new Map<string,EvolutionRelease[]>();
  for(const row of rows){const key=quarterKey(row.release),bucket=partitions.get(key)??[];bucket.push(row);partitions.set(key,bucket)}
  const quarters:ComparativeQuarter[]=[];
  if(rows.length)for(let year=Number(rows[rows.length-1].release.date.slice(0,4));year>=Number(rows[0].release.date.slice(0,4));year--){
   for(let quarter=4;quarter>=1;quarter--){
    const key=year+'-Q'+quarter,releases=[...(partitions.get(key)??[])].reverse();
    // Each event is visited once; each exact theme association enters its
    // category once, with all mapped capabilities and relevance intact.
    const grouped=new Map<string,Map<string,{agent:Agent;releases:Map<string,ComparativeRelease>}>>();
    let unmapped=0,changes=0;
    for(const row of releases)for(const event of row.events){
     changes++;
     const associations=canonicalAssociations(proj,event);
     if(!associations.length)unmapped++;
     for(const association of associations){
      const group=grouped.get(association.theme.id)??new Map();
      grouped.set(association.theme.id,group);
      const agentGroup=group.get(row.agent.id)??{agent:row.agent,releases:new Map<string,ComparativeRelease>()};
      group.set(row.agent.id,agentGroup);
      const releaseGroup=agentGroup.releases.get(row.release.id)??{row,changes:[]};
      agentGroup.releases.set(row.release.id,releaseGroup);
      releaseGroup.changes.push({event,capabilities:association.capabilities});
     }
    }
    const groups=capabilities.themes.map(theme=>{
     const mappedAgents=[...(grouped.get(theme.id)?.values()??[])].map(a=>({agent:a.agent,releases:[...a.releases.values()]}));
     return {theme,changes:releases.length?mappedAgents.reduce((n,a)=>n+a.releases.reduce((m,r)=>m+r.changes.length,0),0):null,agents:mappedAgents};
    });
    const releaseAgentIds=new Set(releases.map(r=>r.agent.id));
    quarters.push({key,year,quarter,releases,releaseAgents:agents.filter(a=>releaseAgentIds.has(a.id)),changes,unmapped,
     withoutAnalysis:releases.filter(r=>!r.analysis||r.analysis.status==='unavailable').length,
     partial:releases.filter(r=>r.analysis?.status==='partial').length,groups});
   }
  }
  return {category,agents,quarters};
 });
}
