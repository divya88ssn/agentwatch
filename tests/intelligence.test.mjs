import test from 'node:test';
import assert from 'node:assert/strict';
import {validateIntelligence,applyIntelligence} from '../scripts/intelligence.mjs';
import {collectIntelligence,fingerprint} from '../scripts/collect-intelligence.mjs';
const checkedAt='2026-12-24';
const repo='example/agent';
const release=(id,status='released',date='2026-12-20')=>({id:'hermes:github-'+id,agentId:'hermes',sourceId:'github',date,version:'v'+id,title:'release',summary:'metadata',status,url:'https://github.com/'+repo+'/releases/tag/v'+id,checkedAt});
const r1=release(1), r2=release(2,'released','2026-12-21'), r3=release(3,'prerelease','2026-12-22');
const catalog={schemaVersion:1,seedDate:checkedAt,categories:[{id:'a',name:'A',description:'Category'}],agents:[{id:'hermes',name:'Hermes',provider:'Example',categoryId:'a',positioning:'Pilot',classification:'seed',sources:[{id:'github',method:'github',label:'Official',repository:repo,url:'https://github.com/'+repo+'/releases'}],roadmapStatus:'unknown'}]};
const releases={schemaVersion:1,lastRun:null,coverage:{},entries:[r1,r2,r3]};
const capabilities={schemaVersion:1,themes:[{id:'memory',name:'Memory',description:'context'}],capabilities:[{id:'persistent-memory',themeId:'memory',name:'Persistent memory',description:'Retain context'}]};
const workflows={schemaVersion:1,workflows:[{id:'research',name:'Research',description:'Keep research context',requiredCapabilityIds:['persistent-memory'],limitations:'No validation of complete workflow'}]};
const analysis=(r,overrides={})=>({releaseId:r.id,status:'analyzed',summary:'Remember conversations',sourceUrl:r.url,checkedAt,sourceFingerprint:fingerprint('notes'),...overrides});
const feature=(r,overrides={})=>({id:r.id+':memory',releaseId:r.id,title:'Session retention',summary:'Retains session context',kind:'added',sourceUrl:r.url,evidenceNote:'Release notes state retained context',...overrides});
const mapping=(f,overrides={})=>({changeId:f.id,capabilityId:'persistent-memory',relevance:'direct',rationale:'Notes state persistent context',...overrides});
const a1=analysis(r1),f1=feature(r1),m1=mapping(f1);
function dataset() {return structuredClone({catalog,releases,capabilities,workflows,changes:{schemaVersion:1,releaseAnalyses:[a1],changes:[f1]},mappings:{schemaVersion:1,mappings:[m1]}});}
function batch(r=r2,overrides={}){const f=feature(r);return structuredClone({schemaVersion:1,releaseAnalyses:[analysis(r)],changes:[f],mappings:[mapping(f)],...overrides});}
function payload(r,body='notes'){return {id:Number(r.id.split('-').at(-1)),html_url:r.url,tag_name:r.version,published_at:r.date+'T00:00:00Z',draft:false,prerelease:r.status==='prerelease',body};}
const ok = value => ({ok:true,json:async()=>value});

