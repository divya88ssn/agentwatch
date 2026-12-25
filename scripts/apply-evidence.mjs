import {pathToFileURL} from 'node:url';
import {indexCatalog,validate,readJson,writeJson,mergeEntries,coverageResult,options,checkEntry,checkCoverage,isDate} from './data.mjs';
export function applyEvidence(catalog,previous,batch){
 validate(catalog,previous);const {sources}=indexCatalog(catalog);
 if(!batch||batch.schemaVersion!==1||!isDate(batch.checkedAt)||!Array.isArray(batch.entries)||!batch.coverage||Object.keys(batch).some(k=>!['schemaVersion','checkedAt','entries','coverage'].includes(k)))throw Error('Invalid research batch schema');
 const coverage={...previous.coverage};checkCoverage(batch.coverage,sources);
 for(const [id,c] of Object.entries(batch.coverage)){
  if(sources.get(id)?.method!=='research'||c.checkedAt!==batch.checkedAt||c.lastSuccessAt!==undefined)throw Error('Invalid research source coverage '+id);
  if(coverage[id]?.checkedAt>batch.checkedAt)throw Error('Out-of-order coverage '+id);
  coverage[id]=coverageResult(coverage[id],c.status,c.checkedAt,c.detail)
 }
 for(const e of batch.entries){checkEntry(e,sources);const c=batch.coverage[e.sourceId];if(!c||!['checked','partial'].includes(c.status)||e.checkedAt!==batch.checkedAt||sources.get(e.sourceId).method!=='research')throw Error('Entry has no successful research evidence: '+e.id)}
 return validate(catalog,{schemaVersion:1,lastRun:previous.lastRun,coverage,entries:mergeEntries(previous.entries,batch.entries)})
}
async function main(){
 const argv=options(process.argv.slice(2),['--catalog','--dataset','--batch','--output']);if(!argv['--batch'])throw Error('Supply --batch PATH');
 const catalog=await readJson(argv['--catalog']??'data/catalog.json'),previous=await readJson(argv['--dataset']??'data/releases.json'),batch=await readJson(argv['--batch']);
 const output=argv['--output']??'data/releases.candidate.json',updated=applyEvidence(catalog,previous,batch);
 await writeJson(output,updated);console.log('Candidate '+output+': '+(updated.entries.length-previous.entries.length)+' new entries. No commit made.')
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(e=>{console.error(e.message);process.exitCode=1});
