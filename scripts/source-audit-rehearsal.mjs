// Development-only report rehearsal: replay already recorded direct research URL
// checks for the current date, plus bounded live GitHub metadata checks.
// Never a fresh full-market or scheduled-audit assertion; no accepted writes.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {collectGithub} from './refresh.mjs';
import {indexCatalog,checkEntry} from './data.mjs';
import {inventory} from './source-audit.mjs';
const dateInET=at=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(at));
export async function githubRehearsalRows(sources,releases,priorById,{collector=collectGithub,now=()=>new Date().toISOString()}={}){
 const rows=[];
let restricted=false;
 for(const s of sources.values()){
 if(s.method!=='github')continue;
 const prior=priorById.get(s.id);
 if(restricted){
  rows.push({sourceId:s.id,attemptedAt:null,lastSuccessAt:prior,status:'not-attempted',outcome:'undetermined',coverage:'Skipped remaining same GitHub API sources after explicit restriction. No retry or bypass.',evidenceUrls:[s.url],materialChanges:[],nextAction:'Retain prior evidence; verify access or retry only when permitted.'});
  continue;
 }
 const timestamp=now();
 let result=await collector(s,{checkedAt:timestamp.slice(0,10),maxPages:1,perPage:100,timeout:12000});
 try{result.entries.forEach(e=>checkEntry(e,sources))}catch{result={status:'failed',detail:'Rejected source payload.',entries:[]}}
 const ok=result.status!=='failed';
 if(/HTTP (403|429)\b/.test(result.detail??''))restricted=true;
 const accepted=new Map(releases.entries.filter(e=>e.sourceId===s.id).map(e=>[e.id,e]));
 const newCount=result.entries.filter(e=>!accepted.has(e.id)).length;
 const metadataDelta=result.entries.filter(e=>{const p=accepted.get(e.id);return p&&(p.date!==e.date||p.status!==e.status||p.title!==e.title||p.url!==e.url)}).length;
 rows.push({sourceId:s.id,attemptedAt:timestamp,lastSuccessAt:ok?timestamp:prior,status:ok?'partial':'failed',outcome:'undetermined',
 coverage:'Live one-page GitHub metadata rehearsal: '+result.detail+' '+result.entries.length+' records, '+newCount+' not in accepted lookup, '+metadataDelta+' differing metadata records. No release body/status or material-change semantic review; older pages not inspected.',
 evidenceUrls:[s.url],materialChanges:[],nextAction:ok?'Inspect official release bodies and actual date/status before any material candidate.':'Retain accepted evidence, retry only permitted transient failures in weekly audit.'});
}
 return rows;
}
async function main(){
const args=process.argv.slice(2);
if(args.length!==1||!/^docs\/engineering\/source-refresh\/direct-access-\d{4}-\d{2}-\d{2}\.json$/.test(args[0]))throw Error('Usage: node scripts/source-audit-rehearsal.mjs docs/engineering/source-refresh/direct-access-YYYY-MM-DD.json');
const read=async path=>JSON.parse(await readFile(path,'utf8'));
const [catalog,releases,changes,market,direct]=await Promise.all([...['catalog','releases','changes','market-coverage'].map(x=>read('data/'+x+'.json')),read(args[0])]);
const inv=inventory(catalog,releases,changes,market);
const priorById=new Map(inv.map(x=>[x.sourceId,x.prior.lastSuccessAt]));
const {sources}=indexCatalog(catalog);
const byId=new Map(direct.map(r=>[r.sourceId,r]));
const research=[...sources.values()].filter(s=>s.method==='research');
if(byId.size!==research.length||direct.length!==research.length||research.some(s=>byId.get(s.id)?.url!==s.url))throw Error('direct evidence must match every registered research source exactly');
const runDate=dateInET(Date.now());
if(direct.some(r=>dateInET(r.checkedAt)!==runDate))throw Error('rehearsal replay requires same Eastern calendar-date evidence');
const rows=[],attempts=[];
for(const s of research){
 const item=byId.get(s.id),prior=priorById.get(s.id);
 const timestamp=new Date(item.checkedAt).toISOString();
 const attempted=item.httpStatus!==null,success=item.httpStatus===200&&item.bytes>0;
 if(attempted)attempts.push(timestamp);
 const lastSuccessAt=success?timestamp:prior;
 rows.push({sourceId:s.id,attemptedAt:attempted?timestamp:null,lastSuccessAt,
   status:success?'partial':attempted?'failed':'not-attempted',outcome:'undetermined',
   coverage:success?'Recorded earlier same-day direct URL retrieval HTTP 200; markup/metadata feasibility only, not a reviewed content comparison.':attempted?'Recorded earlier same-day direct URL retrieval did not succeed; '+String(item.blocker??'unknown blocker'):'No direct request in earlier same-day feasibility check: '+String(item.blocker??'access uncertainty'),
   evidenceUrls:[s.url],materialChanges:[],nextAction:'Review actual official product content and scope in weekly audit; preserve known evidence and do not claim unchanged.'});
}
const structuredRows=await githubRehearsalRows(sources,releases,priorById);
rows.push(...structuredRows);
attempts.push(...structuredRows.filter(r=>r.attemptedAt).map(r=>r.attemptedAt));
const startedAt=attempts.sort()[0],finishedAt=new Date().toISOString();
await mkdir('.evidence',{recursive:true});
const target='.evidence/development-rehearsal-input.json';
await writeFile(target,JSON.stringify({date:runDate,startedAt,finishedAt,candidateStatus:'not-created',rows},null,2)+'\n');
console.log('Development-only replay: '+rows.length+' canonical sources; '+rows.filter(r=>r.status==='partial').length+' partial; '+rows.filter(r=>r.status==='failed').length+' failed; '+rows.filter(r=>r.status==='not-attempted').length+' not attempted. '+target);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(e=>{console.error(e.message);process.exitCode=1});
