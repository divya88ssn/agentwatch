import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {composeEvidenceExpansion} from '../src/capability-evidence-expansion.mjs';
import {landscape,LandscapeSnapshotStale} from '../scripts/validate-technology-landscape.mjs';
import {fingerprint} from '../scripts/validate-capability-evidence-expansion.mjs';
import {competitive,ui,routeTools,assessmentTools,competitiveAppCheck,validateCompetitiveIntelligence} from '../scripts/validate-competitive-intelligence.mjs';
import {validateCompetitiveLedger} from '../scripts/competitive-status.mjs';

const baseline='15909636d4f954f647f4c9d6f75ed5474c0fdfc7';
const repo=fileURLToPath(new URL('../',import.meta.url));
const pinned=n=>JSON.parse(execFileSync('git',['show',baseline+':data/'+n+'.json'],{cwd:repo,encoding:'utf8',maxBuffer:32*1024*1024}));
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const dataset=pinned('technology-landscape');
const catalog=pinned('catalog'),taxonomy=pinned('capability-taxonomy-v2');
const {assessments,coverage}=composeEvidenceExpansion(pinned('capability-assessments'),pinned('capability-assessment-coverage'),pinned('capability-evidence-expansion'));
const records=assessments.records,cells=coverage.cells;
const context={catalog,taxonomy,legacy:pinned('capabilities'),releases:pinned('releases'),changes:pinned('changes'),mappings:pinned('mappings'),market:pinned('market-coverage')};
const projection=landscape.buildLandscapeProjection(catalog,taxonomy,records,cells,context);
const refs=landscape.projectLandscapeFindings(dataset,projection,context);
const all=competitive.selectCompetitiveAgents(catalog,{categoryId:'all',agentIds:null});
const leaves=competitive.buildCompetitivePrevalence(projection,context,all);
const input={context,projection,composedFingerprint:fingerprint({assessments,coverage}),runtimeFingerprint:landscape.LANDSCAPE_RUNTIME_FINGERPRINT};
const leaf=id=>leaves.find(l=>l.targetId===id);
const agents=ids=>competitive.selectCompetitiveAgents(catalog,{categoryId:'all',agentIds:ids});
const render=(verification={valid:true,reason:null},d=dataset)=>renderToStaticMarkup(React.createElement(ui.CompetitiveIntelligenceView,{catalog,taxonomy,records,coverage:cells,dataset:d,evidenceContext:context,verification}));
const count=(s,re)=>[...s.matchAll(re)].length;

test('all 21 agents/56 leaves, exclusive released/preview-only/no-current buckets and no duplicates',()=>{
 const r=validateCompetitiveIntelligence(dataset,input);
 assert.deepEqual(r.totals,{released:344,previewOnly:69,notEstablished:763});
 assert.equal(r.findings,24);assert.equal(r.domains,12);assert.equal(r.agentLeafCells,1176);
 assert.deepEqual([leaf('skill-authoring').released,leaf('skill-authoring').previewOnly],[6,2]);
 assert.deepEqual([leaf('skill-reuse').released,leaf('skill-reuse').previewOnly],[7,2]);
 for(const l of leaves){
  assert.equal(l.products.length,21);assert.equal(new Set(l.products.map(p=>p.agent.id)).size,21);
  assert.equal(l.released+l.previewOnly+l.notEstablished,21);
 }
 assert.deepEqual(competitive.buildCompetitivePrevalence(projection,context,[...all].reverse().concat(all[0])),leaves);
});

test('category & selected product intersection, explicit empty, unknown and duplicate identities',()=>{
 assert.deepEqual(catalog.categories.map(c=>competitive.selectCompetitiveAgents(catalog,{categoryId:c.id,agentIds:null}).length),catalog.categories.map(c=>catalog.agents.filter(a=>a.categoryId===c.id).length));
 const subset=competitive.selectCompetitiveAgents(catalog,{categoryId:'managed',agentIds:['grok-bot','grok-bot','hermes','unknown']});
 assert.deepEqual(subset.map(a=>a.id),['grok-bot']);
 assert.deepEqual(competitive.selectCompetitiveAgents(catalog,{categoryId:'all',agentIds:[]}),[]);
 assert.deepEqual(competitive.selectCompetitiveAgents(catalog,{categoryId:'bad',agentIds:null}),[]);
 const empty=competitive.buildCompetitivePrevalence(projection,context,[]);
 assert.equal(empty.length,56);assert.ok(empty.every(l=>!l.population&&!l.released&&!l.previewOnly&&!l.notEstablished));
});

