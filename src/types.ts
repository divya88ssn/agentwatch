export type Category={id:string;name:string;description:string};
export type Source={id:string;label:string;url:string;method:'github'|'research';repository?:string};
export type Agent={id:string;name:string;provider:string;categoryId:string;positioning:string;classification:string;sources:Source[];roadmapStatus:string};
export type Status='released'|'prerelease'|'beta'|'announced'|'planned'|'withdrawn';
export type Entry={id:string;agentId:string;sourceId:string;date:string;version:string|null;title:string;summary:string;status:Status;url:string;checkedAt:string};
export type Coverage={status:'checked'|'partial'|'failed'|'pending';checkedAt:string;detail:string;lastSuccessAt?:string};
export type Catalog={schemaVersion:number;seedDate:string;categories:Category[];agents:Agent[]};
export type Dataset={schemaVersion:number;lastRun:string|null;coverage:Record<string,Coverage>;entries:Entry[]};
