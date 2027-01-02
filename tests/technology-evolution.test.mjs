import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {webcrypto} from 'node:crypto';
import {evolution,loadEvolutionContext,validateTechnologyEvolution,baseline} from '../scripts/validate-technology-evolution.mjs';
import {evolutionStatus} from '../scripts/evolution-status.mjs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url));
const data=JSON.parse(read('data/technology-evolution.json'));
const repo=fileURLToPath(new URL('../',import.meta.url));
const current=loadEvolutionContext();
const baselineContext=current.fingerprint===data.authorityFingerprint?current:loadEvolutionContext(path=>execFileSync('git',['show',baseline+':'+path],{cwd:repo,maxBuffer:64*1024*1024}));
const {projection:p,inputs}=baselineContext;
const clone=structuredClone;
const base=evolution.emptyEvolutionFilter;
const select=patch=>evolution.selectEvolution(p,{...base,...patch});

test('accepted baseline 746 releases, 268 changes, 358 mappings and 21 roster agents stay intact',()=>{
 const result=validateTechnologyEvolution(data,baselineContext);
 assert.equal(result.releases,746);assert.equal(result.changes,268);assert.equal(result.mappings,358);
 assert.equal(result.agents,21);assert.equal(result.canonicalCapabilities,18);
 assert.equal(result.milestones,31);assert.equal(result.milestoneAgents,15);
 assert.equal(new Set(p.events.map(e=>e.change.id)).size,268);
 assert.equal(new Set(p.releases.map(r=>r.release.id)).size,746);
 const inventory=select({});assert.equal(inventory.releases.length,746);assert.equal(inventory.events.length,268);assert.equal(inventory.agents.length,21);
});
test('runtime canonical fingerprint equals strict server-side fingerprint, changed inputs stale narrative',async()=>{
 assert.equal(await evolution.evolutionFingerprint(inputs,webcrypto.subtle),baselineContext.fingerprint);
 const changed=clone(inputs);changed.releases.entries[0].summary+=' reviewed later';
 const hash=await evolution.evolutionFingerprint(changed,webcrypto.subtle);
 assert.notEqual(hash,baselineContext.fingerprint);
 assert.throws(()=>evolution.resolveEvolutionMilestones(data,p,hash),/snapshot changed/);
 assert.throws(()=>evolution.resolveEvolutionMilestones(data,p,null),/snapshot changed/);
 assert.equal(validateTechnologyEvolution(data,{projection:p,fingerprint:hash},{appCheck:true}).stale,true);
 assert.throws(()=>validateTechnologyEvolution({...data,authorityFingerprint:'garbage'},{projection:p,fingerprint:hash},{appCheck:true}),/invalid semantic dataset identity/);
 assert.throws(()=>validateTechnologyEvolution(data,{projection:p,fingerprint:hash}),/snapshot changed/);
 assert.equal(validateTechnologyEvolution(data,current,{appCheck:true}).stale,current.fingerprint!==data.authorityFingerprint);
});
test('all roster agents accounted for; no dated records for Alien Agent and Instinct is not unsupported',()=>{
 const rows=evolution.evolutionCoverage(p);assert.equal(rows.length,21);
 assert.deepEqual(rows.filter(r=>r.releases===0).map(r=>r.agent.id).sort(),['alien','instinct']);
 assert.equal(rows.reduce((n,r)=>n+r.releases,0),746);
 assert.equal(rows.reduce((n,r)=>n+r.partial,0),106);
 assert.equal(rows.reduce((n,r)=>n+r.notAnalyzed,0),640);
 assert.equal(rows.reduce((n,r)=>n+r.changes,0),268);
 assert.equal(select({agentId:'alien'}).releases.length,0);
 assert.equal(select({agentId:'alien'}).agents.length,1);
});
test('deterministic chronological order and exact dedup even with multiple historical mappings',()=>{
 const changed=clone(inputs);changed.releases.entries.reverse();changed.changes.changes.reverse();changed.mappings.mappings.reverse();
 const reproject=evolution.buildEvolutionProjection(changed);
 assert.deepEqual(reproject.events.map(e=>e.change.id),p.events.map(e=>e.change.id));
 assert.deepEqual(reproject.releases.map(e=>e.release.id),p.releases.map(e=>e.release.id));
 assert.ok(p.events.every((e,i)=>i===0||p.events[i-1].release.date<=e.release.date));
 assert.equal(p.events.filter(e=>e.change.id==='hermes:github-495104602:approve-suggested-jobs').length,1);
});
test('Hermes journey shows exact June setup, August continuity and December approval in order',()=>{
 const selected=select({agentId:'hermes',categoryId:'self-hosted',capabilityId:'scheduled-tasks'});
 const keys=new Set(selected.events.map(e=>e.change.id));
 const milestones=evolution.resolveEvolutionMilestones(data,p,baselineContext.fingerprint).filter(m=>keys.has(m.changeId));
 assert.deepEqual(milestones.map(m=>m.event.release.date),['2026-06-19','2026-08-31','2026-12-23']);
 assert.match(milestones[0].enabledBehavior,/cron syntax/);assert.match(milestones[1].enabledBehavior,/continuity is enabled/);assert.match(milestones[2].enabledBehavior,/accepts its card/);
});
test('filter dates inclusive, category/agent scope, kind and parent status keep distinct meanings',()=>{
 assert.ok(select({from:'2026-12-23',to:'2026-12-23'}).events.every(e=>e.release.date==='2026-12-23'));
 assert.ok(select({categoryId:'emerging'}).events.every(e=>e.agent.categoryId==='emerging'));
 assert.ok(select({status:'beta'}).releases.every(r=>r.release.status==='beta'));
 assert.ok(select({kind:'fixed'}).events.every(e=>e.change.kind==='fixed'));
 assert.ok(select({kind:'removed'}).events.length>0);
 assert.equal(select({categoryId:'managed',agentId:'hermes'}).error,'Agent is outside selected category');
 assert.ok(select({from:'2026-12-31',to:'2025-01-01'}).error);
});
test('inferred and unmapped history retained but does not qualify as directly mapped capability',()=>{
 const e=p.eventById.get('hermes:github-495104602:plugin-sdk-beta');
 assert.equal(e.release.status,'released');assert.equal(e.direct.length,0);assert.equal(e.inferred.length,2);
 const ids=f=>new Set(select(f).events.map(e=>e.change.id));
 assert.equal(ids({capabilityId:'tool-execution'}).has(e.change.id),false);
 assert.equal(ids({capabilityId:'tool-execution',includeInferred:true}).has(e.change.id),true);
 assert.equal(ids({}).has('hermes:github-500218646:desktop-file-history'),true);
});
test('reject dangling/repeated joins, foreign source URL and malformed histories',()=>{
 for(const edit of [
  d=>d.changes.changes.push(clone(d.changes.changes[0])),
  d=>d.mappings.mappings.push(clone(d.mappings.mappings[0])),
  d=>{d.changes.changes[0].releaseId='unknown'},
  d=>{d.mappings.mappings[0].capabilityId='terminal-execution'},
  d=>{d.changes.changes[0].sourceUrl='https://help.openai.com/another-page'},
  d=>{d.releases.entries[0].url='https://github.com/other/repo/releases/tag/x'},
  d=>{d.releases.entries[0].date='2026-99-99'},
  d=>{d.releases.entries[0].date='2030-01-01'},
 ]){const d=clone(inputs);edit(d);assert.throws(()=>evolution.buildEvolutionProjection(d))}
});
test('semantic metadata rejects mismatched reference, duplicates, negative or inferred-only events, invalid review',()=>{
 const mutate=fn=>{const d=clone(data);fn(d);return ()=>evolution.resolveEvolutionMilestones(d,p,baselineContext.fingerprint)};
 assert.throws(mutate(d=>{d.milestones[0].releaseId='fake'}),/provenance/);
 assert.throws(mutate(d=>{d.milestones[0].agentId='dots'}),/provenance/);
 assert.throws(mutate(d=>{d.milestones.push(clone(d.milestones[0]))}),/duplicate/);
 assert.throws(mutate(d=>{d.milestones[0].capabilityId='terminal-execution'}),/provenance/);
 assert.throws(mutate(d=>{d.reviewStatus='pending';d.reviewRef='';d.reviewedAt=''}),/review required/);
 const historical=p.events.find(e=>e.release.status==='beta'&&e.direct.length>0);
 const fix=p.events.find(e=>e.change.kind==='fixed'&&e.direct.length>0);
 assert.ok(historical);assert.ok(fix);
 for(const e of [historical,fix]){
  assert.throws(mutate(d=>Object.assign(d.milestones[0],{changeId:e.change.id,releaseId:e.release.id,agentId:e.agent.id,capabilityId:e.direct[0].capabilityId})),/nonreleased or nonpositive/);
 }
});
test('separate status ledger reconciles exact task/criteria spec and rejects false passed verification',()=>{
 const status=evolutionStatus();assert.equal(status.totalTasks,8);assert.equal(status.totalCriteria,24);
 const ledger=JSON.parse(read('docs/engineering/phase3b-technology-evolution/task-status.json'));
 ledger.tasks[0].verification='passed';ledger.tasks[0].implementation='not-started';
 assert.throws(()=>evolutionStatus(ledger),/false completion/);
});

