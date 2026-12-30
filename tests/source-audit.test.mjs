import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildReport,renderReport} from '../scripts/source-audit.mjs';
const fixture=()=>({catalog:{agents:[{id:'a',name:'Agent',categoryId:'managed',sources:[{id:'s',method:'research',url:'https://example.com/docs'}]}]},releases:{entries:[],coverage:{s:{lastSuccessAt:'2026-12-25',status:'partial',checkedAt:'2026-12-25',detail:'Historic sample'}},lastRun:'2026-12-25T00:00:00Z'},changes:{releaseAnalyses:[],changes:[]},market:{agents:[],assessedAt:'2026-12-25'},baseSha:'a'.repeat(40)});
const make=(over={})=>({date:'2027-01-04',startedAt:'2027-01-04T14:00:00Z',finishedAt:'2027-01-04T15:00:00Z',candidateStatus:'not-created',rows:[{sourceId:'s',attemptedAt:'2027-01-04T14:01:00Z',lastSuccessAt:'2027-01-04T14:01:00Z',status:'checked',outcome:'no-material-change',coverage:'All listed items in week reviewed',evidenceUrls:['https://example.com/docs'],materialChanges:[],nextAction:'Check next week',...over}]});
test('historical baseline is honest and stable',()=>{const r=buildReport({...fixture(),baseline:true});assert.equal(r.rows[0].status,'not-attempted');assert.equal(r.rows[0].lastSuccessAt,'2026-12-25');assert.match(renderReport(r),/historical-baseline/);assert.equal(renderReport(r),renderReport(buildReport({...fixture(),baseline:true})));});
test('checked source can report no material change',()=>assert.equal(buildReport({...fixture(),audit:make()}).rows[0].outcome,'no-material-change'));
test('partial source cannot claim no change',()=>assert.throws(()=>buildReport({...fixture(),audit:make({status:'partial'})}),/cannot claim no change/));
test('failed source retains last success',()=>{assert.throws(()=>buildReport({...fixture(),audit:make({status:'failed',outcome:'undetermined'})}),/cannot advance/);assert.equal(buildReport({...fixture(),audit:make({status:'failed',outcome:'undetermined',lastSuccessAt:'2026-12-25'})}).rows[0].lastSuccessAt,'2026-12-25');});
test('every source is mandatory',()=>assert.throws(()=>buildReport({...fixture(),audit:{...make(),rows:[]}}),/one row per/));
test('material changes must cite evidence',()=>assert.throws(()=>buildReport({...fixture(),audit:make({outcome:'material-change',materialChanges:['new item'],evidenceUrls:[]})}),/checked needs/));
test('previous weekly audit successes are retained on failure',()=>{const previousReport=buildReport({...fixture(),audit:make()});const audit={...make({status:'failed',outcome:'undetermined',lastSuccessAt:'2027-01-04T14:01:00Z',attemptedAt:'2027-01-11T14:01:00Z'}),date:'2027-01-11',startedAt:'2027-01-11T14:00:00Z',finishedAt:'2027-01-11T15:00:00Z'};assert.equal(buildReport({...fixture(),audit,previousReport}).rows[0].lastSuccessAt,'2027-01-04T14:01:00Z');});
test('dated records retain status while released freshness excludes prerelease',()=>{const f=fixture();f.releases.entries=[{id:'old',agentId:'a',sourceId:'s',date:'2026-11-01',status:'released'},{id:'new',agentId:'a',sourceId:'s',date:'2026-12-20',status:'planned'}];f.changes.releaseAnalyses=[{releaseId:'old',status:'partial',checkedAt:'2026-12-25'}];f.market.agents=[{agentId:'a',observations:[{sourceUrl:'https://example.com/alternate',checkedAt:'2026-12-25'}]}];const r=buildReport({...f,baseline:true});assert.equal(r.rows[0].published.latestReleasedRecord.id,'old');assert.equal(r.rows[0].published.latestDatedRecord.status,'planned');assert.equal(r.agentSummary[0].partialAnalysisCount,1);assert.equal(r.agentSummary[0].currentObservationCount,1);assert.equal(r.rows[0].published.exactUrlCurrentObservationCount,0);assert.equal(r.agentSummary[0].priorLatestCheck,'2026-12-25');});
test('candidate evidence remains separate and not-created rejects details',()=>{const a=make();a.candidate={releaseDelta:2,sha:'b'.repeat(40)};assert.throws(()=>buildReport({...fixture(),audit:a}),/invalid candidate/);a.candidateStatus='pending-review';const r=buildReport({...fixture(),audit:a});assert.equal(r.candidate.releaseDelta,2);assert.equal(r.publishedSnapshot.releaseCount,0);assert.equal(r.candidate.analysisDelta,null);});
test('previous future or same-week report is rejected',()=>{const previousReport=buildReport({...fixture(),audit:make()});assert.throws(()=>buildReport({...fixture(),audit:make(),previousReport}),/precede/);});
test('partial cannot regress recorded successful check or use future success',()=>{assert.throws(()=>buildReport({...fixture(),audit:make({status:'partial',outcome:'undetermined',lastSuccessAt:null})}),/regress/);assert.throws(()=>buildReport({...fixture(),audit:make({status:'partial',outcome:'undetermined',lastSuccessAt:'2027-01-05T14:01:00Z'})}),/invalid success time/);});
test('historical baseline may be predecessor to first weekly run',()=>{const prior=buildReport({...fixture(),baseline:true});assert.equal(buildReport({...fixture(),audit:make(),previousReport:prior}).rows[0].status,'checked');});
test('development rehearsal is explicitly labeled, stable, and cannot serve as weekly predecessor',()=>{
 const audit={...make(),date:'2026-12-30',startedAt:'2026-12-30T14:00:00Z',finishedAt:'2026-12-30T15:00:00Z',rows:[{...make().rows[0],attemptedAt:'2026-12-30T14:01:00Z',lastSuccessAt:'2026-12-30T14:01:00Z'}]};
 const rehearsal=buildReport({...fixture(),audit,rehearsal:true});
 assert.equal(rehearsal.kind,'development-rehearsal');
 assert.match(renderReport(rehearsal),/not a scheduled weekly audit/);
 assert.throws(()=>buildReport({...fixture(),audit:make(),previousReport:rehearsal}),/rehearsal or unknown report/);
 assert.throws(()=>buildReport({...fixture(),baseline:true,rehearsal:true}),/mutually exclusive/);
});
test('weekly key and actual Eastern interval distinguish scheduled windows, recovery, and rehearsals',()=>{
 const w=make();assert.equal(buildReport({...fixture(),audit:w}).runWindow.runType,'scheduled-window');
 const bad={...w,date:'2027-01-05',startedAt:'2027-01-05T14:00:00Z',finishedAt:'2027-01-05T15:00:00Z',rows:[{...w.rows[0],attemptedAt:'2027-01-05T14:01:00Z',lastSuccessAt:'2027-01-05T14:01:00Z'}]};
 assert.throws(()=>buildReport({...fixture(),audit:bad}),/Eastern Monday/);
 const delayed={...bad,date:'2027-01-04'};assert.throws(()=>buildReport({...fixture(),audit:delayed}),/scheduled-window must start/);
 assert.throws(()=>buildReport({...fixture(),audit:{...delayed,runType:'recovery'}}),/recovery requires reason/);
 const recovered=buildReport({...fixture(),audit:{...delayed,runType:'recovery',recoveryReason:'Earlier run failed; retry within same week'}});
 assert.equal(recovered.runWindow.runType,'recovery');assert.match(renderReport(recovered),/not proof/);
 assert.throws(()=>buildReport({...fixture(),audit:{...w,finishedAt:'2027-01-05T15:00:00Z'}}),/cross-day finish/);
 assert.equal(buildReport({...fixture(),audit:{...w,finishedAt:'2027-01-05T15:00:00Z',delayedFinishReason:'Review continued'}}).runWindow.delayedFinishReason,'Review continued');
 assert.throws(()=>buildReport({...fixture(),audit:{...w,finishedAt:'2027-01-11T15:00:00Z',delayedFinishReason:'too late'}}),/outside keyed Eastern week/);
});
test('rehearsal stops same API after explicit rate/access restriction and retains skipped sources',async()=>{
 const {githubRehearsalRows}=await import('../scripts/source-audit-rehearsal.mjs');
 const ss=new Map(['a','b','c'].map(id=>[id,{id,method:'github',url:'https://github.com/example/'+id+'/releases'}]));
 let calls=0;
 const rows=await githubRehearsalRows(ss,{entries:[]},new Map([['a','2026-12-25'],['b','2026-12-25'],['c',null]]),{
 now:()=> '2026-12-30T20:00:00Z',
 collector:async()=>{calls++;return{status:'failed',entries:[],detail:'Page 1: HTTP 429 (rate limit or access restriction)'};}
 });
 assert.equal(calls,1);assert.deepEqual(rows.map(r=>r.status),['failed','not-attempted','not-attempted']);assert.equal(rows[1].attemptedAt,null);assert.equal(rows[1].lastSuccessAt,'2026-12-25');assert.equal(rows[2].lastSuccessAt,null);
});
