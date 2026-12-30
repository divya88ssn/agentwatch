import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {retrievePilot,compareCandidates,PILOTS} from './source-adapters.mjs';
const [sourceId,...rest]=process.argv.slice(2);
if(!Object.hasOwn(PILOTS,sourceId)||rest.length){console.error('Usage: node scripts/source-adapter-cli.mjs duet-changelog|poke-notes');process.exit(1)}
const pilotPath=resolve('.evidence','source-adapter-'+sourceId+'.json');
await mkdir(dirname(pilotPath),{recursive:true});
let previous=null;
try{previous=JSON.parse(await readFile(pilotPath,'utf8')).retrieval}catch(e){if(e.code!=='ENOENT')throw e}
const retrieval=await retrievePilot(sourceId,{previous});
const delta=compareCandidates(previous,retrieval);
// Keep retained items for recovery; never write accepted data files.
const record={retrieval:{...retrieval,items:delta.retained},delta:{...delta,retained:undefined}};
await writeFile(pilotPath,JSON.stringify(record,null,2)+'\n',{mode:0o600});
console.log(sourceId,retrieval.status,retrieval.items.length,'new/changed',delta.changes.length,retrieval.error??retrieval.scope);
if(retrieval.status==='failed')process.exitCode=1;