test('TE-R1 chronological quarters for every named agent preserve all releases and exact distinct changes',()=>{
 let total=0,changes=0;
 for(const a of p.inputs.catalog.agents){
  const quarters=evolution.buildAgentTimeline(p,a.id);
  assert.deepEqual(quarters.map(q=>q.key),quarters.map(q=>q.key).sort());
  const rows=quarters.flatMap(q=>q.releases);
  assert.deepEqual(rows.map(r=>r.release.id),p.releases.filter(r=>r.agent.id===a.id).map(r=>r.release.id));
  for(const q of quarters){
   assert.ok(q.releases.every(r=>r.release.date.slice(0,4)===String(q.year)&&Math.ceil(+r.release.date.slice(5,7)/3)===q.quarter));
   assert.equal(q.groups.length,6);
   const events=q.releases.flatMap(r=>r.events);
   assert.equal(q.changes,new Set(events.map(e=>e.change.id)).size);
   assert.equal(q.unmapped,events.filter(e=>e.direct.length+e.inferred.length===0).length);
   for(const g of q.groups){
    const own=p.inputs.capabilities.capabilities.filter(c=>c.themeId===g.theme.id);
    const ids=new Set(own.map(c=>c.id));
    assert.equal(g.changes,events.filter(e=>[...e.direct,...e.inferred].some(m=>ids.has(m.capabilityId))).length);
    for(const c of own){
     const direct=events.filter(e=>e.direct.some(m=>m.capabilityId===c.id)).length;
     const inferred=events.filter(e=>e.inferred.some(m=>m.capabilityId===c.id)).length;
     const actual=g.capabilities.find(x=>x.capability.id===c.id);
     assert.deepEqual(actual?[actual.direct,actual.inferred]:[0,0],[direct,inferred]);
    }
   }
   total+=q.releases.length;changes+=q.changes;
  }
 }
 assert.equal(total,746);assert.equal(changes,268);
 assert.deepEqual(evolution.buildAgentTimeline(p,'alien'),[]);
 assert.deepEqual(evolution.buildAgentTimeline(p,'nonexistent'),[]);
});
test('TE-R1 Q1 OpenClaw and inferred mappings retain actual historical scope',()=>{
 const q=evolution.buildAgentTimeline(p,'openclaw').find(q=>q.key==='2026-Q1');
 assert.ok(q);assert.equal(q.releases.length,66);
 assert.ok(q.releases.every(r=>r.release.date>='2026-01-01'&&r.release.date<='2026-03-31'));
 const event=p.eventById.get('hermes:github-495104602:plugin-sdk-beta');
 const groups=evolution.canonicalAssociations(p,event);
 assert.equal(groups.flatMap(x=>x.capabilities).length,2);
 assert.ok(groups.flatMap(x=>x.capabilities).every(c=>c.relevance==='inferred'));
 for(const e of p.events){
  const labels=evolution.canonicalAssociations(p,e).flatMap(g=>g.capabilities.map(c=>[g.theme.id,c.capability.id,c.relevance]));
  const oracle=[...e.direct,...e.inferred].map(m=>[p.capabilityById.get(m.capabilityId).themeId,m.capabilityId,m.relevance]);
  assert.deepEqual(labels.sort(),oracle.sort());
 }
});

