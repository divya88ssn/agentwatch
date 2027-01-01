// Independent ledger; prior task and phase progress remain byte-identical.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const dir=new URL('../docs/engineering/phase3b-technology-evolution/',import.meta.url);
const read=name=>readFileSync(new URL(name,dir),'utf8');
export function evolutionStatus(ledger=JSON.parse(read('task-status.json')),spec=read('tasks.md')){
 const rows=spec.split('\n').filter(s=>/^\| TE\d{2} \|/.test(s)).map(s=>s.split('|').slice(1,-1).map(v=>v.trim()));
 const need=(ok,msg)=>{if(!ok)throw Error('Evolution ledger: '+msg)};
 need(ledger.schemaVersion===1&&ledger.workstream==='phase3b-technology-evolution'&&ledger.baselineCommit==='15909636d4f954f647f4c9d6f75ed5474c0fdfc7','invalid ledger identity');
 need(rows.length===8&&ledger.tasks.length===rows.length,'task denominator mismatch');
 let passed=0,complete=0,criteria=0;const verified=new Set(),ids=new Set();
 for(const [id,layer,title,depends,acceptance] of rows){
  const matches=ledger.tasks.filter(t=>t.id===id);need(matches.length===1,'missing/duplicate '+id);const t=matches[0];
  need(t.title===title&&t.specAcceptance===acceptance,'stale acceptance '+id);
  need(['not-started','in-progress','partial','implemented','blocked'].includes(t.implementation)&&['not-run','partial','passed','failed','blocked'].includes(t.verification),'invalid state '+id);
  const clauses=t.acceptance.map(c=>c.criterion);need(clauses.length===3&&clauses.join('; ')+'.'===acceptance,'criterion denominator or acceptance mismatch '+id);
  for(const [i,c] of t.acceptance.entries()){
   need(c.id===id.toLowerCase()+'-0'+(i+1)&&!ids.has(c.id)&&c.criterion===clauses[i]&&['pending','partial','passed','failed','blocked'].includes(c.status)&&Array.isArray(c.evidence),'invalid criterion '+c.id);ids.add(c.id);criteria++;
   if(c.status==='passed'){need(c.evidence.length&&c.evidence.every(e=>typeof e==='string'&&e.trim()),'missing evidence '+c.id);passed++;}
  }
  const done=t.verification==='passed';
  if(done){need(t.implementation==='implemented'&&t.acceptance.every(c=>c.status==='passed')&&Array.isArray(t.remaining)&&t.remaining.length===0,'false completion '+id);need(depends==='–'||depends.split(', ').every(d=>verified.has(d)),'unverified prerequisites '+id);verified.add(id);complete++;}
  else need(Array.isArray(t.remaining)&&t.remaining.length>0,'missing next step '+id);
 }
 return {workstream:ledger.workstream,totalTasks:rows.length,verifiedTasks:complete,totalCriteria:criteria,passedCriteria:passed,remainingTasks:rows.length-complete,tasks:ledger.tasks.map(t=>({id:t.id,implementation:t.implementation,verification:t.verification,remaining:t.remaining}))};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 try{console.log(JSON.stringify(evolutionStatus(),null,2))}catch(e){console.error(e.message);process.exitCode=1}
}
