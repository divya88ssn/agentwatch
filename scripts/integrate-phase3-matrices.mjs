// C318 deterministic rebuild/validation. Read-only stdout, no publication.
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {loadPartition,validateAllBatches} from './validate-phase3-partition.mjs';
import {validateCoverage} from './validate-capability-coverage.mjs';
const rootDir=fileURLToPath(new URL('../',import.meta.url));
const receiptPath='docs/engineering/phase3-capability-atlas/contracts/c318-integration-v1.json';
const receiptHash='8f7b77fd4b9cce840db4f6e02ea446612da7786fd8ea5923c1667d8ab6c12829';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const stable=x=>JSON.stringify(x,(_k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:a>b?1:0)):v);
const equal=(a,b)=>stable(a)===stable(b);
const assert=(ok,m)=>{if(!ok)throw Error(m)};
const key=r=>JSON.stringify([r.agentId,r.targetKind,r.targetId,r.controlProbeId??null,r.controlAction??null]);
const readBytes=(root,path)=>readFileSync(resolve(root,path));
const read=(root,path)=>JSON.parse(readBytes(root,path));
const json=x=>JSON.stringify(x,null,2)+'\n';
const dataPaths={assessments:'data/capability-assessments.json',coverage:'data/capability-assessment-coverage.json'};
export function loadC318Receipt(root=rootDir){
 const bytes=readBytes(root,receiptPath);
 assert(hash(bytes)===receiptHash,'Stale or altered C318 independent review receipt');
 return JSON.parse(bytes);
}
export function rebuildMatrices(root=rootDir){
 const receipt=loadC318Receipt(root),ctx=loadPartition();
 assert(ctx.plan.partitionId===receipt.partitionId,'Wrong C318 partition receipt');
 const {manifest}=ctx.freeze;
 const keys=manifest.agentIds.flatMap(agentId=>[...manifest.canonicalTargets,...manifest.granularTargets,...manifest.controlTargets].map(t=>({agentId,...t})));
 assert(keys.length===1029&&new Set(keys.map(key)).size===1029,'Frozen target key drift');
 // The local module's pinned contracts are authoritative; alternate report root
 // must supply exactly the same pinned pilot bytes and bound packet receipts.
 const pilots=receipt.pilotRecordOrder.map(agentId=>{
  const pin=ctx.plan.pilotPackets.find(p=>p.agentId===agentId);
  assert(pin&&hash(readBytes(root,pin.path))===pin.sha256,'Immutable pilot packet drift '+agentId);
  return ctx.packets.get(agentId);
 });
 const pilotRecordMap=new Map(pilots.flatMap(p=>p.records).map(r=>[r.id,r]));
 const pilotRecords=receipt.pilotRecordIds.map(id=>pilotRecordMap.get(id));
 assert(pilotRecords.every(Boolean)&&new Set(receipt.pilotRecordIds).size===pilotRecordMap.size,'Pilot record ID/order receipt drift');
 const pilotCells=new Map(pilots.flatMap(p=>p.cells).map(c=>[key(c),c]));
 assert(pilotRecords.length===87&&pilotCells.size===147,'Wrong pilot record/cell count');
 const priorAssessments={schemaVersion:1,records:pilotRecords};
 const priorCoverage={...ctx.coverageHeader,cells:keys.map(t=>pilotCells.get(key(t))??{...t,status:'not-attempted',checkedAt:null,lastSuccessAt:null,sourceChecks:[],searchScope:null,
  limitations:['Bounded official-source research not started.'],nextAction:'Perform assigned bounded official-source check.',assessmentIds:[],reviewRef:null})};
 assert(hash(json(priorAssessments))===receipt.pilotAssessmentsSha256&&hash(json(priorCoverage))===receipt.pilotCoverageSha256,'C310 prior canonical order or snapshot drift');
 const expectedNames=receipt.lanes.map(l=>l.category+'.json').sort();
 assert(equal(readdirSync(resolve(root,'data/backfill/phase3/scale')).filter(n=>n.endsWith('.json')).sort(),expectedNames),'Missing or extra sibling packet');
 const batches=receipt.lanes.map(l=>{
  assert(hash(readBytes(root,l.packetPath))===l.packetSha256,'Altered or stale reviewed packet '+l.category);
  assert(hash(readBytes(root,l.findingsPath))===l.findingsSha256,'Altered reviewed source log '+l.category);
  const p=read(root,l.packetPath);
  assert(p.category===l.category&&p.records.every(r=>r.reviewRef===l.reviewRef)&&p.cells.every(c=>c.reviewRef===l.reviewRef&&c.status!=='not-attempted'),'Unreviewed or unbound lane packet '+l.category);
  return p;
 });
 const combined=validateAllBatches(batches,ctx);
 const newRecords=batches.flatMap(p=>p.records),newCells=new Map(batches.flatMap(p=>p.cells).map(c=>[key(c),c]));
 assert(newRecords.length===230&&newCells.size===882,'Wrong reviewed new-record/cell count');
 const rank=new Map(keys.map((k,i)=>[key(k),i]));
 const orderedNew=[...newRecords].sort((a,b)=>rank.get(key(a))-rank.get(key(b))||(a.pathKey<b.pathKey?-1:a.pathKey>b.pathKey?1:a.id<b.id?-1:a.id>b.id?1:0));
 const assessments={schemaVersion:1,records:[...pilotRecords,...orderedNew]};
 const coverage={...ctx.coverageHeader,cells:keys.map(t=>pilotCells.get(key(t))??newCells.get(key(t)))};
 assert(coverage.cells.every(Boolean)&&new Set(assessments.records.map(r=>r.id)).size===317,'Missing target or duplicate assessment IDs');
 const context=Object.fromEntries(Object.entries({catalog:'catalog',legacy:'capabilities',taxonomy:'capability-taxonomy-v2',lens:'controllability-lens',releases:'releases',changes:'changes',mappings:'mappings',market:'market-coverage'}).map(([k,p])=>[k,read(root,'data/'+p+'.json')]));
 const summary=validateCoverage(coverage,assessments,'full',context,priorCoverage);
 assert(equal(summary,combined.summary),'Combined coverage disagreement');
 const lifecycle=Object.fromEntries(['released','beta-preview','planned','removed-withdrawn','unknown'].map(k=>[k,assessments.records.filter(r=>r.lifecycle===k).length]));
 const material=summary.currentMaterialCells;
 return {assessments,coverage,report:{reviewedDispositions:summary.reviewedDispositions,reviewedAccessible:summary.reviewed,currentMaterialCells:material,states:summary.states,freshAssertions:summary.freshAssertions,lifecycle,immutablePilotRecords:87,newRecords:230}};
}
export function checkMatrices(root=rootDir){
 const expected=rebuildMatrices(root);
 assert(hash(readBytes(root,dataPaths.assessments))===hash(json(expected.assessments))&&hash(readBytes(root,dataPaths.coverage))===hash(json(expected.coverage)),'Accepted C318 matrices differ from exact deterministic reviewed rebuild');
 return expected.report;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 try{
  const [command,...extra]=process.argv.slice(2);assert(!extra.length&&['rebuild','check'].includes(command),'Usage: node scripts/integrate-phase3-matrices.mjs rebuild|check (read-only stdout)');
  console.log(json(command==='rebuild'?rebuildMatrices():checkMatrices()).trimEnd());
 }catch(e){console.error(e.message);process.exitCode=1;}
}
