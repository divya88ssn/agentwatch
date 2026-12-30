import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import {BODY_SOURCES,retrieveBodies,compareBodies} from './source-body-pilots.mjs';
const ids=process.argv.slice(2);
if(!ids.length||new Set(ids).size!==ids.length||ids.some(x=>!Object.hasOwn(BODY_SOURCES,x)))throw Error('Usage: node scripts/source-body-cli.mjs '+Object.keys(BODY_SOURCES).join('|'));
await mkdir('.evidence',{recursive:true});
let fail=false;
for(const id of ids){
 const path='.evidence/source-body-'+id+'.json';let previous=null,history=[];
 try{const saved=JSON.parse(await readFile(path,'utf8'));previous=saved.retained;history=saved.history??[]}catch(e){if(e.code!=='ENOENT')throw e}
 const current=await retrieveBodies(id,{previous}),delta=compareBodies(previous,current);
 const events=delta.changes.map(change=>({attemptedAt:current.attemptedAt,kind:change.kind,identity:change.after.identity,before:change.before??null,after:change.after}));
 if(history.length+events.length>5000)throw Error('Evidence history cap reached; retain file and archive/review before another run');
 history.push(...events);
 const tmp=path+'.tmp';await writeFile(tmp,JSON.stringify({current,retained:{...current,items:delta.retained},changes:delta.changes,history},null,2)+'\n',{mode:0o600});await rename(tmp,path);
 console.log(id,current.status,current.items.length,'items',delta.changes.length,'differences',current.error??current.invalid+' invalid sections');
 if(current.status==='failed')fail=true;
}
if(fail)process.exitCode=1;
