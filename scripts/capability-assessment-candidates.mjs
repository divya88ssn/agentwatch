// C319: candidate validation only. No retrieval, writes, promotion, or scheduler.
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync,realpathSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve,relative,isAbsolute} from 'node:path';
import {loadAssessmentContext,validateAssessments,timestamp,urlKey} from './validate-capability-assessments.mjs';
import {validateCoverage} from './validate-capability-coverage.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const assert=(ok,msg)=>{if(!ok)throw Error(msg);};
const stable=x=>JSON.stringify(x,(_k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:a>b?1:0)):v);
const equal=(a,b)=>stable(a)===stable(b);
const fields=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join('|')===[...keys].sort().join('|');
const text=x=>typeof x==='string'&&x.length>0&&x.length<=8192&&x.trim()===x&&!/[\x00-\x1f\x7f]/.test(x);
const norm=x=>x===null?null:x.trim().normalize('NFC');
const scopeFields=['product','version','plan','platform','geography','deployment'];
const scopeKey=s=>[...scopeFields.map(k=>norm(s[k])),...['prerequisites','permissions'].map(k=>s[k].map(norm).sort())];
const targetKey=r=>[r.agentId,r.targetKind,r.targetId,r.controlProbeId??null,r.controlAction??null];
const pathKey=r=>stable([...targetKey(r),r.pathKey,scopeKey(r.scope)]);
const checkedDate=(v,label)=>{const t=timestamp(v,label);assert(t!==null&&v.includes('T'),'Timestamp with explicit time required: '+label);return t;};
const sourceKey=r=>stable([r.sourceId,urlKey(r.url)]);
const pending='pending-independent-review:C319';
const clean=r=>{
 const {id,reviewRef,checkedAt,supersedes,...rest}=r;
 return {...rest,scope:scopeKey(r.scope),evidenceRefs:r.evidenceRefs.map(x=>({...x,url:urlKey(x.url)+(new URL(x.url).hash||'')})).sort((a,b)=>stable(a).localeCompare(stable(b))),limitations:[...r.limitations].sort()};
};
export function fingerprint(snapshot){return createHash('sha256').update(stable(snapshot)).digest('hex');}
export function validateCandidate(input,base,context=loadAssessmentContext()){
 assert(fields(input,['schemaVersion','baseCommit','baseFingerprint','classification','inputKind','target','sourceChecks','searchScope','limitations','nextAction','observation']),'Unexpected candidate fields (promotion forbidden)');
 assert(input.schemaVersion===1&&input.baseCommit===base.commit&&input.baseFingerprint===fingerprint(base)&&base.contextFingerprint===fingerprint(context),'Stale base or fingerprint');
 assert(['actual-source-check','reviewed-fixture'].includes(input.inputKind),'Explicit provenance input kind required');
 assert(['new-observation','material-change','explicit-correction','explicit-removal','no-change','partial','failure','needs-analyst'].includes(input.classification),'Invalid classification');
 assert(text(input.searchScope)&&Array.isArray(input.limitations)&&input.limitations.every(text)&&new Set(input.limitations).size===input.limitations.length&&text(input.nextAction),'Missing bounded search scope, limitations or next action');
 const t=input.target,keys=['agentId','targetKind','targetId','pathKey','scope'];
 assert(fields(t,keys)||(fields(t,[...keys,'controlProbeId','controlAction'])&&text(t.controlProbeId)&&/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,199}$/.test(t.controlProbeId)&&['inspect','edit','export','import','execute','test','approve','rollback'].includes(t.controlAction)),'Invalid precise typed path target/control pair');
 const s=t.scope;assert(fields(s,[...scopeFields,'prerequisites','permissions'])&&text(s.product)&&scopeFields.slice(1).every(k=>s[k]===null||text(s[k]))&&['prerequisites','permissions'].every(k=>Array.isArray(s[k])&&s[k].every(text)&&new Set(s[k].map(norm)).size===s[k].length)&&text(t.pathKey)&&/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,199}$/.test(t.pathKey),'Invalid path scope');
 const agent=context.catalog.agents.find(a=>a.id===t.agentId);assert(agent&&(s.product===agent.name||s.product===agent.id),'Unknown agent or exact product scope mismatch');
 validateCoverage(base.coverage,base.assessments,'full',context);
 const old=base.coverage.cells.find(c=>equal(targetKey(c),targetKey(t)));
 assert(old,'Target outside frozen coverage or mismatched probe/action');
 const history=base.assessments.records.filter(r=>pathKey(r)===pathKey(t));
 const superseded=new Set(history.filter(r=>r.lifecycle!=='planned').flatMap(r=>r.supersedes??[]));
 const active=history.filter(r=>!superseded.has(r.id));
 assert(Array.isArray(input.sourceChecks)&&input.sourceChecks.length>0,'Actual source disposition required');
 const checks=input.sourceChecks;
 for(const c of checks){
  assert(fields(c,['sourceId','url','status','checkedAt','note'])&&text(c.note)&&['checked','partial','unavailable'].includes(c.status),'Invalid source check');
  const date=checkedDate(c.checkedAt,'source check');
  assert(old.checkedAt===null||date>timestamp(old.checkedAt,'previous check'),'Source check not newer than accepted cell');
 }
 assert(new Set(checks.map(sourceKey)).size===checks.length,'Duplicate source checks');
 const checkedAt=[...checks].sort((a,b)=>timestamp(b.checkedAt,'check')-timestamp(a.checkedAt,'check'))[0].checkedAt;
 const complete=checks.every(c=>c.status==='checked'),failed=checks.every(c=>c.status==='unavailable');
 const material=['new-observation','material-change','explicit-correction','explicit-removal'].includes(input.classification);
 const status=input.classification==='failure'?'unavailable':'partial';
 assert(material||input.observation===null,'Nonmaterial recheck cannot create an assessment');
 assert(input.classification!=='failure'||failed,'Failure requires inaccessible source checks');
 assert(input.classification!=='partial'||!complete&&!failed,'Partial requires incomplete accessible source checks');
 assert(input.classification!=='needs-analyst'||!failed,'Unavailable is failure');
 assert(input.classification!=='no-change'||complete&&active.length>0,'No-change requires existing scoped path and complete checks');
 assert(!material||complete,'Material requires completed source checks');
 // A no-change receipt must recheck all documentary pages for this precise path.
 if(input.classification==='no-change'){
  const keys=new Set(checks.map(sourceKey));
  assert(active.every(r=>r.evidenceRefs.every(ref=>keys.has(sourceKey(ref)))),'No-change must recheck every active evidence source');
 }
 if(!material&&history.length){
  const known=new Set(active.flatMap(r=>r.evidenceRefs.map(sourceKey)));
  assert(checks.some(c=>known.has(sourceKey(c))),'Receipt must relate to scoped path evidence');
 }
 if(!material&&input.classification!=='needs-analyst'&&input.classification!=='failure')assert(history.length||input.classification==='partial','Missing scoped path');
 let next=null;
 if(material){
  const r=input.observation;
  assert(r&&r.reviewRef===pending,'Observation must remain pending independent review');
  assert(pathKey(r)===pathKey(t),'Observation changes agent/target/path/scope');
  assert(r.checkedAt===checkedAt&&['documented-direct','documented-conditional'].includes(r.evidenceState)&&r.assertion!=='unknown','Material requires scoped documentary evidence from actual check');
  assert(!base.assessments.records.some(x=>x.id===r.id),'Duplicate assessment ID');
  assert(!history.some(x=>equal(clean(x),clean(r))),'Duplicate/no-op correction or identical recheck');
  if(input.classification==='new-observation')assert(history.length===0&&!(r.supersedes??[]).length&&r.lifecycle!=='removed-withdrawn'&&r.assertion==='positive','New observation cannot replace an accepted path or claim removal');
  else{
   assert(active.length>0&&equal([...(r.supersedes??[])].sort(),active.map(x=>x.id).sort()),'Correction/change must supersede exact active scoped history');
   assert(r.lifecycle!=='planned','Planned claims cannot supersede accepted current history');
   if(input.classification==='explicit-removal')assert(r.lifecycle==='removed-withdrawn','Removal requires explicit withdrawal');
   else assert(r.lifecycle!=='removed-withdrawn','Withdrawal requires explicit-removal classification');
   assert(!active.some(x=>equal(clean(x),clean(r))),'No-op correction');
  }
  next=r;
 }
 // Exercise the underlying frozen scope/provenance validators on a scratch
 // dataset solely to validate the proposed receipt, never return or write it.
 // No-change receipts are scoped separately; C309 does not permit refreshing
 // cell-wide lastSuccessAt without fresh documentary assessments.
 const scratch={...old,status:material?'documented':status,checkedAt,lastSuccessAt:material?checkedAt:old.lastSuccessAt,sourceChecks:checks,searchScope:input.searchScope,limitations:input.limitations.length?input.limitations:['Scoped candidate receipt; not publication.'],nextAction:input.nextAction,assessmentIds:[...old.assessmentIds,...(next?[next.id]:[])],reviewRef:pending};
 const assessments={...base.assessments,records:[...base.assessments.records,...(next?[next]:[])]};
 const coverage={...base.coverage,cells:base.coverage.cells.map(c=>c===old?scratch:c)};
 validateCoverage(coverage,assessments,'full',context,base.coverage);
 return {schemaVersion:1,baseCommit:base.commit,baseFingerprint:input.baseFingerprint,classification:input.classification,inputKind:input.inputKind,target:t,checkedAt,sourceChecks:checks,retainedRecordIds:history.map(r=>r.id).sort(),retainedCellLastSuccessAt:old.lastSuccessAt,pathCheckSuccessful:complete&&(material||input.classification==='no-change'),proposedObservation:next,limitations:input.limitations,nextAction:input.nextAction,promotionAllowed:false,reviewStatus:'pending-independent-review'};
}
const paths={catalog:'catalog',legacy:'capabilities',taxonomy:'capability-taxonomy-v2',lens:'controllability-lens',releases:'releases',changes:'changes',mappings:'mappings',market:'market-coverage'};
function readBase(commit){
 assert(/^[a-f0-9]{40}$/.test(commit),'Expected exact base commit SHA');
 const show=p=>JSON.parse(execFileSync('git',['show',commit+':data/'+p+'.json'],{cwd:root,maxBuffer:50*1024*1024,encoding:'utf8'}));
 const actual=execFileSync('git',['rev-parse',commit+'^{commit}'],{cwd:root,encoding:'utf8'}).trim();
 assert(actual===commit,'Exact commit required');
 const context=Object.fromEntries(Object.entries(paths).map(([k,v])=>[k,show(v)]));
 return {base:{commit,assessments:show('capability-assessments'),coverage:show('capability-assessment-coverage'),contextFingerprint:fingerprint(context)},context};
}
export function resolveCandidatePath(candidate,repo=root){
 assert(typeof candidate==='string'&&!isAbsolute(candidate)&&!candidate.split(/[\\/]/).includes('..'),'Candidate path must remain inside repository candidate directory');
 const directory=resolve(repo,'data/backfill/phase3/candidates');
 const path=resolve(repo,candidate);
 const inside=p=>{const rel=relative(directory,p);return rel&&!rel.startsWith('..')&&!isAbsolute(rel)&&p.endsWith('.json');};
 assert(inside(path),'Candidate path outside isolated candidate directory');
 const actual=realpathSync(path);assert(inside(actual),'Candidate symlink outside isolated candidate directory');
 return actual;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  const [command,...args]=process.argv.slice(2);
  assert(['validate','fingerprint'].includes(command),'Usage: fingerprint --base <exact accepted SHA> | validate --base <exact accepted SHA> --candidate data/backfill/phase3/candidates/<id>.json');
  const values={};while(args.length){const flag=args.shift();assert(['--base','--candidate'].includes(flag)&&!values[flag]&&args.length,'Unexpected CLI flag');values[flag]=args.shift();}
  assert(values['--base']&&(command==='fingerprint'?!values['--candidate']:values['--candidate']),'Exact base and candidate arguments required');
  const {base,context}=readBase(values['--base']);
  if(command==='fingerprint')console.log(JSON.stringify({baseCommit:base.commit,baseFingerprint:fingerprint(base)},null,2));
  else console.log(JSON.stringify(validateCandidate(JSON.parse(readFileSync(resolveCandidatePath(values['--candidate']),'utf8')),base,context),null,2));
 }catch(e){console.error(e.message);process.exitCode=1;}
}
