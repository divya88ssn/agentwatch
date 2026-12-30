import {readFile,writeFile,mkdir,rename,rm} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {buildReport,renderReport} from './source-audit.mjs';
const usage='Usage: node scripts/source-audit-cli.mjs --base-sha SHA --output .evidence/source-audit --audit file.json [--previous previous.json] [--rehearsal], or --baseline instead of --audit';
const flags=new Set(['--baseline','--rehearsal']),values=new Set(['--base-sha','--output','--audit','--previous']);
const args=process.argv.slice(2),opts={};
for(let i=0;i<args.length;i++){
  const k=args[i];
  if(Object.hasOwn(opts,k)||(!flags.has(k)&&!values.has(k)))throw Error(usage);
  if(flags.has(k)){opts[k]=true;continue}
  const v=args[++i];
  if(!v||v.startsWith('--'))throw Error(usage);
  opts[k]=v;
}
if(!opts['--base-sha']||!opts['--output']||Boolean(opts['--audit'])===Boolean(opts['--baseline'])||opts['--baseline']&&(opts['--rehearsal']||opts['--previous']))throw Error(usage);
const dataPaths=['catalog','releases','changes','market-coverage'].map(x=>'data/'+x+'.json');
const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
if(head!==opts['--base-sha'])throw Error('base SHA must be exact checked-out commit');
if(execFileSync('git',['status','--porcelain','--',...dataPaths],{encoding:'utf8'}).trim())throw Error('accepted data paths must match exact base');
const read=async path=>JSON.parse(await readFile(path,'utf8'));
const [catalog,releases,changes,market]=await Promise.all(dataPaths.map(read));
const output=resolve(opts['--output']);
if(output!==resolve('.evidence/source-audit'))throw Error('output must be ignored .evidence/source-audit');
const r=buildReport({catalog,releases,changes,market,baseSha:head,audit:opts['--audit']?await read(opts['--audit']):undefined,previousReport:opts['--previous']?await read(opts['--previous']):undefined,baseline:Boolean(opts['--baseline']),rehearsal:Boolean(opts['--rehearsal'])});
// Rehearsals never overwrite weekly artifacts. Retries on the same canonical
// report key replace, rather than duplicate, both deterministic representations.
// Report generators write locally only; PR deduplication is the orchestrator's gate.
const stem=r.date+(r.kind==='development-rehearsal'?'-rehearsal':'');
await mkdir(output,{recursive:true});
const json=join(output,stem+'.json'),md=join(output,stem+'.md');
const token='.'+process.pid+'.tmp';
try{
 await writeFile(json+token,JSON.stringify(r,null,2)+'\n');
 await writeFile(md+token,renderReport(r));
 await rename(json+token,json);
 await rename(md+token,md);
}finally{await Promise.all([rm(json+token,{force:true}),rm(md+token,{force:true})]);}
