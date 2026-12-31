import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,cpSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import ts from 'typescript';
import {rebuildMatrices,checkMatrices,loadC318Receipt} from '../scripts/integrate-phase3-matrices.mjs';
import {phaseStatus} from '../scripts/phase-status.mjs';
const root=fileURLToPath(new URL('..',import.meta.url));
const read=p=>JSON.parse(readFileSync(join(root,p),'utf8'));
const paths={a:'data/capability-assessments.json',c:'data/capability-assessment-coverage.json',r:'docs/engineering/phase3-capability-atlas/contracts/c318-integration-v1.json',l:'docs/engineering/phase3-capability-atlas/task-status.json'};
const rebuilt=rebuildMatrices(root);
test('C318 reproducible frozen reviewed rebuild; immutable pilot once and exact canonical order',()=>{
 assert.deepEqual(rebuildMatrices(root),rebuilt);assert.deepEqual(checkMatrices(root),rebuilt.report);
 const receipt=loadC318Receipt(root),actual=read(paths.a),coverage=read(paths.c);
 assert.equal(actual.records.length,317);assert.equal(coverage.cells.length,1029);
 assert.deepEqual(actual.records.slice(0,87).map(r=>r.id),receipt.pilotRecordIds);
 const pilotRecords=new Map(receipt.pilotRecordOrder.flatMap(a=>read('data/backfill/phase3/pilot/'+a+'.json').records).map(r=>[r.id,r]));
 for(const item of actual.records.slice(0,87))assert.deepEqual(item,pilotRecords.get(item.id));
 for(const a of receipt.pilotRecordOrder)assert.deepEqual(coverage.cells.filter(c=>c.agentId===a),read('data/backfill/phase3/pilot/'+a+'.json').cells);
 assert.equal(new Set(actual.records.map(r=>r.id)).size,317);
 assert.deepEqual(rebuilt.report.reviewedDispositions,{canonical:378,granular:504,controls:147});
 assert.deepEqual(rebuilt.report.currentMaterialCells,{canonical:166,granular:116,controls:35});
 assert.deepEqual(rebuilt.report.lifecycle,{released:256,'beta-preview':42,planned:0,'removed-withdrawn':0,unknown:19});
 assert.deepEqual(rebuilt.report.freshAssertions,{positive:317,negative:0});
});
function fixture(fn){
 const dir=mkdtempSync(join(tmpdir(),'c318-test-'));
 try{for(const p of ['docs','data'])cpSync(join(root,p),join(dir,p),{recursive:true});fn(dir);}
 finally{rmSync(dir,{recursive:true,force:true});}
}
test('C318 rejects changed receipt, missing/extra sibling, altered review binding or pilot, duplicate and reordered canonical data',()=>{
 fixture(dir=>{
  const change=(p,transform,re,checker=checkMatrices)=>{
   const loc=join(dir,p),original=readFileSync(loc);const d=JSON.parse(original);transform(d);writeFileSync(loc,JSON.stringify(d,null,2)+'\n');try{assert.throws(()=>checker(dir),re);}finally{writeFileSync(loc,original);}
  };
  change(paths.r,d=>d.lanes[0].semanticReview='self-approved',/receipt/);
  const managed='data/backfill/phase3/scale/managed.json';
  change(managed,d=>d.records[0].reviewRef='pending-author-review',/packet/);
  change(managed,d=>d.cells.pop(),/packet/);
  change(managed,d=>d.records.push(d.records[0]),/packet/);
  change('data/backfill/phase3/pilot/dots.json',d=>d.records[0].mode='unsupported',/pilot/);
  change(paths.a,d=>d.records.reverse(),/deterministic reviewed rebuild/);
  change(paths.c,d=>d.cells[0].status='unavailable',/deterministic reviewed rebuild/);
  const sibling=join(dir,'data/backfill/phase3/scale/extra.json');writeFileSync(sibling,'{}');assert.throws(()=>checkMatrices(dir),/extra sibling/);rmSync(sibling);
  rmSync(join(dir,managed));assert.throws(()=>checkMatrices(dir),/Missing or extra sibling/);
 });
});
test('C318 phase-report gate retains C301 null baseline until verified, refuses tampered accepted data after verification',()=>{
 fixture(dir=>{
  const p=join(dir,paths.l),ledger=JSON.parse(readFileSync(p));const task=ledger.tasks.find(t=>t.id==='C318');
  // Exercise the pre-C318 acceptance gate against a coherent synthetic baseline.
  // Later dependent tasks may be started in the real ledger, but cannot be
  // started in a fixture where C318 is deliberately set to unverified.
  for(const dependent of ledger.tasks.filter(t=>['C320','C321','C322'].includes(t.id))){
   dependent.implementation='not-started';dependent.verification='not-run';dependent.remaining=['Synthetic baseline pending verified prerequisite'];
   for(const c of dependent.acceptance){c.status='pending';c.evidence=[];}
  }
  // A published real product ledger must not make this earlier synthetic
  // C318 gate incoherent. Product acceptance is held pending in both branches.
  const productPath=join(dir,'docs/engineering/phase3-capability-atlas/product-phase-status.json');
  const productLedger=JSON.parse(readFileSync(productPath));
  for(const requirement of productLedger.phases[0].requirements){
   requirement.status='pending';requirement.evidence=[];requirement.remaining='Synthetic product baseline pending';
  }
  writeFileSync(productPath,JSON.stringify(productLedger,null,2));
  const apply=(passed)=>{task.implementation='implemented';task.verification=passed?'passed':'partial';task.remaining=passed?[]:['Independent review pending'];for(const c of task.acceptance){c.status=passed?'passed':'partial';c.evidence=['synthetic fixture review'];}writeFileSync(p,JSON.stringify(ledger,null,2));};
  apply(false);const before=phaseStatus(dir);assert.equal(before.phase3.researchTargets.canonical.actualReviewed,null);
  apply(true);const after=phaseStatus(dir);assert.equal(after.phase3.researchTargets.canonical.actualReviewed,378);assert.deepEqual(after.phase3.researchCoverage.currentMaterialCells,{canonical:166,granular:116,controls:35});
  assert.deepEqual(after.overallBacklog,before.overallBacklog);assert.deepEqual(after.product,before.product);assert.deepEqual(after.coverage,before.coverage);assert.deepEqual(after.phase3.product,before.phase3.product);
  const a=join(dir,paths.a);const changed=JSON.parse(readFileSync(a));changed.records.pop();writeFileSync(a,JSON.stringify(changed));assert.throws(()=>phaseStatus(dir),/deterministic reviewed rebuild/);
 });
});
const compile=(name,imports={})=>{
 let source=ts.transpileModule(readFileSync(join(root,'src/'+name+'.ts'),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
 for(const [k,v] of Object.entries(imports))source=source.replaceAll("'./"+k+"'",JSON.stringify(v)).replaceAll('"./'+k+'"',JSON.stringify(v));
 return 'data:text/javascript;base64,'+Buffer.from(source).toString('base64');
};
test('C318 all 21 canonical profiles preserve six themes and 18 rows, modes nonexclusive and qualifiers retained',async()=>{
 const contractUrl=compile('capability-assessment-contract'),profileUrl=compile('capability-profile');
 const assessmentUrl=compile('capability-assessment',{'capability-assessment-contract':contractUrl,'capability-profile':profileUrl});
 const {projectCanonicalProfiles}=await import(assessmentUrl);
 const {summarizeCanonicalProfileModes}=await import(compile('capability-mode-distribution',{'capability-assessment-contract':contractUrl}));
 const catalog=read('data/catalog.json'),legacy=read('data/capabilities.json');
 const profiles=projectCanonicalProfiles(catalog,legacy,rebuilt.assessments.records,rebuilt.coverage.cells);
 assert.equal(profiles.size,21);let totalRows=0;
 for(const [agent,profile] of profiles){
  const rows=profile.groups.flatMap(g=>g.rows),summary=summarizeCanonicalProfileModes(profile);
  totalRows+=rows.length;assert.equal(rows.length,18);assert.equal(profile.groups.length,6);assert.deepEqual(profile.groups.map(g=>g.theme.id),legacy.themes.map(t=>t.id));
  assert.deepEqual(rows.map(r=>r.targetId),legacy.themes.flatMap(t=>legacy.capabilities.filter(c=>c.themeId===t.id).map(c=>c.id)));
  assert.equal(summary.fullDenominator,18);assert.equal(summary.visibleDenominator,18);assert.equal(summary.nonexclusive,true);
  for(const members of Object.values(summary.members))for(const ids of Object.values(members)){assert.equal(ids.length,new Set(ids).size);assert(ids.every(id=>rows.some(r=>r.targetId===id)));}
  for(const row of rows)for(const p of row.result.paths)for(const detail of p.modeDetails)if(detail.documentedCurrent)assert.equal(detail.status,'documented');
  for(const row of rows)assert(row.result.paths.every(p=>p.active.every(r=>r.agentId===agent&&r.targetKind==='legacy'&&!r.controlProbeId)));
 }
 assert.equal(totalRows,378);
});
