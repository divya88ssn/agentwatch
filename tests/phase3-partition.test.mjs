import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {categories,loadPartition,validatePartitionPlan,createLaneTemplate,validateLaneBatch,validateAllBatches} from '../scripts/validate-phase3-partition.mjs';
const ctx=loadPartition(), make=()=>categories.map(category=>createLaneTemplate(category,ctx));
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const copy=x=>structuredClone(x);
const key=r=>JSON.stringify([r.agentId,r.targetKind,r.targetId,r.controlProbeId??null,r.controlAction??null]);

test('C314 exact frozen categories and independent denominator counts; accepted pilot packet reuse only',()=>{
 assert.deepEqual(ctx.plan.lanes.map(l=>l.agentIds.length),[8,6,7]);
 assert.deepEqual(ctx.plan.lanes.map(l=>l.newAgentIds.length),[7,4,7]);
 assert.deepEqual(ctx.plan.lanes.map(l=>l.pilotAgentIds),[['dots'],['openclaw','hermes'],[]]);
 assert.deepEqual(ctx.plan.lanes.map(l=>l.denominators),[{canonical:144,granular:192,controls:56},{canonical:108,granular:144,controls:42},{canonical:126,granular:168,controls:49}]);
 const a=read('data/capability-assessments.json'),c=read('data/capability-assessment-coverage.json');
 // Existing accepted pilot records are immutable, while future legitimate refresh may add observations.
 const accepted=new Map(a.records.map(r=>[r.id,r]));
 for(const p of ctx.packets.values())for(const r of p.records)assert.deepEqual(accepted.get(r.id),r);
 // Original pilot packet is the exact pinned scope, not a second batch to append.
 for(const p of ctx.packets.values()){
  assert.equal(p.cells.length,49);assert(p.cells.every(c=>p.agentId===c.agentId));
  for(const x of p.cells)assert(c.cells.some(y=>key(x)===key(y)));
 }
 const batches=make();assert.deepEqual(batches.map(b=>b.cells.length),[343,196,343]);
 const result=validateAllBatches(batches,ctx);
 assert.deepEqual(result.summary.counts,{canonical:378,granular:504,controls:147});
 assert.deepEqual(result.summary.freshAssertions,{positive:87,negative:0});
 assert.deepEqual(result.summary.reviewedDispositions,{canonical:54,granular:72,controls:21});
 assert.equal(result.summary.states.canonical['not-attempted'],324);
 assert.deepEqual(validateAllBatches([...batches].reverse(),ctx),result);
});
test('C314 altered roster, lane path, target denominator or pilot hashes cannot masquerade as frozen plan',()=>{
 for(const edit of [
  p=>p.lanes[0].agentIds.pop(),p=>p.lanes[1].newAgentIds.push('dots'),p=>p.lanes[0].denominators.canonical++,
  p=>p.targetCounts.controls++,p=>p.pilotPackets[0].sha256='0'.repeat(64),p=>p.lanes[0].batchPath=p.lanes[1].batchPath
 ]){const p=copy(ctx.plan);edit(p);assert.throws(()=>validatePartitionPlan(p),/Partition plan drift/)}
});
test('C314 lane rejects omissions, duplicate cells, copied pilot data, wrong action, category overlap and unassigned assertions',()=>{
 for(const [edit,error] of [
  [b=>b.cells.pop(),/Missing assigned/],
  [b=>b.cells.push(b.cells[0]),/Duplicate lane/],
  [b=>b.cells[0].agentId='dots',/pilot-copy/],
  [b=>b.cells[0].agentId='hermes',/Out-of-lane/],
  [b=>{const c=b.cells.find(x=>x.controlProbeId);c.controlAction='invalid'},/unexpected target/],
  [b=>b.records.push(copy(ctx.packets.get('dots').records[0])),/pilot-copy/],
  [b=>b.records.push({...copy(ctx.packets.get('dots').records[0]),agentId:b.cells[0].agentId,targetKind:'v2-leaf',targetId:'not-frozen'}),/unexpected assessment target/],
  [b=>b.pilotRefs=[],/pilot references/],
  [b=>b.pilotRefs.push(b.pilotRefs[0]),/pilot references/],
  [b=>b.pilotRefs[0].sha256='0'.repeat(64),/pilot references/],
  [b=>b.manifestId='wrong',/batch header/]
 ]){const b=createLaneTemplate('managed',ctx);edit(b);assert.throws(()=>validateLaneBatch(b,'managed',ctx),error)}
});
test('C314 exact lane attribution and evidence must survive C309 category validation',()=>{
 const b=createLaneTemplate('managed',ctx),cell=b.cells[0];
 // Fictional attempt at another agent's approved source, not actual vendor data.
 Object.assign(cell,{status:'partial',checkedAt:'2026-12-31',searchScope:'synthetic test',reviewRef:'synthetic fixture',
  sourceChecks:[{sourceId:'hermes-docs',url:'https://hermesagent.com/docs',status:'checked',checkedAt:'2026-12-31',note:'fixture only'}]});
 assert.throws(()=>validateLaneBatch(b,'managed',ctx),/cross-agent|unapproved source/);
});
test('C314 cross-lane full gate requires each category exactly once and rejects shared assertions/targets',()=>{
 const b=make();
 assert.throws(()=>validateAllBatches(b.slice(0,2),ctx),/each sibling category/);
 assert.throws(()=>validateAllBatches([b[0],b[0],b[2]],ctx),/each sibling category/);
 const overlap=make();overlap[2].cells[0]=copy(overlap[0].cells[0]);assert.throws(()=>validateAllBatches(overlap,ctx),/Out-of-lane/);
 const bad=make();bad[1].pilotRefs.push(copy(bad[0].pilotRefs[0]));assert.throws(()=>validateAllBatches(bad,ctx),/pilot references/);
});

