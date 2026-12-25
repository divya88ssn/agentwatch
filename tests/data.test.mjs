import test from 'node:test';
import assert from 'node:assert/strict';
import {validate,mergeEntries} from '../scripts/data.mjs';
import {refreshDataset} from '../scripts/refresh.mjs';
import {applyEvidence} from '../scripts/apply-evidence.mjs';

const catalog={schemaVersion:1,seedDate:'2026-01-01',categories:[{id:'cat',name:'Category',description:'Description'}],agents:[{id:'a',name:'A',provider:'P',categoryId:'cat',positioning:'A',classification:'seed',roadmapStatus:'unknown',sources:[{id:'gh',label:'Releases',url:'https://github.com/org/repo/releases',method:'github',repository:'org/repo'},{id:'r',label:'Roadmap',url:'https://example.com/roadmap',method:'research'}]}]};
const entry={id:'a:manual',agentId:'a',sourceId:'r',date:'2026-01-01',version:'v1.0',title:'V1',summary:'Human-verified context',status:'released',url:'https://example.com/roadmap',checkedAt:'2026-01-01'};
const dataset={schemaVersion:1,lastRun:null,coverage:{},entries:[entry]};
const now='2026-01-02T09:00:00.000Z';
const release={id:123,tag_name:'1.0',name:'Version 1',published_at:'2026-01-01T12:00:00Z',prerelease:false,draft:false,html_url:'https://github.com/org/repo/releases/tag/1.0'};
const response=records=>({ok:true,json:async()=>records});
const ghMock=async(url,options)=>{assert.match(url,/^https:\/\/api\.github\.com\/repos\/org\/repo\/releases\?/);assert.equal(options.redirect,'error');return response([release,{...release,id:999,tag_name:'2.0',name:'Second',prerelease:true,html_url:'https://github.com/org/repo/releases/tag/2.0'}])};
test('collector preserves enriched release, adds prerelease, repeated refresh is idempotent',async()=>{
 const first=await refreshDataset(catalog,dataset,{now,fetcher:ghMock});assert.equal(first.entries.length,2);assert.ok(first.entries.includes(entry));assert.equal(first.entries.find(e=>e.version==='2.0').status,'prerelease');assert.equal(first.coverage.gh.status,'checked');
 const second=await refreshDataset(catalog,first,{now,fetcher:ghMock});assert.deepEqual(second,first)
});
test('failed source preserves entries and last success',async()=>{
 const first=await refreshDataset(catalog,dataset,{now,fetcher:ghMock});const next=await refreshDataset(catalog,first,{now:'2026-01-03T09:00:00.000Z',fetcher:async()=>({ok:false,status:429})});assert.deepEqual(next.entries,first.entries);assert.equal(next.coverage.gh.status,'failed');assert.equal(next.coverage.gh.lastSuccessAt,'2026-01-02')
});
test('validator rejects wrong origin, wrong agent, and invalid dates',()=>{
 for(const patch of [{url:'https://evil.example/roadmap'},{agentId:'b'},{date:'2026-02-30'}])assert.throws(()=>validate(catalog,{...dataset,entries:[{...entry,...patch}]}));
 assert.throws(()=>validate({...catalog,schemaVersion:2},dataset))
});
test('planned and released statuses remain distinct',()=>{
 const planned={...entry,id:'a:plan',date:'2026-03-01',checkedAt:'2026-01-02',status:'planned'};
 const batch={schemaVersion:1,checkedAt:'2026-01-02',entries:[planned],coverage:{r:{checkedAt:'2026-01-02',status:'checked',detail:'Read official roadmap'}}};
 const merged=applyEvidence(catalog,dataset,batch);assert.equal(merged.entries.length,2);assert.equal(merged.entries[0].status,'planned');assert.equal(merged.entries[1].status,'released');
 assert.throws(()=>applyEvidence(catalog,dataset,{...batch,entries:[{...planned,status:'released'}]}))
});
test('research entry requires a successfully checked registered source',()=>{
 const e={...entry,id:'a:future',checkedAt:'2026-01-02',version:'V2'};
 for(const coverage of [{},{r:{checkedAt:'2026-01-02',status:'failed',detail:'Unavailable'}}])assert.throws(()=>applyEvidence(catalog,dataset,{schemaVersion:1,checkedAt:'2026-01-02',coverage,entries:[e]}))
});
test('invalid feed payload does not replace existing records',async()=>{
 const result=await refreshDataset(catalog,dataset,{now,fetcher:async()=>response([{...release,html_url:'https://evil.example/tag/1.0'}])});assert.deepEqual(result.entries,dataset.entries);assert.equal(result.coverage.gh.status,'failed')
});
test('pagination bounded and explicit partial',async()=>{
 const records=Array.from({length:100},(_,i)=>({...release,id:i+1000,tag_name:String(i+10),html_url:'https://github.com/org/repo/releases/tag/'+(i+10)}));let calls=0;
 const result=await refreshDataset(catalog,dataset,{now,maxPages:1,fetcher:async()=>{calls++;return response(records)}});assert.equal(calls,1);assert.equal(result.coverage.gh.status,'partial')
});