test('default outcome exact named mechanisms and subset does not project other examples',()=>{
 const f=refs.findings.find(f=>f.id===competitive.DEFAULT_OUTCOME);
 assert.deepEqual(f.examples.map(e=>e.agentId),['grok-bot','hermes','lindy']);
 const cmp=competitive.compareCompetitiveOutcome(f,all,leaves);
 assert.equal(cmp.comparisonState,'shared');assert.equal(cmp.withoutNamedExample.length,18);
 const narrow=agents(['grok-bot','hermes','dots']);
 const scoped=competitive.buildCompetitivePrevalence(projection,context,narrow);
 const compare=competitive.compareCompetitiveOutcome(f,narrow,scoped);
 assert.deepEqual(compare.examples.map(e=>e.agentId),['grok-bot','hermes']);
 assert.deepEqual(compare.withoutNamedExample.map(a=>a.id),['dots']);
 assert.ok(compare.leafPrevalence.every(l=>l.population===3));
 assert.equal(competitive.compareCompetitiveOutcome(f,agents(['lindy']),leaves).comparisonState,'single');
 assert.equal(competitive.compareCompetitiveOutcome(f,agents(['dots']),leaves).comparisonState,'none');
 assert.equal(competitive.compareCompetitiveOutcome(f,[],[]).comparisonState,'none');
});

test('scope exact source paths; duplicate path memberships not counted as additional agents',()=>{
 const chosen=leaf('skill-reuse').products.find(p=>p.agent.id==='hermes');
 assert.equal(chosen.state,'released');
 assert.ok(chosen.paths.length>0);
 for(const r of chosen.paths){
  assert.equal(r.record.agentId,'hermes');assert.equal(r.record.targetId,'skill-reuse');
  assert.equal(r.path.key,assessmentTools.scopedPathKey(r.record));
  assert.ok(r.sourceLinks.every(s=>s.href.startsWith('https://')&&r.record.evidenceRefs.some(e=>e.url===s.href)));
 }
 const cv=projection.cells.find(c=>c.agentId==='hermes'&&c.targetId==='skill-reuse');
 const mutated={...projection,cells:projection.cells.map(c=>c===cv?{...c,eligibleRecordIds:[...c.eligibleRecordIds,...c.eligibleRecordIds]}:c)};
 const output=competitive.buildCompetitivePrevalence(mutated,context,all);
 assert.deepEqual(output,leaves);
 const mismatched={...projection,cells:projection.cells.map(c=>c===cv?{...c,eligibleRecordIds:['missing',...projection.cells.find(x=>x.agentId==='dots'&&x.eligibleRecordIds.length).eligibleRecordIds]}:c)};
 const withheld=competitive.buildCompetitivePrevalence(mismatched,context,all).find(l=>l.targetId==='skill-reuse').products.find(p=>p.agent.id==='hermes');
 assert.equal(withheld.state,'not-established');assert.deepEqual(withheld.paths,[]);
});

test('planned/unknown/withdrawn/or legacy records cannot establish current product breadth',()=>{
 const originally=leaf('skill-reuse').products.find(p=>p.agent.id==='hermes');
 const qualifying=new Set(originally.paths.map(p=>p.record.id));
 for(const lifecycle of ['planned','unknown','removed-withdrawn']){
  const p=landscape.buildLandscapeProjection(catalog,taxonomy,records.map(r=>qualifying.has(r.id)?{...r,lifecycle}:r),cells,context);
  const value=competitive.buildCompetitivePrevalence(p,context,agents(['hermes'])).find(l=>l.targetId==='skill-reuse');
  assert.equal(value.released,0);assert.equal(value.previewOnly,0);assert.equal(value.notEstablished,1);
 }
});

