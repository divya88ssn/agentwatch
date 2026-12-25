import {readFile,writeFile,rename} from 'node:fs/promises';
import {resolve} from 'node:path';

export const statuses=['released','prerelease','beta','announced','planned','withdrawn'];
const coverageStatuses=['checked','partial','failed','pending'];
const assert=(x,msg)=>{if(!x)throw new Error(msg)};
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const nonempty=x=>typeof x==='string'&&x.trim().length>0;
export const isDate=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!Number.isNaN(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const checkDate=(x,label)=>assert(isDate(x),label+' must be a calendar date YYYY-MM-DD');
const keys=(x,allowed,label)=>{assert(object(x),label+' must be an object');assert(Object.keys(x).every(k=>allowed.includes(k)),label+' has unknown fields')};
const strings=(x,fields,label)=>fields.forEach(k=>assert(nonempty(x[k]),label+'.'+k+' must be nonempty'));
const https=(value,label)=>{assert(nonempty(value),label+' must be a URL');let u;try{u=new URL(value)}catch{throw new Error(label+' invalid URL')};assert(u.protocol==='https:'&&!u.username&&!u.password&&!u.port,label+' must be public HTTPS');return u};
const sameOrigin=(url,source)=>https(url,'Evidence URL').origin===https(source.url,'Registered URL').origin;
const ghPath=(url,repository)=>{const u=https(url,'GitHub URL');return u.hostname==='github.com'&&u.pathname.toLowerCase().startsWith('/'+repository.toLowerCase()+'/releases/')};
export function indexCatalog(catalog){
 keys(catalog,['schemaVersion','seedDate','categories','agents'],'Catalog');assert(catalog.schemaVersion===1,'Unsupported catalog schema');checkDate(catalog.seedDate,'seedDate');
 assert(Array.isArray(catalog.categories)&&Array.isArray(catalog.agents),'Catalog arrays required');
 const cats=new Set(),agents=new Map(),sources=new Map();
 for(const c of catalog.categories){keys(c,['id','name','description'],'Category');strings(c,['id','name','description'],'Category');assert(!cats.has(c.id),'Duplicate category '+c.id);cats.add(c.id)}
 for(const a of catalog.agents){keys(a,['id','name','provider','categoryId','positioning','classification','sources','roadmapStatus'],'Agent');strings(a,['id','name','provider','categoryId','positioning','classification','roadmapStatus'],'Agent');assert(cats.has(a.categoryId),'Unknown category '+a.categoryId);assert(!agents.has(a.id),'Duplicate agent '+a.id);agents.set(a.id,a);assert(Array.isArray(a.sources),'Agent sources required');
  for(const s of a.sources){keys(s,['id','label','url','method','repository'],'Source');strings(s,['id','label','url','method'],'Source');const u=https(s.url,'Source URL');assert(!sources.has(s.id),'Duplicate source '+s.id);assert(['github','research'].includes(s.method),'Unsupported source method '+s.method);
   if(s.method==='github'){assert(typeof s.repository==='string'&&/^[\w.-]+\/[\w.-]+$/.test(s.repository),'Valid GitHub repository required');assert(u.hostname==='github.com'&&u.pathname.replace(/\/$/,'').toLowerCase()==='/'+s.repository.toLowerCase()+'/releases','GitHub source mismatch')}
   else assert(s.repository===undefined,'Unexpected repository on research source');sources.set(s.id,{...s,agentId:a.id});
  }
 }
 return {cats,agents,sources}
}
export const versionKey=e=>e.version===null?null:e.agentId+'|'+e.version.trim().toLowerCase().replace(/^v(?=\d)/,'')+'|'+e.status;
export function checkEntry(e,sources){
 keys(e,['id','agentId','sourceId','date','version','title','summary','status','url','checkedAt'],'Entry');strings(e,['id','agentId','sourceId','title','summary','status','url'],'Entry');
 assert(e.id.startsWith(e.agentId+':'),'Entry ID must begin with agent ID');let s=sources.get(e.sourceId);assert(s&&s.agentId===e.agentId,'Evidence agent/source mismatch: '+e.id);assert(sameOrigin(e.url,s),'Unapproved source origin: '+e.url);
 if(s.method==='github')assert(ghPath(e.url,s.repository),'GitHub evidence must point to registered releases');
 assert(e.version===null||nonempty(e.version),'Version must be null or nonempty');assert(statuses.includes(e.status),'Invalid status');checkDate(e.date,'date');checkDate(e.checkedAt,'checkedAt');
 assert(e.status==='planned'||e.date<=e.checkedAt,'A historical event cannot be future-dated');return e
}
export function checkCoverage(c,sources){
 assert(object(c),'Coverage must be an object');
 for(const [id,v] of Object.entries(c)){assert(sources.has(id),'Unknown coverage source '+id);keys(v,['status','checkedAt','detail','lastSuccessAt'],'Coverage');strings(v,['status','detail'],'Coverage');assert(coverageStatuses.includes(v.status),'Invalid coverage status');checkDate(v.checkedAt,'checkedAt');if(v.lastSuccessAt!==undefined){checkDate(v.lastSuccessAt,'lastSuccessAt');assert(v.lastSuccessAt<=v.checkedAt,'lastSuccessAt cannot be after checkedAt')}}
}
export function validate(catalog,dataset){
 const {sources}=indexCatalog(catalog);keys(dataset,['schemaVersion','lastRun','coverage','entries'],'Dataset');assert(dataset.schemaVersion===1,'Unsupported dataset schema');if(dataset.lastRun!==null)assert(nonempty(dataset.lastRun)&&!Number.isNaN(Date.parse(dataset.lastRun)),'Invalid lastRun');checkCoverage(dataset.coverage,sources);assert(Array.isArray(dataset.entries),'Entries array required');
 let ids=new Set(),versions=new Set();for(const e of dataset.entries){checkEntry(e,sources);assert(!ids.has(e.id),'Duplicate entry ID '+e.id);ids.add(e.id);let k=versionKey(e);if(k){assert(!versions.has(k),'Duplicate release version/status '+k);versions.add(k)}}
 return dataset
}
export function mergeEntries(previous,incoming){
 const byId=new Map(previous.map(e=>[e.id,e])),byVersion=new Map(previous.map(e=>[versionKey(e),e]).filter(([k])=>k));
 for(const e of incoming){const prior=byId.get(e.id)||byVersion.get(versionKey(e));if(prior)continue;byId.set(e.id,e);const k=versionKey(e);if(k)byVersion.set(k,e)}
 return [...byId.values()].sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id));
}
export function coverageResult(previous,status,checkedAt,detail){
 const lastSuccessAt=status==='checked'?checkedAt:previous?.lastSuccessAt??(previous?.status==='checked'?previous.checkedAt:undefined);
 return {status,checkedAt,detail,...(lastSuccessAt?{lastSuccessAt}:{})}
}
export const readJson=async(path)=>JSON.parse(await readFile(path,'utf8'));
export async function writeJson(path,value){const out=resolve(path),temp=out+'.'+process.pid+'.tmp';await writeFile(temp,JSON.stringify(value,null,2)+'\n');await rename(temp,out)}
export function options(args,allowed){const out={};for(let i=0;i<args.length;i+=2){const key=args[i];assert(allowed.includes(key)&&i+1<args.length&&!out[key]&&!args[i+1].startsWith('--'),'Invalid argument: '+key);out[key]=args[i+1]}return out}
