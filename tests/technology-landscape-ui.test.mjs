import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import ts from 'typescript';
import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';
import {composeEvidenceExpansion} from '../src/capability-evidence-expansion.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
// The independently reviewed pilot belongs to a specific accepted snapshot.
// Future official refreshes may safely withhold stale narrative without
// invalidating this historical fixture or making the general CI fail.
const baseline='870e5ecefdda5b451d3e8ac2b75a31aecdfaa070';
const repo=fileURLToPath(new URL('../',import.meta.url));
const json=n=>JSON.parse(execFileSync('git',['show',baseline+':data/'+n+'.json'],{cwd:repo,encoding:'utf8',maxBuffer:24*1024*1024}));
const compile=(module,imports={},ext='ts')=>{
 let source=ts.transpileModule(read('src/'+module+'.'+ext).replace(/^import '.+\.css';\n/gm,''),{fileName:module+'.'+ext,compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022,...(ext==='tsx'?{jsx:ts.JsxEmit.React}:{})}}).outputText;
 for(const [k,v] of Object.entries(imports))source=source.replaceAll("'./"+k+"'",JSON.stringify(v)).replaceAll('"./'+k+'"',JSON.stringify(v));
 source=source.replaceAll("'react'",JSON.stringify(import.meta.resolve('react'))).replaceAll('"react"',JSON.stringify(import.meta.resolve('react')));
 return 'data:text/javascript;base64,'+Buffer.from(source).toString('base64');
};
const contract=compile('capability-assessment-contract'),profile=compile('capability-profile'),assessment=compile('capability-assessment',{'capability-assessment-contract':contract,'capability-profile':profile}),detail=compile('capability-evidence-detail',{'capability-assessment':assessment});
const view=compile('capability-atlas-view',{'capability-assessment-contract':contract,'capability-assessment':assessment,'capability-evidence-detail':detail});
const routing=compile('atlas-routing',{'capability-assessment-contract':contract,'capability-assessment':assessment,'capability-evidence-detail':detail});
const landscape=compile('technology-landscape',{'capability-assessment':assessment,'capability-evidence-detail':detail});
const {TechnologyLandscapeView,LandscapeSidebar}=await import(compile('TechnologyLandscape',{'atlas-routing':routing,'technology-landscape':landscape,'capability-atlas-view':view},'tsx'));
const {parseRoute,routeHash,buildRouteContext}=await import(routing);
const {scopedPathKey}=await import(assessment);
const {verifyLandscapeRuntimeSnapshot}=await import(landscape);
const catalog=json('catalog'),legacy=json('capabilities'),taxonomy=json('capability-taxonomy-v2'),releases=json('releases'),workflows=json('workflows');
const composed=composeEvidenceExpansion(json('capability-assessments'),json('capability-assessment-coverage'),json('capability-evidence-expansion'));
const records=composed.assessments.records,coverage=composed.coverage.cells;
const evidenceContext={catalog,legacy,taxonomy,releases,changes:json('changes'),mappings:json('mappings'),market:json('market-coverage')};
const pilot=JSON.parse(read('docs/engineering/phase3b-technology-landscape/candidates/pilot.json'));
const ctx=buildRouteContext(catalog,legacy,taxonomy,releases,workflows,records,json('controllability-lens'));
const verified=await verifyLandscapeRuntimeSnapshot(catalog,taxonomy,records,coverage);
const render=(dataset=pilot,domain,snapshotVerification=verified)=>renderToStaticMarkup(React.createElement(TechnologyLandscapeView,{catalog, taxonomy, records, coverage, dataset, selectedDomain:domain,evidenceContext,selectDomain:()=>{},snapshotVerification}));
const count=(s,expr)=>[...s.matchAll(expr)].length;
test('TL10 Landscape overview and twelve domain routes round-trip strictly without disturbing old view identities',()=>{
 assert.deepEqual(parseRoute('#landscape',ctx),{view:'landscape'});
 for(const domain of taxonomy.domains)assert.deepEqual(parseRoute(routeHash({view:'landscape',id:domain.id}),ctx),{view:'landscape',id:domain.id});
 for(const bad of ['#landscape/unknown','#landscape/automation/extra','#landscape/%2fautomation'])assert.deepEqual(parseRoute(bad,ctx),{view:'landscape'});
 assert.deepEqual(parseRoute('#capability',ctx),{view:'capability',id:undefined});
 assert.deepEqual(parseRoute('#atlas-v2/compare',ctx),{view:'capability',atlas:{kind:'compare'}});
 assert.deepEqual(parseRoute('#use-cases/dots',ctx),{view:'use-cases',id:'dots'});
});
test('TL10 actual reviewed pilot renders a digestible takeaway and scoped named outcomes rather than a score, with all 12 domains and 3 categories',()=>{
 assert.equal(pilot.findings[0].reviewStatus,'reviewed');
 assert.equal(verified.valid,true,verified.reason);
 const html=render();
 assert.match(html,/Landscape takeaways/);
 assert.match(html,/Have work start when it is useful, without asking again/);
 assert.match(html,/Why it matters/);
 assert.match(html,/How the approaches differ/);
 for(const cat of catalog.categories){assert(html.includes('data-landscape-category="'+cat.id+'"'));assert(html.includes('data-category-id="'+cat.id+'"'));}
 assert.match(html,/ChatGPT dots/);assert.match(html,/Hermes/);assert.match(html,/Town/);
 assert.match(html,/Town recurrence is not established/);
 assert.equal(count(html,/data-landscape-domain="/g),12);
 assert.equal(count(html,/data-agent-domain="/g),252);
 assert.match(html,/Insufficient reviewed synthesis for a comparison/);
 assert(!html.includes('landscape-evidence" open=""'),'evidence must be collapsed by default');
 assert(!html.includes('landscape-domain-coverage" open=""'),'coverage must be collapsed by default');
 assert(!html.includes('landscape-inventory" open=""'),'inventory must be collapsed by default');
});
test('TL11 all exact pilot refs resolve to the corresponding encoded scoped detail route and safe documentary source disclosure',()=>{
 const html=render();
 assert.equal(count(html,/data-record-id="/g),4);
 for(const example of pilot.findings[0].examples)for(const ref of example.refs){
  assert(html.includes('data-record-id="'+ref.recordId+'"'));
  const record=records.find(r=>r.id===ref.recordId);
  const scopedKeys=[...html.matchAll(/data-scoped-path="([^"]+)"/g)].map(m=>m[1].replaceAll('&quot;','"').replaceAll('&amp;','&'));
  const links=[...html.matchAll(/href="(#[^"]+)"[^>]*>Open exact Capability Atlas evidence/g)].map(m=>m[1].replaceAll('&amp;','&'));
  assert(links.some(hash=>{const parsed=parseRoute(hash,ctx);return parsed.view==='capability'&&parsed.atlas?.kind==='detail'&&parsed.atlas.agentId===record.agentId&&parsed.atlas.targetId===record.targetId&&parsed.atlas.mode===record.mode&&parsed.atlas.pathKey===scopedPathKey(record)&&scopedKeys.includes(parsed.atlas.pathKey)}),'no exact path link for '+ref.recordId);
 }
 assert.match(html,/Prerequisites:/);assert.match(html,/Permissions:/);assert.match(html,/Evidence checked/);assert.match(html,/Source review:/);
 assert.match(html,/Reference baseline:/);assert.match(html,/Composed evidence fingerprint:/);
 assert.match(html,/rel="noopener noreferrer"/);
});
test('TL11 selected domain opens its group without duplicating a featured card; Landscape sidebar is independent',()=>{
 const html=render(pilot,'automation');
 assert.match(html,/<details open="" class="landscape-domain" data-landscape-domain="automation"/);
 assert.equal(count(html,/data-finding-id="automation-start-when-useful"/g),1);
 const sidebar=renderToStaticMarkup(React.createElement(LandscapeSidebar,{taxonomy,selectedDomain:'automation',selectDomain:()=>{}}));
 assert.match(sidebar,/aria-current="page"[^>]*>Automation/);
 assert.equal(count(sidebar,/<button /g),13);
});
test('TL11 stale snapshot or broken reference withholds narrative, retains gap/coverage access and never creates a positive claim',()=>{
 const pending=render(pilot,undefined,null);assert.match(pending,/Checking the accepted evidence snapshot/);assert.equal(count(pending,/data-finding-id="/g),0);
 const withheld=render(pilot,undefined,{valid:false,reason:'Evidence snapshot changed'});assert.match(withheld,/Evidence snapshot changed/);assert.equal(count(withheld,/data-finding-id="/g),0);
 const stale=structuredClone(pilot);stale.composedFingerprint='0'.repeat(64);
 const staleHtml=render(stale);
 assert.equal(count(staleHtml,/data-finding-id="/g),0);assert.match(staleHtml,/role="status"/);
 const broken=structuredClone(pilot);broken.findings[0].examples[0].refs[0].recordId='forged-record';
 const brokenHtml=render(broken);
 assert(!brokenHtml.includes('data-record-id="forged-record"'));
 assert.equal(count(brokenHtml,/data-finding-id="/g),0);
 assert.match(brokenHtml,/withheld/);assert.equal(count(brokenHtml,/data-landscape-domain="/g),12);
});
