export type Category={id:string;name:string;description:string};
export type Source={id:string;label:string;url:string;method:'github'|'research';repository?:string};
export type Agent={id:string;name:string;provider:string;categoryId:string;positioning:string;classification:string;sources:Source[];roadmapStatus:string};
export type Status='released'|'prerelease'|'beta'|'announced'|'planned'|'withdrawn';
export type Entry={id:string;agentId:string;sourceId:string;date:string;version:string|null;title:string;summary:string;status:Status;url:string;checkedAt:string};
export type Coverage={status:'checked'|'partial'|'failed'|'pending';checkedAt:string;detail:string;lastSuccessAt?:string};
export type Catalog={schemaVersion:number;seedDate:string;categories:Category[];agents:Agent[]};
export type Dataset={schemaVersion:number;lastRun:string|null;coverage:Record<string,Coverage>;entries:Entry[]};

// Phase 2 intelligence contracts. Keep source release history immutable; join via releaseId.
export type ReleaseAnalysis={releaseId:string;status:'analyzed'|'partial'|'no_material_changes'|'unavailable';summary:string;checkedAt:string;sourceUrl:string;sourceFingerprint?:string};
export type FeatureChange={id:string;releaseId:string;title:string;summary:string;kind:'added'|'improved'|'fixed'|'removed'|'security'|'other';sourceUrl:string;evidenceNote:string};
export type ChangesDataset={schemaVersion:1;releaseAnalyses:ReleaseAnalysis[];changes:FeatureChange[]};
export type CapabilitiesDataset={schemaVersion:1;themes:{id:string;name:string;description:string}[];capabilities:{id:string;themeId:string;name:string;description:string}[]};
export type WorkflowsDataset={schemaVersion:1;workflows:{id:string;name:string;description:string;requiredCapabilityIds:string[];limitations:string}[]};
export type MappingsDataset={schemaVersion:1;mappings:{changeId:string;capabilityId:string;relevance:'direct'|'inferred';rationale:string}[]};
