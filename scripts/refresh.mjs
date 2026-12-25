import {pathToFileURL} from 'node:url';
import {indexCatalog,validate,readJson,writeJson,mergeEntries,coverageResult,options,checkEntry} from './data.mjs';
export async function collectGithub(source,{fetcher=fetch,maxPages=5,perPage=100,timeout=12000,checkedAt,token}={}){
 const entries=[];
 for(let page=1;page<=maxPages;page++){
  try{
   const headers={Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'AgentWatch'};
   if(token) headers.Authorization='Bearer '+token;
   const response=await fetcher('https://api.github.com/repos/'+source.repository+'/releases?per_page='+perPage+'&page='+page,{headers,signal:AbortSignal.timeout(timeout),redirect:'error'});
   if(!response.ok)throw Error('HTTP '+response.status+(response.status===403||response.status===429?' (rate limit or access restriction)':''));
   const records=await response.json();if(!Array.isArray(records))throw Error('Unexpected GitHub response');
   for(const r of records){
    if(r.draft) continue;
    if(typeof r.tag_name!=='string'||!r.tag_name||!r.published_at||typeof r.id!=='number')throw Error('Invalid GitHub release record');
    const date=r.published_at.slice(0,10);
    entries.push({id:source.agentId+':github-'+r.id,agentId:source.agentId,sourceId:source.id,date,version:r.tag_name,title:r.name?.trim()||r.tag_name,summary:'Official GitHub '+(r.prerelease?'prerelease':'release')+' '+r.tag_name+'. See linked release notes for details.',status:r.prerelease?'prerelease':'released',url:r.html_url,checkedAt})
   }
   if(records.length<perPage)return {entries,status:'checked',detail:'Reached end of public GitHub releases ('+entries.length+' records read).'};
  }catch(e){return {entries,status:entries.length?'partial':'failed',detail:'Page '+page+': '+(e.name==='TimeoutError'?'Timed out':e.message)}}
 }
 return {entries,status:'partial',detail:'Page limit reached; older results may be missing.'}
}
export async function refreshDataset(catalog,previous,{now=new Date().toISOString(),fetcher=fetch,maxPages=5,token}={}){
 validate(catalog,previous);const {sources}=indexCatalog(catalog),checkedAt=now.slice(0,10),coverage={...previous.coverage};let incoming=[];
 for(const source of sources.values()){
  if(source.method!=='github')continue;
  let outcome=await collectGithub(source,{checkedAt,fetcher,maxPages,token});
  try{outcome.entries.forEach(e=>checkEntry(e,sources));incoming.push(...outcome.entries)}catch(e){outcome={status:'failed',detail:'Rejected source payload: '+e.message}}
  coverage[source.id]=coverageResult(coverage[source.id],outcome.status,checkedAt,outcome.detail)
 }
 const result={schemaVersion:1,lastRun:now,coverage,entries:mergeEntries(previous.entries,incoming)};
 return validate(catalog,result)
}
async function main(){
 const argv=options(process.argv.slice(2),['--catalog','--dataset','--output']);
 const catalog=await readJson(argv['--catalog']??'data/catalog.json'),previous=await readJson(argv['--dataset']??'data/releases.json'),output=argv['--output']??'data/releases.candidate.json';
 const updated=await refreshDataset(catalog,previous,{token:process.env.AGENTWATCH_GITHUB_TOKEN});
 await writeJson(output,updated);console.log('Candidate '+output+': '+(updated.entries.length-previous.entries.length)+' new entries');
 for(const s of indexCatalog(catalog).sources.values())if(s.method==='github')console.log(s.id+': '+updated.coverage[s.id].status+'; '+updated.coverage[s.id].detail);
 console.log('Research sources require separate source-backed evidence batch. No commit made.');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) main().catch(e=>{console.error(e.message);process.exitCode=1});