test('C314 cross-lane duplicate record IDs rejected even when individually valid',()=>{
 const batches=make(),model=ctx.packets.get('hermes').records.find(x=>x.targetKind==='legacy');
 function add(batch,sourceId,url,product){
  const cell=batch.cells.find(c=>c.targetKind==='legacy'&&c.targetId==='scheduled-tasks');
  const ref={sourceId,url,kind:'official-doc',locator:'Synthetic fixture only'};
  const record={...copy(model),id:'synthetic-c314-shared-id',agentId:cell.agentId,targetKind:cell.targetKind,targetId:cell.targetId,pathKey:'synthetic-fixture',
    scope:{...model.scope,product},mode:'native',evidenceState:'documented-direct',lifecycle:'released',assertion:'positive',
    evidenceNote:'Synthetic placeholder, no actual support claim',evidenceRefs:[ref],checkedAt:'2026-12-31',sourcePublishedAt:null,observedEventDate:null,reviewRef:'synthetic fixture'};
  batch.records.push(record);
  Object.assign(cell,{status:'partial',checkedAt:'2026-12-31',searchScope:'synthetic test',reviewRef:'synthetic fixture',assessmentIds:[record.id],
    sourceChecks:[{sourceId,url,status:'checked',checkedAt:'2026-12-31',note:'fixture only'}]});
 }
 add(batches[0],'duet-help','https://support.claude.com/en/articles/17631495-get-started-with-claude-duet','duet');
 // Emerging first lane agent Instinct has no qualifying material docs in its frozen scope.
 // Use a later assigned Poke target to construct the second structurally valid synthetic row.
 const later=batches[2].cells.find(c=>c.agentId==='poke'&&c.targetKind==='legacy'&&c.targetId==='scheduled-tasks');
 batches[2].cells.splice(batches[2].cells.indexOf(later),1);batches[2].cells.unshift(later);
 add(batches[2],'poke-notes','https://poke.com/docs/release-notes','poke');
 assert.doesNotThrow(()=>validateLaneBatch(batches[0],'managed',ctx));
 assert.doesNotThrow(()=>validateLaneBatch(batches[2],'emerging',ctx));
 assert.throws(()=>validateAllBatches(batches,ctx),/Overlapping sibling assessment IDs/);
});
