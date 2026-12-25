import type {Catalog, Dataset, ChangesDataset, CapabilitiesDataset, WorkflowsDataset, MappingsDataset, FeatureChange, Entry} from './types';

export type EvidenceState = 'direct' | 'conditional' | 'unknown';
export type Evidence = {
  change: FeatureChange;
  release: Entry;
  mapping: MappingsDataset['mappings'][number];
};
export type Assessment = {state: EvidenceState; reason: string; evidence?: Evidence; history: Evidence[]};

export const newest = (entries: Entry[]) => [...entries].sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id));
const sortEvidence=(a:Evidence,b:Evidence)=>b.release.date.localeCompare(a.release.date)||a.release.id.localeCompare(b.release.id)||a.change.id.localeCompare(b.change.id);
const add = <T,>(map:Map<string,T[]>,key:string,value:T) => {
  const list=map.get(key);
  if(list) list.push(value); else map.set(key,[value]);
};
const pair=(a:string,b:string)=>JSON.stringify([a,b]);

export function buildIntelligence(catalog:Catalog,releases:Dataset,changes:ChangesDataset,capabilities:CapabilitiesDataset,workflows:WorkflowsDataset,mappings:MappingsDataset) {
  const agents=new Map(catalog.agents.map(a=>[a.id,a]));
  const releaseById=new Map(releases.entries.map(e=>[e.id,e]));
  const releaseByAgent=new Map<string,Entry[]>();
  for(const entry of newest(releases.entries)) add(releaseByAgent,entry.agentId,entry);
  const analysesByRelease=new Map(changes.releaseAnalyses.map(a=>[a.releaseId,a]));
  const changesById=new Map(changes.changes.map(c=>[c.id,c]));
  const changesByRelease=new Map<string,FeatureChange[]>();
  for(const change of changes.changes) add(changesByRelease,change.releaseId,change);
  const themeById=new Map(capabilities.themes.map(t=>[t.id,t]));
  const capabilityById=new Map(capabilities.capabilities.map(c=>[c.id,c]));
  const workflowById=new Map(workflows.workflows.map(w=>[w.id,w]));
  const capabilitiesByTheme=new Map<string,CapabilitiesDataset['capabilities']>();
  for(const capability of capabilities.capabilities) add(capabilitiesByTheme,capability.themeId,capability);
  const mappingByChange=new Map<string,MappingsDataset['mappings']>();
  const evidenceByCapability=new Map<string,Evidence[]>();
  const evidenceByAgentCapability=new Map<string,Evidence[]>();
  for(const mapping of mappings.mappings) {
    const change=changesById.get(mapping.changeId);
    const release=change&&releaseById.get(change.releaseId);
    if(!change||!release||!agents.has(release.agentId)||!capabilityById.has(mapping.capabilityId)) continue;
    const evidence={change,release,mapping};
    add(mappingByChange,change.id,mapping);
    add(evidenceByCapability,mapping.capabilityId,evidence);
    add(evidenceByAgentCapability,pair(release.agentId,mapping.capabilityId),evidence);
  }
  for(const rows of evidenceByCapability.values()) rows.sort(sortEvidence);
  for(const rows of evidenceByAgentCapability.values()) rows.sort(sortEvidence);
  return {agents,releaseById,releaseByAgent,analysesByRelease,changesByRelease,themeById,capabilityById,workflowById,capabilitiesByTheme,mappingByChange,evidenceByCapability,evidenceByAgentCapability};
}
export type IntelligenceIndex=ReturnType<typeof buildIntelligence>;

export function coverageFor(index:IntelligenceIndex,agentId:string) {
  const entries=(index.releaseByAgent.get(agentId)??[]).filter(e=>e.status!=='planned');
  let full=0,partial=0,unavailable=0;
  for(const e of entries) {
    const status=index.analysesByRelease.get(e.id)?.status;
    if(status==='analyzed'||status==='no_material_changes') full++;
    if(status==='partial') partial++;
    if(status==='unavailable') unavailable++;
  }
  return {total: entries.length,full,partial,unavailable,unanalyzed:entries.length-full-partial-unavailable};
}

export function assessEvidence(history:Evidence[]):Assessment {
  const ordered=[...history].sort(sortEvidence);
  const enabling=(e:Evidence)=>e.change.kind==='added'||e.change.kind==='improved';
  const positive=ordered.find(e=>enabling(e)&&e.mapping.relevance==='direct'&&e.release.status==='released');
  const removal=ordered.find(e=>e.change.kind==='removed'||e.release.status==='withdrawn');
  if(removal&&(!positive||removal.release.date>=positive.release.date)) {
    return {state:'conditional',reason:'Latest relevant evidence includes a removal or withdrawal; current availability needs verification.',evidence:removal,history:ordered};
  }
  if(positive) return {state:'direct',reason:'Direct addition or improvement in a released version; current deployment and workflow execution are not independently tested.',evidence:positive,history:ordered};
  const conditional=ordered.find(e=>enabling(e));
  if(conditional) return {state:'conditional',reason:conditional.mapping.relevance==='inferred'?'Analyst-inferred relevance; direct support needs verification.':'Non-stable or forward-looking evidence; released availability is not verified.',evidence:conditional,history:ordered};
  return {state:'unknown',reason:ordered.length?'Recorded fixes, security or other changes alone do not establish capability support.':'No mapped evidence in this snapshot; absence is not proof of lack of support.',evidence:ordered[0],history:ordered};
}
export function assessCapability(index:IntelligenceIndex,agentId:string,capabilityId:string):Assessment {
  return assessEvidence(index.evidenceByAgentCapability.get(pair(agentId,capabilityId))??[]);
}
export function groupChanges(index:IntelligenceIndex,releaseId:string) {
  const groups=new Map<string,FeatureChange[]>();
  for(const change of index.changesByRelease.get(releaseId)??[]) {
    const themes=new Set((index.mappingByChange.get(change.id)??[]).map(m=>index.capabilityById.get(m.capabilityId)?.themeId).filter(Boolean));
    // Every change appears exactly once; all mappings remain visible as labels.
    const key=themes.size>1?'multiple':themes.size===1?[...themes][0]!:'unmapped';
    add(groups,key,change);
  }
  return [...groups.entries()].map(([themeId,changes])=>({
    name:index.themeById.get(themeId)?.name??(themeId==='multiple'?'Cross-theme changes':'Unclassified changes'),changes
  }));
}
export function assessWorkflow(index:IntelligenceIndex,agentId:string,workflowId:string) {
  const requirements=(index.workflowById.get(workflowId)?.requiredCapabilityIds??[]).map(id=>({
    capability:index.capabilityById.get(id),
    id,
    assessment:assessCapability(index,agentId,id)
  }));
  return {requirements,direct:requirements.filter(r=>r.assessment.state==='direct').length,conditional:requirements.filter(r=>r.assessment.state==='conditional').length,unknown:requirements.filter(r=>r.assessment.state==='unknown').length};
}

// Count each distinct workflow step once; a documented source takes precedence over conditional evidence.
export function workflowProofCounts(steps:{id:string}[],proofs:{stepId:string;availability:'documented'|'conditional'}[]) {
 const counts={documented:0,conditional:0,unknown:0};
 for(const {id} of steps){
  const records=proofs.filter(p=>p.stepId===id);
  if(records.some(p=>p.availability==='documented'))counts.documented++;
  else if(records.some(p=>p.availability==='conditional'))counts.conditional++;
  else counts.unknown++;
 }
 return counts;
}
