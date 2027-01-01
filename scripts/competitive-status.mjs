// Standalone Phase 3B.2 task verification; no historical ledger changes.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const workstream='docs/engineering/phase3b-competitive-intelligence/';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const expectedBaseline='15909636d4f954f647f4c9d6f75ed5474c0fdfc7';
const taskIds=Array.from({length:7},(_,i)=>'CI'+String(i+1).padStart(2,'0'));
const states=new Set(['pending','implemented','passed','blocked','failed']);
const evidenceValid=c=>Array.isArray(c.evidence)&&c.evidence.every(e=>typeof e==='string'&&e.trim())&&(c.status!=='passed'||c.evidence.length>0);
export function validateCompetitiveLedger(ledger,spec){
 if(ledger.schemaVersion!==1||ledger.feature!=='competitive-intelligence'||ledger.baselineCommit!==expectedBaseline||!Array.isArray(ledger.tasks)||ledger.tasks.length!==7)throw Error('Invalid Competitive Intelligence ledger header');
 if(typeof spec!=='string'||!spec.includes(expectedBaseline))throw Error('Missing canonical task baseline');
 const defs=new Map();
 for(const line of spec.split(/\r?\n/)){
  if(!/^\| CI\d\d \|/.test(line))continue;
  const parts=line.trim().split('|').slice(1,-1).map(s=>s.trim());
  const [id,priority,layer,task,dep,criteria]=parts;
  if(parts.length!==6||!taskIds.includes(id)||defs.has(id))throw Error('Invalid canonical Competitive task definition');
  const definitions=criteria.split(/; (?=CI\d\d\.\d:)/).map(c=>({id:c.split(': ')[0],description:c.slice(c.indexOf(': ')+2)}));
  if(definitions.length!==3||definitions.some((c,i)=>c.id!==id+'.'+(i+1)||!c.description.trim()))throw Error('Invalid canonical criterion definition '+id);
  defs.set(id,{id,priority,layer,task,dependsOn:dep==='—'?[]:dep.split(', '),definitions});
 }
 if(defs.size!==taskIds.length)throw Error('Incorrect canonical task count');
 const byId=new Map();
 for(const t of ledger.tasks){
  const d=defs.get(t.id);
  if(!d||byId.has(t.id)||!states.has(t.status)||t.priority!==d.priority||t.layer!==d.layer||t.task!==d.task||
    JSON.stringify(t.dependsOn)!==JSON.stringify(d.dependsOn)||!Array.isArray(t.criteria)||t.criteria.length!==3)throw Error('Invalid Competitive task '+t.id);
  for(const [i,c] of t.criteria.entries()){
   const def=d.definitions[i];
   if(c.id!==def.id||c.description!==def.description||c.status==='implemented'||!states.has(c.status)||!evidenceValid(c))throw Error('Invalid Competitive criterion '+c.id);
  }
  if((t.status==='passed')!==t.criteria.every(c=>c.status==='passed'))throw Error('Task verification disagrees with criteria: '+t.id);
  byId.set(t.id,t);
 }
 const visiting=new Set(),visited=new Set();
 function visit(id){
  if(visiting.has(id)||!defs.has(id))throw Error('Invalid dependency graph: '+id);
  if(visited.has(id))return;
  visiting.add(id);for(const d of defs.get(id).dependsOn)visit(d);visiting.delete(id);visited.add(id);
 }
 for(const id of taskIds)visit(id);
 for(const t of byId.values()){
  if(t.criteria.some(c=>c.status==='passed')&&t.dependsOn.some(d=>byId.get(d).status!=='passed'))throw Error('Passed criteria require verified prerequisites: '+t.id);
 }
 const tasks=taskIds.map(id=>{const t=byId.get(id);return {id,task:t.task,status:t.status,passed:t.criteria.filter(c=>c.status==='passed').length,total:3,dependsOn:t.dependsOn,criteria:t.criteria};});
 return {feature:ledger.feature,baselineCommit:ledger.baselineCommit,tasksPassed:tasks.filter(t=>t.status==='passed').length,tasksTotal:7,criteriaPassed:tasks.reduce((n,t)=>n+t.passed,0),criteriaTotal:21,tasks};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 try{
  if(process.argv.length>3||process.argv[2]&&process.argv[2]!=='--json')throw Error('Usage: node scripts/competitive-status.mjs [--json]');
  const s=validateCompetitiveLedger(JSON.parse(read(workstream+'task-status.json')),read(workstream+'tasks.md'));
  console.log(process.argv[2]?JSON.stringify(s,null,2):'Competitive Intelligence: '+s.tasksPassed+'/'+s.tasksTotal+' tasks, '+s.criteriaPassed+'/'+s.criteriaTotal+' verified criteria\n'+s.tasks.map(t=>t.id+' '+t.status+' — '+t.passed+'/'+t.total+' '+t.task).join('\n'));
 }catch(e){console.error(e.message);process.exitCode=1;}
}
