// C314: deterministic assignment/QA only. No canonical writes or publication.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {loadCoverageFreeze,validateCoverage} from './validate-capability-coverage.mjs';

const root=new URL('../',import.meta.url);
const readBytes=path=>readFileSync(new URL(path,root));
const readJson=path=>JSON.parse(readBytes(path));
const hash=b=>createHash('sha256').update(b).digest('hex');
const check=(ok,message)=>{if(!ok)throw new Error(message)};
const stable=value=>JSON.stringify(value,(_key,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).sort(([a],[b])=>a<b?-1:a>b?1:0)):x);
const equal=(a,b)=>stable(a)===stable(b);
const exactKeys=(obj,keys)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&equal(Object.keys(obj).sort(),[...keys].sort());
const targetKey=r=>JSON.stringify([r.agentId,r.targetKind,r.targetId,r.controlProbeId??null,r.controlAction??null]);
const targetList=m=>[...m.canonicalTargets,...m.granularTargets,...m.controlTargets];

export const PARTITION_PATH='docs/engineering/phase3-capability-atlas/contracts/c314-partition-v1.json';
export const categories=['managed','self-hosted','emerging'];
const partitionId='phase3-c314-v1';
const pilotBase='cd0a424cfbc6d3d15b87bf3b5f8ec4b05aba2cec';
const pilotPins={
  hermes:'37ff564619d356c0009eea7120705558c7c564780a5fa457b0d01c61a83ef853',
  openclaw:'64d86bce2cfdc1cbcd74b979c457e6de10e73ab9879522cb2748106120bc99b1',
  dots:'eb5745ced29f21dd581a129f8f7008c57d46684d43bbc92626c10c692a7a04b5'
};
const countsFor=(n,m)=>({canonical:n*m.canonicalTargets.length,granular:n*m.granularTargets.length,controls:n*m.controlTargets.length});
export function expectedPartition(f=loadCoverageFreeze()){
  const m=f.manifest, assigned=categories.flatMap(id=>f.categories[id]);
  check(equal(assigned,m.agentIds)&&new Set(assigned).size===21&&categories.every((id,i)=>f.categories[id].length===[8,6,7][i]),'Invalid frozen category partition');
  check(m.canonicalTargets.length===18&&m.granularTargets.length===24&&m.controlTargets.length===7,'Frozen per-agent denominator drift');
  check(equal(f.pilot,Object.keys(pilotPins)),'Frozen pilot identity drift');
  const lanes=categories.map(category=>{
    const agentIds=f.categories[category],pilotAgentIds=agentIds.filter(id=>f.pilot.includes(id)),newAgentIds=agentIds.filter(id=>!f.pilot.includes(id));
    return {category,agentIds,pilotAgentIds,newAgentIds,denominators:countsFor(agentIds.length,m),newDenominators:countsFor(newAgentIds.length,m),
      batchPath:'data/backfill/phase3/scale/'+category+'.json',findingsPath:'docs/engineering/phase3-capability-atlas/scale/'+category+'.md'};
  });
  return {schemaVersion:1,partitionId,pilotBaseCommit:pilotBase,manifestId:m.manifestId,coverageFreezeSha256:hash(readBytes('docs/engineering/phase3-capability-atlas/contracts/c309-coverage-freeze-v1.json')),
    targetCounts:{canonical:18,granular:24,controls:7},fullDenominators:countsFor(21,m),pilotDenominators:countsFor(3,m),
    pilotPackets:f.pilot.map(agentId=>({agentId,path:'data/backfill/phase3/pilot/'+agentId+'.json',sha256:pilotPins[agentId]})),lanes};
}
export function validatePartitionPlan(plan,f=loadCoverageFreeze()){
  check(equal(plan,expectedPartition(f)),'Partition plan drift: frozen roster/denominator/pilot/path identity mismatch');
  return plan;
}
export function loadPartition(){
  const freeze=loadCoverageFreeze(),plan=validatePartitionPlan(readJson(PARTITION_PATH),freeze);
  const coverage=readJson('data/capability-assessment-coverage.json');
  const {schemaVersion,planned,manifest}=coverage;
  check(manifest?.reviewStatus==='reviewed','Partition requires independently reviewed manifest');
  const packets=new Map(plan.pilotPackets.map(pin=>{
    const bytes=readBytes(pin.path);check(hash(bytes)===pin.sha256,'Frozen pilot packet changed '+pin.agentId);
    const p=JSON.parse(bytes);check(exactKeys(p,['schemaVersion','agentId','manifestId','records','cells'])&&p.schemaVersion===1&&p.agentId===pin.agentId&&p.manifestId===plan.manifestId&&
      Array.isArray(p.records)&&Array.isArray(p.cells)&&p.records.every(r=>r.agentId===pin.agentId)&&p.cells.every(c=>c.agentId===pin.agentId),'Invalid frozen pilot packet '+pin.agentId);
    return [pin.agentId,p];
  }));
  validateCoverage({schemaVersion,planned,manifest,cells:[...packets.values()].flatMap(p=>p.cells)},{schemaVersion:1,records:[...packets.values()].flatMap(p=>p.records)},'pilot');
  return {plan,freeze,coverageHeader:{schemaVersion,planned,manifest},packets};
}
function laneOf(ctx,category){const lane=ctx.plan.lanes.find(x=>x.category===category);check(lane,'Unknown partition category '+category);return lane;}
const refsFor=(ctx,lane)=>ctx.plan.pilotPackets.filter(p=>lane.pilotAgentIds.includes(p.agentId)).map(({agentId,sha256})=>({agentId,sha256}));
export function createLaneTemplate(category,ctx=loadPartition()){
  const lane=laneOf(ctx,category);
  const cells=lane.newAgentIds.flatMap(agentId=>targetList(ctx.freeze.manifest).map(target=>({agentId,...target,status:'not-attempted',checkedAt:null,lastSuccessAt:null,sourceChecks:[],searchScope:null,
    limitations:['Assigned bounded source research not started.'],nextAction:'Perform assigned bounded official-source check.',assessmentIds:[],reviewRef:null})));
  return {schemaVersion:1,partitionId:ctx.plan.partitionId,manifestId:ctx.plan.manifestId,category,pilotRefs:refsFor(ctx,lane),records:[],cells};
}
function prepareLane(batch,category,ctx){
  const lane=laneOf(ctx,category);
  check(exactKeys(batch,['schemaVersion','partitionId','manifestId','category','pilotRefs','records','cells'])&&batch.schemaVersion===1&&batch.partitionId===ctx.plan.partitionId&&batch.manifestId===ctx.plan.manifestId&&batch.category===category,'Invalid lane batch header '+category);
  check(equal(batch.pilotRefs,refsFor(ctx,lane)),'Wrong/missing/duplicate immutable pilot references '+category);
  check(Array.isArray(batch.records)&&Array.isArray(batch.cells),'Invalid lane record/cell arrays '+category);
  const expected=new Set(lane.newAgentIds.flatMap(agentId=>targetList(ctx.freeze.manifest).map(target=>targetKey({agentId,...target}))));
  const seen=new Set();
  for(const cell of batch.cells){
    check(cell&&expected.has(targetKey(cell)),'Out-of-lane, pilot-copy or unexpected target cell '+category);
    check(!seen.has(targetKey(cell)),'Duplicate lane target cell '+category);seen.add(targetKey(cell));
  }
  check(seen.size===expected.size,'Missing assigned lane target cells '+category+' '+seen.size+'/'+expected.size);
  for(const record of batch.records)check(record&&expected.has(targetKey(record)),'Out-of-lane, pilot-copy or unexpected assessment target '+category);
  const pilot=lane.pilotAgentIds.map(id=>ctx.packets.get(id));
  return {records:[...pilot.flatMap(p=>p.records),...batch.records],cells:[...pilot.flatMap(p=>p.cells),...batch.cells]};
}
function checkCounts(summary,expected){
  check(equal(summary.counts,expected),'Validated denominator differs from partition');
}
export function validateLaneBatch(batch,category,ctx=loadPartition()){
  const data=prepareLane(batch,category,ctx);
  const summary=validateCoverage({...ctx.coverageHeader,cells:data.cells},{schemaVersion:1,records:data.records},category);
  checkCounts(summary,laneOf(ctx,category).denominators);
  return {category,mode:'category-candidate',pilotReused:laneOf(ctx,category).pilotAgentIds,newAgents:laneOf(ctx,category).newAgentIds,summary};
}
export function validateAllBatches(batches,ctx=loadPartition()){
  check(Array.isArray(batches)&&batches.length===categories.length&&equal(batches.map(b=>b?.category).sort(),[...categories].sort()),'Require each sibling category exactly once (no duplicate or missing lane)');
  const ordered=categories.map(category=>batches.find(b=>b.category===category));
  const prepared=ordered.map((batch,i)=>prepareLane(batch,categories[i],ctx));
  const summaries=ordered.map((batch,i)=>validateLaneBatch(batch,categories[i],ctx));
  const cells=prepared.flatMap(p=>p.cells),records=prepared.flatMap(p=>p.records);
  check(new Set(cells.map(targetKey)).size===cells.length,'Overlapping sibling target cells');
  check(new Set(records.map(r=>r.id)).size===records.length,'Overlapping sibling assessment IDs');
  const summary=validateCoverage({...ctx.coverageHeader,cells},{schemaVersion:1,records},'full');
  checkCounts(summary,ctx.plan.fullDenominators);
  return {mode:'combined-candidate-validation-only',pilotReused:ctx.plan.pilotPackets.map(p=>p.agentId),lanes:summaries,summary};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  try{
    const args=process.argv.slice(2),ctx=loadPartition();let output;
    if(args.length===0||args.length===1&&args[0]==='--plan')output=ctx.plan;
    else if(args[0]==='--template'&&args.length===2)output=createLaneTemplate(args[1],ctx);
    else if(args[0]==='--lane'&&(args.length===2||args.length===3)){
      const lane=laneOf(ctx,args[1]);output=validateLaneBatch(JSON.parse(readFileSync(args[2]??new URL(lane.batchPath,root),'utf8')),args[1],ctx);
    }else if(args[0]==='--all'&&args.length===1)output=validateAllBatches(ctx.plan.lanes.map(l=>readJson(l.batchPath)),ctx);
    else throw Error('Usage: node scripts/validate-phase3-partition.mjs [--plan|--template CATEGORY|--lane CATEGORY [BATCH_FILE]|--all]');
    console.log(JSON.stringify(output,null,2));
  }catch(e){console.error(e.message);process.exitCode=1;}
}
