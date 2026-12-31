import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import ts from 'typescript';
import {composeEvidenceExpansion} from '../src/capability-evidence-expansion.mjs';
import {validateAcceptedExpansion} from '../scripts/validate-capability-evidence-expansion.mjs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const json=path=>JSON.parse(read(path));
const data=name=>json('data/'+name+'.json');
const baselineAssessment=data('capability-assessments'),baselineCoverage=data('capability-assessment-coverage');
const overlay=data('capability-evidence-expansion');
const compile=(module,imports={})=>{
 let source=ts.transpileModule(read('src/'+module+'.ts'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
 for(const [key,value] of Object.entries(imports))source=source.replaceAll("'./"+key+"'",JSON.stringify(value)).replaceAll('"./'+key+'"',JSON.stringify(value));
 return 'data:text/javascript;base64,'+Buffer.from(source).toString('base64');
};
const contract=compile('capability-assessment-contract'),profile=compile('capability-profile');
const assessment=compile('capability-assessment',{'capability-assessment-contract':contract,'capability-profile':profile});
const detail=compile('capability-evidence-detail',{'capability-assessment':assessment});
const {buildCapabilityEvidenceDetail}=await import(detail);
const {defaultAtlasFilters,domainTargets,summarizeDomainCell,evaluateAtlasCell}=await import(compile('capability-atlas-view',{'capability-assessment-contract':contract,'capability-assessment':assessment,'capability-evidence-detail':detail}));
const catalog=data('catalog'),legacy=data('capabilities'),taxonomy=data('capability-taxonomy-v2');
const context={catalog,legacy,taxonomy,releases:data('releases'),changes:data('changes'),mappings:data('mappings'),market:data('market-coverage')};

test('CEE02 empty overlay preserves exact historical data and all 1197 domain/facet view projections',()=>{
 const empty={...overlay,waves:[]};
 const {assessments,coverage}=composeEvidenceExpansion(baselineAssessment,baselineCoverage,empty);
 assert.strictEqual(assessments,baselineAssessment);assert.strictEqual(coverage,baselineCoverage);
 const freeze=json('docs/engineering/phase3-capability-atlas/evidence-expansion/cee-v1-freeze.json');
 for(const name of ['capability-assessments','capability-assessment-coverage']){
  const path='data/'+name+'.json';
  assert.equal(createHash('sha256').update(read(path)).digest('hex'),freeze.baselineSha256[path]);
 }
 let count=0;
 for(const a of catalog.agents)for(const g of domainTargets(taxonomy))for(const target of g.targets){
  assert.deepEqual(summarizeDomainCell(assessments.records,coverage.cells,a.id,target,defaultAtlasFilters,context,true),summarizeDomainCell(baselineAssessment.records,baselineCoverage.cells,a.id,target,defaultAtlasFilters,context,true));
  assert.deepEqual(evaluateAtlasCell(assessments.records,coverage.cells,a.id,target,defaultAtlasFilters),evaluateAtlasCell(baselineAssessment.records,baselineCoverage.cells,a.id,target,defaultAtlasFilters));
  count++;
 }
 assert.equal(count,1197);
});

test('CEE02 persisted accepted input validates and separate CLI reports research rather than support',()=>{
 const {summary}=validateAcceptedExpansion();
 const result=JSON.parse(execFileSync(process.execPath,[new URL('../scripts/cee-status.mjs',import.meta.url).pathname,'--json'],{encoding:'utf8'}));
 const {byWave,...totals}=result;assert.deepEqual(totals,summary);
 assert.deepEqual(byWave.map(w=>[w.waveId,w.planned]),[['pilot',27],['depth',425],['high-breadth',366],['remaining-breadth',291]]);
 for(const field of ['planned','acceptedDispositions','attempted','accessed','reviewed','material','blocked','plannedNotAttempted'])assert.equal(byWave.reduce((sum,w)=>sum+w[field],0),summary[field],field);
 assert.equal(summary.planned,1109);
 assert.ok(summary.material<=summary.reviewed);assert.ok(summary.reviewed<=summary.attempted);assert.ok(summary.accessed<=summary.attempted);
 if(!overlay.waves.length)for(const field of ['attempted','accessed','reviewed','material','blocked'])assert.equal(summary[field],0,field);
});

test('CEE02 app consumption and build gate address only accepted composition',()=>{
 const app=read('src/main.tsx');
 assert.match(app,/import acceptedExpansionData from '\.\.\/data\/capability-evidence-expansion\.json'/);
 assert.match(app,/composeEvidenceExpansion\(assessmentData as AssessmentDataset,assessmentCoverageData as CoverageDataset,acceptedExpansionData\)/);
 assert.match(app,/records=\{composedEvidence\.assessments\.records\} coverage=\{composedEvidence\.coverage\.cells\}/);
 assert.doesNotMatch(app,/import .*candidate/i);
 const pkg=json('package.json');
 for(const script of ['ci','build','dev'])assert.match(pkg.scripts[script],/npm run validate-capability-evidence-expansion/);
});

// Synthetic projection only: accepted-like in-memory object, never a published
// packet, vendor fact or proof of a real implementation mode. The core validator
// separately exercises exact receipt gates; these tests exercise the UI selectors.
test('CEE02 synthetic native/negative and failed/partial projection retain exact scope and history',()=>{
 const targets=domainTargets(taxonomy).flatMap(g=>g.targets);
 const target=id=>targets.find(t=>t.targetId===id);
 const source=catalog.agents.find(a=>a.id==='dots').sources.find(s=>s.id==='dots-help');
 const checkDate='2027-01-01T00:00:00Z';
 const synthetic=(targetId,mode)=>({id:'synthetic-only-'+targetId,agentId:'dots',targetKind:'v2-leaf',targetId,pathKey:'synthetic-path',pathTitle:'SYNTHETIC only',pathSummary:'Not a vendor fact.',scope:{product:'dots',version:'SYNTHETIC fixture',plan:null,platform:null,geography:null,deployment:null,prerequisites:[],permissions:[]},mode,evidenceState:'documented-direct',lifecycle:'released',assertion:mode==='unsupported'?'negative':'positive',evidenceNote:'SYNTHETIC not a vendor fact.',limitations:[],evidenceRefs:[{sourceId:source.id,url:source.url,kind:'official-doc',locator:'SYNTHETIC not a vendor claim'}],checkedAt:checkDate,sourcePublishedAt:null,observedEventDate:null,reviewRef:'synthetic-review-only'});
 const native=synthetic('terminal-execution','native'),negative=synthetic('source-citations','unsupported');
 const disposition=(r,outcome)=>({agentId:r.agentId,targetId:r.targetId,targetKind:r.targetKind,attemptedAt:checkDate,accessed:true,outcome,sourceChecks:[{sourceId:source.id,url:source.url,status:'checked',checkedAt:checkDate,note:'Synthetic fixture'}],searchScope:'Synthetic only',limitations:outcome==='partial'?['Synthetic unresolved aspect']:[],nextAction:outcome==='partial'?'Synthetic follow-up':null,lastSuccessAt:outcome==='partial'?null:checkDate,assessmentIds:[r.id],reviewRef:'synthetic-review-only'});
 const original=baselineCoverage.cells.find(c=>!c.controlProbeId&&c.agentId==='hermes'&&c.targetId==='agent-delegation');
 const failed={agentId:'hermes',targetId:'agent-delegation',targetKind:'v2-leaf',attemptedAt:checkDate,accessed:false,outcome:'unavailable',sourceChecks:[{...original.sourceChecks[0],status:'unavailable',checkedAt:checkDate,note:'Synthetic fixture failure'}],searchScope:'Synthetic only',limitations:['Synthetic source failure'],nextAction:'Synthetic retry',lastSuccessAt:original.lastSuccessAt,assessmentIds:[],reviewRef:'synthetic-review-only'};
 const candidate={...overlay,waves:[{waveId:'pilot',packets:[{records:[native,negative],dispositions:[disposition(native,'partial'),disposition(negative,'documented'),failed]}]}]};
 const {assessments,coverage}=composeEvidenceExpansion(baselineAssessment,baselineCoverage,candidate);
 const marks=(agent,id,mode='all')=>summarizeDomainCell(assessments.records,coverage.cells,agent,target(id),{...defaultAtlasFilters,mode},context,true);
 assert.deepEqual(marks('dots','terminal-execution').map(m=>m.mode).sort(),['native','unverified']);
 assert.match(marks('dots','terminal-execution','unverified')[0].uncertainty,/Known path \+ unresolved: Partial research/);
 assert.deepEqual(marks('dots','source-citations').map(m=>m.mode),['unsupported']);
 assert.deepEqual(marks('hermes','terminal-execution').map(m=>m.mode),['unverified']);
 assert.deepEqual(marks('hermes','source-citations').map(m=>m.mode),['unverified']);
 const selected=evaluateAtlasCell(assessments.records,coverage.cells,'dots',target('terminal-execution'),defaultAtlasFilters).assessment;
 const nativeDetail=buildCapabilityEvidenceDetail(context,selected,selected.query);
 assert.equal(nativeDetail.state,'resolved');
 const path=nativeDetail.paths.find(p=>p.pathKey===native.pathKey);
 assert.equal(path.scope.product,'dots');assert.equal(path.scope.version,'SYNTHETIC fixture');
 assert.equal(path.modes.find(m=>m.mode==='native').records[0].references[0].link.href,source.url);
 const preserved=coverage.cells.find(c=>!c.controlProbeId&&c.agentId==='hermes'&&c.targetId==='agent-delegation');
 assert.equal(preserved.lastSuccessAt,original.lastSuccessAt);assert.deepEqual(preserved.assessmentIds,original.assessmentIds);
 assert.match(marks('hermes','agent-delegation','unverified')[0].uncertainty,/Source unavailable/);
 assert.ok(assessments.records.some(r=>original.assessmentIds.includes(r.id)));
 const failedAssessment=evaluateAtlasCell(assessments.records,coverage.cells,'hermes',target('agent-delegation'),defaultAtlasFilters).assessment;
 const failedDetail=buildCapabilityEvidenceDetail(context,failedAssessment,failedAssessment.query);
 assert.equal(failedDetail.state,'resolved');assert.equal(failedDetail.coverage.status,'unavailable');
 assert.ok(failedDetail.paths.flatMap(p=>p.modes.flatMap(m=>m.records)).some(r=>original.assessmentIds.includes(r.record.id)));
 assert.deepEqual(assessments.records.filter(r=>r.targetKind!=='v2-leaf'||r.controlProbeId),baselineAssessment.records.filter(r=>r.targetKind!=='v2-leaf'||r.controlProbeId));
 assert.deepEqual(coverage.cells.filter(c=>c.targetKind!=='v2-leaf'||c.controlProbeId),baselineCoverage.cells.filter(c=>c.targetKind!=='v2-leaf'||c.controlProbeId));
 assert.equal(baselineAssessment.records.some(r=>r.id===native.id),false);
});