test('QF02 lanes are quarter-first: all releases, changes, agents and exact canonical mapping identities reconcile',()=>{
 const lanes=evolution.buildComparativeTimeline(p);
 assert.deepEqual(lanes.map(l=>[l.category.id,l.agents.length]),[['managed',8],['self-hosted',6],['emerging',7]]);
 let releases=0,changes=0,mappings=0;
 for(const lane of lanes){
  const rows=p.releases.filter(r=>r.agent.categoryId===lane.category.id);
  assert.ok(lane.agents.every(a=>a.categoryId===lane.category.id));
  assert.deepEqual(lane.quarters.map(q=>q.key),lane.quarters.map(q=>q.key).sort().reverse());
  assert.equal(lane.quarters.length%4,0);
  assert.equal(lane.quarters.length,(Number(rows.at(-1).release.date.slice(0,4))-Number(rows[0].release.date.slice(0,4))+1)*4);
  for(const q of lane.quarters){
   const expected=rows.filter(r=>r.release.date.slice(0,4)===String(q.year)&&Math.ceil(+r.release.date.slice(5,7)/3)===q.quarter);
   assert.deepEqual(q.releases.map(r=>r.release.id),expected.map(r=>r.release.id).reverse());
   assert.deepEqual(q.releaseAgents.map(a=>a.id).sort(),[...new Set(expected.map(r=>r.agent.id))].sort());
   assert.equal(q.groups.length,6);
   assert.equal(q.changes,expected.flatMap(r=>r.events).length);
   assert.equal(q.withoutAnalysis,expected.filter(r=>!r.analysis||r.analysis.status==='unavailable').length);
   assert.equal(q.partial,expected.filter(r=>r.analysis?.status==='partial').length);
   const events=expected.flatMap(r=>r.events);
   assert.equal(q.unmapped,events.filter(e=>e.direct.length+e.inferred.length===0).length);
   if(!expected.length)assert.ok(q.groups.every(g=>g.changes===null&&!g.agents.length));
   for(const group of q.groups){
    const ids=new Set(p.inputs.capabilities.capabilities.filter(c=>c.themeId===group.theme.id).map(c=>c.id));
    const expectedEvents=events.filter(e=>[...e.direct,...e.inferred].some(m=>ids.has(m.capabilityId)));
    assert.equal(group.changes,expected.length?expectedEvents.length:null);
    const actual=group.agents.flatMap(a=>a.releases.flatMap(r=>r.changes.map(c=>({agent:a.agent.id,release:r.row.release.id,...c}))));
    assert.equal(new Set(actual.map(x=>x.event.change.id)).size,actual.length);
    assert.deepEqual(actual.map(x=>x.event.change.id).sort(),expectedEvents.map(e=>e.change.id).sort());
    const actualRefs=actual.flatMap(x=>x.capabilities.map(c=>[x.agent,x.release,x.event.change.id,c.capability.id,c.relevance].join('|'))).sort();
    const expectedRefs=expectedEvents.flatMap(e=>[...e.direct,...e.inferred].filter(m=>ids.has(m.capabilityId)).map(m=>[e.agent.id,e.release.id,e.change.id,m.capabilityId,m.relevance].join('|'))).sort();
    assert.deepEqual(actualRefs,expectedRefs);mappings+=actualRefs.length;
   }
   releases+=q.releases.length;changes+=q.changes;
  }
 }
 assert.equal(releases,746);assert.equal(changes,268);assert.equal(mappings,358);
 const managedQ4=lanes[0].quarters[0];
 assert.equal(managedQ4.key,'2026-Q4');
 assert.ok(managedQ4.groups.some(g=>g.agents.length>1));
 assert.ok(managedQ4.groups.flatMap(g=>g.agents).every(a=>a.agent.categoryId==='managed'));
});
