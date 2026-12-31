import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import {AUXILIARIES,retrieveAuxiliary,compareAuxiliary,auxiliaryMetadataDigest} from './source-auxiliary-feeds.mjs';
const ids=process.argv.slice(2);
if(!ids.length||new Set(ids).size!==ids.length||ids.some(x=>!Object.hasOwn(AUXILIARIES,x)))throw Error('Usage: node scripts/source-auxiliary-cli.mjs '+Object.keys(AUXILIARIES).join('|'));
await mkdir('.evidence',{recursive:true});
let fail=false;
for(const id of ids){
 const path='.evidence/auxiliary-'+id+'.json';let saved=null;
 try{saved=JSON.parse(await readFile(path,'utf8'))}catch(e){if(e.code!=='ENOENT')throw e}
 const current=await retrieveAuxiliary(id,{previous:saved?.current??null}),delta=compareAuxiliary(saved,current);
 const checks=[...(saved?.checks??[]),{id,attemptedAt:current.attemptedAt,finishedAt:current.finishedAt??null,lastSuccessAt:current.lastSuccessAt,status:current.status,policy:current.policy,reason:current.reason??null,feedItemCount:current.feed?.items.length??null,metadataDigest:current.feed?auxiliaryMetadataDigest(current.feed.items):null,pages:current.pages.map(p=>({sourceId:p.sourceId,checkedAt:p.checkedAt,status:p.status,reason:p.reason??null}))}];
 if(checks.length>5000)throw Error('Auxiliary check history cap; retain prior checks and review');
 const history=[...(saved?.history??[]),...delta.metadataChanges.map(change=>({at:current.attemptedAt,scope:'feed-metadata',...change})),...delta.pageChanges.map(change=>({at:current.attemptedAt,scope:'page-metadata-or-paragraphs',...change}))];
 if(history.length>5000)throw Error('Auxiliary evidence cap; retain file and review before next run');
 const tmp=path+'.tmp';await writeFile(tmp,JSON.stringify({id,current,...delta,history,checks},null,2)+'\n',{mode:0o600});await rename(tmp,path);
 console.log(id,current.status,current.feed?.items.length??0,'discovery items',delta.metadataChanges.length,'metadata differences',delta.pageChanges.length,'page differences',current.reason??'');
 for(const page of current.pages)console.log(' ',page.sourceId,page.status,page.comparison?.overlapCount??page.equivalentMetadata??'unknown',page.body?.paragraphCount??'no-paragraph-fingerprint',page.reason??'');
 if(current.status==='failed'||current.pages.some(p=>p.status==='failed'||p.status==='not-attempted'))fail=true;
}
if(fail)process.exitCode=1;