test('app stale guard withholds narrative while invalid authority errors remain errors',()=>{
 assert.equal(competitiveAppCheck(dataset,()=>{throw new LandscapeSnapshotStale('changed')}).stale,true);
 assert.throws(()=>competitiveAppCheck(dataset,()=>{throw Error('invalid evidence')}),/invalid evidence/);
 const stale=render({valid:false,reason:'changed'});assert.match(stale,/withheld/);assert.equal(count(stale,/data-ci-example=/g),0);
 assert.equal(count(render(null),/data-ci-outcome=/g),0);
 const bad=structuredClone(dataset);bad.findings[0].examples[0].refs[0].recordId='wrong';
 const invalid=render({valid:true,reason:null},bad);assert.match(invalid,/withheld/);assert.equal(count(invalid,/data-ci-example=/g),0);
 assert.throws(()=>validateCompetitiveIntelligence(bad,input),/rejected/);
});

test('actual accepted outcome UI with 24 options and 56 inventory leaves, progressive evidence links and temporal fence',()=>{
 const html=render();
 assert.match(html,/Make a repeatable procedure available for future tasks/);
 assert.match(html,/Grok Bot can save skills and notes from chat/);
 assert.match(html,/Hermes can create reusable skill files/);
 assert.match(html,/Lindy allows recording or uploading a screen walkthrough/);
 assert.equal(count(html,/data-ci-example=/g),3);
 assert.equal(count(html,/data-ci-kind="inventory"/g),56);assert.equal(count(html,/data-ci-domain=/g),12);
 assert.match(html,/21 of 21 selected/);assert.match(html,/href="#evolution"/);assert.match(html,/current prevalence is not proof of a trend/);
 assert.match(html,/href="#landscape\/learning"/);assert.match(html,/Not specified/);assert.match(html,/rel="noopener noreferrer"/);
 assert.doesNotMatch(html,/<details open="" class="ci-evidence"/);
 const routeCtx=routeTools.buildRouteContext(catalog,context.legacy,taxonomy,context.releases,pinned('workflows'),records,pinned('controllability-lens'));
 const expected=refs.findings.find(f=>f.id===competitive.DEFAULT_OUTCOME).examples.flatMap(e=>e.resolvedRefs);
 const links=[...html.matchAll(/href="(#[^"]+)"[^>]*>Open exact Capability Atlas evidence/g)].map(m=>m[1].replaceAll('&amp;','&'));
 for(const r of expected){
  assert(html.includes('data-ci-record="'+r.record.id+'"'));
  assert(links.some(hash=>{const parsed=routeTools.parseRoute(hash,routeCtx);return parsed.view==='capability'&&parsed.atlas?.kind==='detail'&&parsed.atlas.agentId===r.record.agentId&&parsed.atlas.targetId===r.record.targetId&&parsed.atlas.mode===r.record.mode&&parsed.atlas.pathKey===r.path.key;}));
 }
});

test('task ledger canonical criteria and dependency guard, evidence required for passing',()=>{
 const spec=read('docs/engineering/phase3b-competitive-intelligence/tasks.md');
 const data=JSON.parse(read('docs/engineering/phase3b-competitive-intelligence/task-status.json'));
 assert.equal(validateCompetitiveLedger(data,spec).criteriaTotal,21);
 const reset=structuredClone(data);for(const t of reset.tasks){t.status='pending';for(const c of t.criteria){c.status='pending';c.evidence=[];}}
 const bad=structuredClone(reset);bad.tasks[0].criteria[0].status='passed';assert.throws(()=>validateCompetitiveLedger(bad,spec),/criterion/);
 const premature=structuredClone(reset);premature.tasks[1].criteria[0].status='passed';premature.tasks[1].criteria[0].evidence=['test'];
 assert.throws(()=>validateCompetitiveLedger(premature,spec),/prerequisite/);
 const changed=structuredClone(reset);changed.tasks[0].criteria[0].description='wrong';assert.throws(()=>validateCompetitiveLedger(changed,spec),/criterion/);
});
