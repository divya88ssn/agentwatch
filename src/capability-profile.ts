import type { Catalog, CapabilitiesDataset } from './types';

export type CapabilityTargetKind = 'legacy'|'v2-leaf'|'facet';
export type TaxonomyV2 = {
  schemaVersion: 1;
  domains: {id:string;name:string;description:string}[];
  leaves: {id:string;domainId:string;name:string;definition:string;excludes:string[]}[];
  legacyLinks: {legacyCapabilityId:string;leafIds:string[];facetIds?:string[];relation:'broader'|'related'|'equivalent'|'facet'|'retained';rationale:string}[];
  facets: {id:string;name:string;description:string}[];
};
export const capabilityTargetKey = (kind:CapabilityTargetKind,id:string) => JSON.stringify([kind,id]);
export type CanonicalProfileRow = {
  agentId:string; targetKind:'legacy'; targetId:string;
  name:string; description:string; assessment:'unverified';
  reason:string;
};
export type CanonicalAgentProfile = {
  agentId:string; groups:{theme:CapabilitiesDataset['themes'][number];rows:CanonicalProfileRow[]}[];
  totalCapabilities:number;
};
/** Skeleton only. Never infer mode/support from a release, crosswalk, or a leaf. C306 owns evidence projection. */
export function buildCanonicalProfiles(catalog:Pick<Catalog,'agents'>, taxonomy:CapabilitiesDataset):Map<string,CanonicalAgentProfile> {
  const result=new Map<string,CanonicalAgentProfile>();
  const themes=new Set(taxonomy.themes.map(t=>t.id));
  if(themes.size!==6||taxonomy.themes.length!==6||taxonomy.capabilities.length!==18||new Set(taxonomy.capabilities.map(c=>c.id)).size!==18||taxonomy.capabilities.some(c=>!themes.has(c.themeId))||taxonomy.themes.some(t=>!taxonomy.capabilities.some(c=>c.themeId===t.id))) throw new Error('Invalid canonical profile taxonomy');
  if(catalog.agents.length!==21||new Set(catalog.agents.map(a=>a.id)).size!==21) throw new Error('Invalid canonical roster');
  for(const agent of catalog.agents) {
    const groups=taxonomy.themes.map(theme=>({theme,rows:taxonomy.capabilities.filter(c=>c.themeId===theme.id).map(c=>({
      agentId:agent.id,targetKind:'legacy' as const,targetId:c.id,name:c.name,description:c.description,
      assessment:'unverified' as const,reason:'No independently reviewed scoped implementation path projected.'
    }))}));
    result.set(agent.id,{agentId:agent.id,groups,totalCapabilities:groups.reduce((n,g)=>n+g.rows.length,0)});
  }
  return result;
}
/** Discovery links only; typed destinations and no evidence status in this result. */
export function buildTaxonomyIndex(taxonomy:TaxonomyV2) {
  return {
    domains:new Map(taxonomy.domains.map(d=>[d.id,d])),
    targets:new Map<string,{kind:'v2-leaf'|'facet';id:string;label:string}>([
      ...taxonomy.leaves.map(l=>[capabilityTargetKey('v2-leaf',l.id),{kind:'v2-leaf' as const,id:l.id,label:l.name}] as const),
      ...taxonomy.facets.map(f=>[capabilityTargetKey('facet',f.id),{kind:'facet' as const,id:f.id,label:f.name}] as const)
    ]),
    links:new Map(taxonomy.legacyLinks.map(l=>[capabilityTargetKey('legacy',l.legacyCapabilityId),l]))
  };
}