test('intelligence validator accepts source-linked analysis and cross references',()=>{
  assert.equal(validateIntelligence(dataset()).features.size,1);
});
test('validator rejects unknown or mismatched evidence, dates, enums, IDs, fields and duplicate mappings',()=>{
  for(const mutate of [
    d=>{d.changes.releaseAnalyses[0].releaseId='unknown';},
    d=>{d.changes.changes[0].sourceUrl='https://evil.example/x';},
    d=>{d.changes.releaseAnalyses[0].checkedAt='2026-02-30';},
    d=>{d.changes.changes[0].kind='unsupported';},
    d=>{d.changes.changes[0].evidenceNote=' ';},
    d=>{d.changes.changes[0].body='untrusted raw body';},
    d=>{d.changes.changes.push(d.changes.changes[0]);},
    d=>{d.changes.releaseAnalyses[0].status='unavailable';},
    d=>{d.mappings.mappings[0].changeId='unknown';},
    d=>{d.mappings.mappings[0].capabilityId='unknown';},
    d=>{d.mappings.mappings.push(d.mappings.mappings[0]);},
    d=>{d.workflows.workflows[0].requiredCapabilityIds.push('unknown');},
    d=>{d.capabilities.capabilities[0].themeId='unknown';},
    d=>{d.changes.releaseAnalyses[0].sourceFingerprint='bad';},
  ]) {const d=dataset(); mutate(d);assert.throws(()=>validateIntelligence(d));}
});
test('candidate append is nonmutating and idempotent',()=>{
  const d=dataset(), result=applyIntelligence(d,batch());
  assert.equal(d.changes.changes.length,1);
  assert.equal(result.changes.changes.length,2);
  const again=applyIntelligence({...d,changes:result.changes,mappings:result.mappings},batch());
  assert.deepEqual(again.changes,result.changes);assert.deepEqual(again.mappings,result.mappings);
});
test('corrections need explicit review; partial and failed collection cannot replace prior good analysis',()=>{
  const d=dataset(), modified=batch(r1,{releaseAnalyses:[analysis(r1,{summary:'Corrected'})]});
  assert.throws(()=>applyIntelligence(d,modified),/requires explicit review/);
  const approved=applyIntelligence(d,{...modified,reviewedReleaseIds:[r1.id]});
  assert.equal(approved.changes.releaseAnalyses[0].summary,'Corrected');
  const unavailable=batch(r1,{releaseAnalyses:[analysis(r1,{status:'unavailable',summary:'Source failed'})],changes:[],mappings:[]});
  const preserved=applyIntelligence(d,unavailable);
  assert.deepEqual(preserved.changes,d.changes);assert.deepEqual(preserved.preserved,[r1.id]);
  const partial=batch(r1,{releaseAnalyses:[analysis(r1,{status:'partial',summary:'Incomplete'})]});
  assert.deepEqual(applyIntelligence(d,partial).changes,d.changes);
});
test('collector returns bounded genuine changed bodies, skips known fingerprints and prereleases',async()=>{
  const requests=[];
  const result=await collectIntelligence(catalog,releases,dataset().changes,{agents:['hermes'],checkedAt,limit:10,
    fetcher:async url=>{requests.push(url);return ok(url.endsWith('/1')?payload(r1):payload(r2,'a new notes body'));}});
  assert.equal(requests.length,2);assert(requests.every(url=>url.startsWith('https://api.github.com/repos/'+repo+'/releases/')));
  assert.equal(result.records.length,1);assert.equal(result.records[0].releaseId,r2.id);
  assert.equal(result.records[0].sourceFingerprint,fingerprint('a new notes body'));
  assert.equal(result.coverage[0].unchanged,1);
});
test('collector retries partial existing research, records truncation, does not invent notes',async()=>{
  const d=dataset();d.changes.releaseAnalyses[0].status='partial';
  let result=await collectIntelligence(catalog,releases,d.changes,{agents:['hermes'],checkedAt,limit:1,offset:1,
    fetcher:async()=>ok(payload(r1))});
  assert.equal(result.records[0].disposition,'recheck');
  result=await collectIntelligence(catalog,releases,d.changes,{agents:['hermes'],checkedAt,limit:1,maxBodyBytes:3,
    fetcher:async()=>ok(payload(r2,'long note'))});
  assert.equal(result.records[0].status,'truncated');assert.equal(result.records[0].body,'lon');
  assert.equal(result.records[0].sourceFingerprint,fingerprint('long note'));
  assert.equal(result.coverage[0].status,'partial');
  result=await collectIntelligence(catalog,releases,d.changes,{agents:['hermes'],checkedAt,limit:1,
    fetcher:async()=>ok(payload(r2,''))});
  assert.equal(result.records[0].status,'empty');assert.equal(result.records[0].body,'');
});
test('collector rejects mismatched identity and stops source after rate limit',async()=>{
  let calls=0;
  const result=await collectIntelligence(catalog,releases,dataset().changes,{agents:['hermes'],checkedAt,limit:3,includePrerelease:true,
    fetcher:async()=>{calls++;return {ok:false,status:429};}});
  assert.equal(calls,1);assert.equal(result.coverage[0].failed,3);assert.equal(result.coverage[0].status,'failed');
  assert(result.records.every(r=>r.status==='failed'&&!('body' in r)));
  const wrong=await collectIntelligence(catalog,releases,dataset().changes,{agents:['hermes'],checkedAt,limit:1,
    fetcher:async()=>ok(payload(r1))});
  assert.equal(wrong.records[0].status,'failed');assert.match(wrong.records[0].detail,/identity/);
});
