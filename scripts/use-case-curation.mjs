import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

const iso=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!Number.isNaN(Date.parse(x))&&new Date(x).toISOString().startsWith(x);
const nonempty=x=>typeof x==='string'&&x.trim().length>0;
const kinds=['community-report','vendor-case-study','documented-tutorial'];
const compatible={
 'community-report':['first-person-project','community-forum','app-store-review'],
 'vendor-case-study':['provider-case-study','provider-showcase'],
 'documented-tutorial':['tutorial','tutorial-recipe-index','provider-showcase']
};
function assertSource(e,sourceIds){
 const s=sourceIds.get(e.sourceId);
 assert.ok(s&&s.agentId===e.agentId&&s.url===e.sourceUrl&&s.scope==='individual-evidence-page');
 assert.ok(compatible[e.kind]?.includes(s.sourceClass),'evidence kind/source class mismatch: '+e.id);
}

export const canonicalUrl=url=>{
 const u=new URL(url);assert.equal(u.protocol,'https:');assert.ok(!u.username&&!u.password);
 u.hash='';for(const key of [...u.searchParams.keys()])if(/^utm_|^(ref|fbclid|gclid)$/i.test(key))u.searchParams.delete(key);
 u.searchParams.sort();u.pathname=u.pathname.replace(/\/$/,'')||'/';return u.toString();
};
const identity=e=>[e.agentId,canonicalUrl(e.sourceUrl),e.title.trim().toLowerCase().replace(/\s+/g,' ')].join('|');
export const fingerprint=c=>createHash('sha256').update(JSON.stringify([c.record,c.productIdentity,c.sourceLocator,c.sourceHealth,c.revisionCheckedAt])).digest('hex');
export function validateCandidates({catalog,sources,accepted,queue,audit,archive}){
 const agents=new Set(catalog.agents.map(a=>a.id)),sourceIds=new Map(sources.sources.map(s=>[s.id,s]));
 assert.equal(queue.schemaVersion,1);assert.ok(iso(queue.assessedAt));assert.equal(audit.schemaVersion,1);assert.ok(iso(audit.assessedAt));
 const expected=[...agents].sort();assert.deepEqual(audit.agents.map(a=>a.agentId).sort(),expected);
 for(const a of audit.agents){assert.ok(iso(a.checkedAt)&&a.checkedAt<=audit.assessedAt);assert.ok(nonempty(a.scope)&&nonempty(a.note));
  assert.ok(['accepted-seed','reported-story-candidate','reviewed-reported-story','reviewed-no-reported-story'].includes(a.storyOutcome));
  assert.ok(['verified','previously-verified','searched-none-verified'].includes(a.recurringOutcome));
  assert.equal(a.queuedCandidates,queue.candidates.filter(c=>c.record.agentId===a.agentId).length);assert.ok(a.sourceIds.length);assert.ok(a.sourceIds.every(id=>sourceIds.get(id)?.agentId===a.agentId));
  assert.ok(Array.isArray(a.failedOrLimitedUrls));a.failedOrLimitedUrls.forEach(canonicalUrl);
  const reportedQueued=queue.candidates.some(c=>c.record.agentId===a.agentId&&c.record.kind!=='documented-tutorial');
  const reportedAccepted=accepted.entries.some(e=>e.agentId===a.agentId&&e.kind!=='documented-tutorial');
  if(a.storyOutcome==='reported-story-candidate')assert.ok(reportedQueued,'reported candidate missing');
  if(a.storyOutcome==='reviewed-reported-story')assert.ok(reportedAccepted,'reviewed report missing');
  if(a.storyOutcome==='reviewed-no-reported-story')assert.ok(!reportedQueued&&!reportedAccepted,'no-story audit conflicts with report evidence');
  if(a.storyOutcome==='accepted-seed')assert.ok(accepted.entries.some(e=>e.agentId===a.agentId),'seed record missing');
  if(a.recurringOutcome==='searched-none-verified')assert.ok(!sources.sources.some(s=>s.agentId===a.agentId&&s.scope==='recurring-discovery-surface'));
 }
 if(archive){
  assert.equal(archive.schemaVersion,1);assert.ok(iso(archive.assessedAt));
  const archivedIds=new Set();
  for(const c of archive.promoted){
   assert.ok(!archivedIds.has(c.record.id),'duplicate archived candidate');archivedIds.add(c.record.id);
   assertSource(c.record,sourceIds);assert.equal(c.review.status,'approved');assert.ok(nonempty(c.review.reviewer)&&nonempty(c.review.notes));
   assert.ok(iso(c.review.reviewedAt)&&c.review.reviewedAt>=c.revisionCheckedAt);assert.equal(c.review.fingerprint,fingerprint(c));assert.equal(c.sourceHealth,'readable');
   assert.deepEqual(accepted.entries.find(e=>e.id===c.record.id),c.record,'archived record differs from accepted proposal');
  }
 }
 const ids=new Set(accepted.entries.map(r=>r.id)),keys=new Set(accepted.entries.map(identity));
 for(const c of queue.candidates){
  const e=c.record;assert.ok(agents.has(e.agentId)&&e.id.startsWith(e.agentId+':'));assert.ok(kinds.includes(e.kind));
  assert.ok(iso(e.checkedAt)&&e.checkedAt<=queue.assessedAt);assert.ok(e.publishedAt===null||iso(e.publishedAt)&&e.publishedAt<=e.checkedAt);
  assertSource(e,sourceIds);
  for(const f of ['title','domain','attribution','summary','trigger','inputs','actions','output','limitations'])assert.ok(nonempty(e[f]),f);
  assert.ok(nonempty(c.productIdentity)&&nonempty(c.sourceLocator));assert.ok(['readable','unavailable','changed'].includes(c.sourceHealth));assert.ok(iso(c.revisionCheckedAt)&&c.revisionCheckedAt<=queue.assessedAt);
  assert.ok(!ids.has(e.id),'duplicate ID: '+e.id);ids.add(e.id);
  const key=identity(e);assert.ok(!keys.has(key),'duplicate source/workflow: '+e.id);keys.add(key);
  assert.ok(['pending','approved','rejected'].includes(c.review.status));
  if(c.review.status==='pending'){assert.equal(c.review.reviewer,null);assert.equal(c.review.reviewedAt,null);assert.equal(c.review.notes,null);}
  else {assert.ok(nonempty(c.review.reviewer)&&nonempty(c.review.notes));assert.ok(iso(c.review.reviewedAt)&&c.review.reviewedAt>=c.revisionCheckedAt);assert.equal(c.review.fingerprint,fingerprint(c),'review must reference exact candidate revision');}
 }
}
export function preparePublication(input){
 validateCandidates(input);
 const {accepted,queue}=input;
 const approved=queue.candidates.filter(c=>c.review.status==='approved');
 if(approved.length===0)return {...accepted,entries:[...accepted.entries],coverage:accepted.coverage.map(x=>({...x}))};
 for(const c of approved)assert.equal(c.sourceHealth,'readable','unhealthy source may not publish');
 const records=approved.map(c=>c.record);
 const ids=new Set(records.map(r=>r.agentId));
 return {...accepted,assessedAt:queue.assessedAt,entries:[...accepted.entries,...records],coverage:accepted.coverage.map(x=>ids.has(x.agentId)?{...x,status:'sampled',note:'Representative reviewed source-backed sample; not exhaustive.'}:x)};
}
function run(){
 const read=p=>JSON.parse(readFileSync(new URL('../data/'+p,import.meta.url),'utf8'));
 const input={catalog:read('catalog.json'),sources:read('use-case-sources.json'),accepted:read('use-cases.json'),queue:read('use-case-candidates.json'),audit:read('use-case-curation-audit.json')};
 try{input.archive=read('use-case-curation-reviews.json')}catch(e){if(e.code!=='ENOENT')throw e}
 validateCandidates(input);
 const [mode,path]=process.argv.slice(2);
 if(mode==='validate'){console.log('Validated '+input.queue.candidates.length+' source-linked candidates and '+input.audit.agents.length+' audit rows.');return}
 if(mode==='fingerprints'){for(const c of input.queue.candidates)console.log(c.record.id,fingerprint(c));return}
 if(mode==='propose'&&path){
  const proposed=preparePublication(input);
  // The output is always a NEW proposed file, never the accepted dataset.
  assert.ok(!path.endsWith('use-cases.json'),'refuse writing accepted dataset');
  writeFileSync(path,JSON.stringify(proposed,null,2)+'\n',{flag:'wx'});
  console.log('Candidate-only proposal: '+proposed.entries.length+' records; review and owner publication still required.');return
 }
 throw Error('Usage: node scripts/use-case-curation.mjs validate|fingerprints|propose <new-output-file>');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)run();
