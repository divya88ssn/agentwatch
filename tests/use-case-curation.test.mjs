import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateCandidates,preparePublication,fingerprint,canonicalUrl} from '../scripts/use-case-curation.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../data/'+p,import.meta.url),'utf8'));
const input=()=>({catalog:read('catalog.json'),sources:read('use-case-sources.json'),accepted:read('use-cases.json'),queue:read('use-case-candidates.json'),audit:read('use-case-curation-audit.json'),archive:read('use-case-curation-reviews.json')});
const fixture=()=>{
 const x=input(), c=x.archive.promoted.shift(); // replay the reviewed Duet candidate as a pending test fixture
 x.accepted.entries=x.accepted.entries.filter(e=>e.id!==c.record.id);
 c.review={status:'pending',reviewer:null,reviewedAt:null,notes:null};
 x.queue.candidates.push(c);
 const a=x.audit.agents.find(a=>a.agentId===c.record.agentId);a.queuedCandidates=1;a.storyOutcome='reported-story-candidate';
 return x;
};
test('bounded curation audit covers all catalog agents; pending discovery is not publication',()=>{
 const x=input();validateCandidates(x);assert.deepEqual(preparePublication(x),x.accepted);
 assert.equal(x.archive.promoted.length,16);assert.equal(x.queue.candidates.length,0);assert.equal(x.audit.agents.filter(a=>a.recurringOutcome==='searched-none-verified').length,0);
 for(const a of x.audit.agents.filter(a=>a.storyOutcome==='reported-story-candidate'))assert.ok(x.queue.candidates.some(c=>c.record.agentId===a.agentId&&c.record.kind!=='documented-tutorial'));
});
test('independent review is bound to exact candidate revision; source failure cannot publish',()=>{
 const x=fixture(),c=x.queue.candidates[0];
 c.review={status:'approved',reviewer:'fixture-independent-reviewer',reviewedAt:x.queue.assessedAt,notes:'Fixture only',fingerprint:fingerprint(c)};
 assert.equal(preparePublication(x).entries.length,x.accepted.entries.length+1);
 c.record.summary+=' revised';assert.throws(()=>preparePublication(x),/exact candidate revision/);
 c.sourceHealth='unavailable';c.review.fingerprint=fingerprint(c);assert.throws(()=>preparePublication(x),/unhealthy source/);
});
test('canonical dedup strips tracking parameters; duplicate ID and same-source workflow rejected',()=>{
 assert.equal(canonicalUrl('https://example.com/a/?utm_campaign=x#foo'),canonicalUrl('https://example.com/a'));
 const x=fixture();x.queue.candidates.push(structuredClone(x.queue.candidates[0]));x.audit.agents.find(a=>a.agentId===x.queue.candidates[0].record.agentId).queuedCandidates++;
 assert.throws(()=>validateCandidates(x),/duplicate ID/);
 x.queue.candidates.at(-1).record.id+='-copy';assert.throws(()=>validateCandidates(x),/duplicate source\/workflow/);
});
test('missing source, wrong product agent, invalid evidence type, dates, or inadequate scope fail',()=>{
 for(const mutate of [
 x=>x.queue.candidates[0].record.sourceId='missing',
 x=>x.queue.candidates[0].record.kind='inferred',
 x=>x.queue.candidates[0].record.publishedAt='2027-01-01',
 x=>x.queue.candidates[0].productIdentity='',
 x=>x.audit.agents[0].scope='',
 x=>x.audit.agents[0].sourceIds=['missing'],
 x=>x.sources.sources.find(s=>s.id===x.queue.candidates[0].record.sourceId).sourceClass='tutorial',
 x=>x.audit.agents.find(a=>a.agentId===x.queue.candidates[0].record.agentId).storyOutcome='reviewed-no-reported-story'
 ]){const x=fixture();mutate(x);assert.throws(()=>validateCandidates(x))}
});

test('archive preserves exact independently reviewed revision and matches proposed accepted records',()=>{
 const x=input();
 x.archive.promoted[0].record.summary+=' tampered';assert.throws(()=>validateCandidates(x),/Expected values|strictly equal|fingerprint/);
 const y=input();y.accepted.entries.find(e=>e.id===y.archive.promoted[0].record.id).summary+=' tampered';assert.throws(()=>validateCandidates(y),/archived record differs/);
});

test('actual second collection checks every agent recurring index, preserves duplicate dispositions and approved proposal delta',()=>{
 const x=input(),run=read('use-case-collection-runs.json').runs.at(-1);
 assert.deepEqual(run.checks.map(c=>c.agentId).sort(),x.catalog.agents.map(a=>a.id).sort());
 for(const c of run.checks){const source=x.sources.sources.find(s=>s.id===c.sourceId);assert.ok(source);assert.equal(source.agentId,c.agentId);assert.equal(source.scope,'recurring-discovery-surface');assert.equal(source.url,c.sourceUrl);assert.ok(c.result&&c.scope)}
 for(const d of run.duplicateObservations){const e=x.accepted.entries.find(e=>e.id===d.existingId);assert.ok(e);assert.equal(e.sourceUrl,d.sourceUrl);assert.equal(e.title,d.title);assert.equal(x.accepted.entries.filter(x=>x.id===d.existingId).length,1)}
 assert.equal(run.proposedAfter-run.acceptedBefore,run.newReviewedCandidateIds.length);
 for(const id of run.newReviewedCandidateIds){assert.ok(x.archive.promoted.some(c=>c.record.id===id&&c.review.status==='approved'));assert.ok(x.accepted.entries.some(e=>e.id===id))}
 assert.equal(run.pendingQueueAfter,x.queue.candidates.length);
});
