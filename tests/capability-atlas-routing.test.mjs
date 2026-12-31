import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const json=n=>JSON.parse(read('data/'+n+'.json'));
const compile=(module,imports={})=>{
 let source=ts.transpileModule(read('src/'+module+'.ts'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
 for(const [key,value] of Object.entries(imports))source=source.replaceAll("'./"+key+"'",JSON.stringify(value)).replaceAll('"./'+key+'"',JSON.stringify(value));
 return 'data:text/javascript;base64,'+Buffer.from(source).toString('base64');
};
const contract=compile('capability-assessment-contract'),profile=compile('capability-profile'),assessment=compile('capability-assessment',{'capability-assessment-contract':contract,'capability-profile':profile});
const detail=compile('capability-evidence-detail',{'capability-assessment':assessment});
const {scopedPathKey}=await import(assessment);
const {reconcileExplicitAgentFilters,agentRouteForFilter,visibleAgents}=await import(compile('capability-atlas-view',{'capability-assessment-contract':contract,'capability-assessment':assessment,'capability-evidence-detail':detail}));
const {buildRouteContext,parseRoute,routeHash,atlasHash,returnAtlasRoute,evidenceForRoute}=await import(compile('atlas-routing',{'capability-assessment-contract':contract,'capability-assessment':assessment,'capability-evidence-detail':detail}));
const catalog=json('catalog'),legacy=json('capabilities'),taxonomy=json('capability-taxonomy-v2'),records=json('capability-assessments').records,coverage=json('capability-assessment-coverage').cells,releases=json('releases'),workflows=json('workflows');
const context={catalog,legacy,taxonomy,releases,changes:json('changes'),mappings:json('mappings'),market:json('market-coverage')};
const ctx=buildRouteContext(catalog,legacy,taxonomy,releases,workflows,records);
const parse=h=>parseRoute(h,ctx);
const detailRoute=(r,from=r.targetKind==='legacy'?'agents':'domains')=>({kind:'detail',agentId:r.agentId,targetKind:r.targetKind,targetId:r.targetId,pathKey:scopedPathKey(r),mode:r.mode,from});
test('C312 existing overview, all agent/release, canonical historical, workflow/use-case hashes remain valid',()=>{
 assert.deepEqual(parse('#'),{view:'agent'});
 for(const a of catalog.agents){assert.deepEqual(parse('#'+a.id),{view:'agent',id:a.id});assert.deepEqual(parse('#use-cases/'+a.id),{view:'use-cases',id:a.id});}
 for(const r of releases.entries){const route={view:'agent',id:r.agentId,releaseId:r.id};assert.deepEqual(parse(routeHash(route)),route);}
 for(const c of legacy.capabilities)assert.deepEqual(parse('#capability/'+c.id),{view:'capability',id:c.id});
 for(const w of workflows.workflows)assert.deepEqual(parse('#workflow/'+w.id),{view:'workflow',id:w.id});
 assert.deepEqual(parse('#capability'),{view:'capability',id:undefined});
});
test('C312 all agent profiles, 56 leaf routes, facet and reserved compare/control/domain are typed and stable',()=>{
 for(const a of catalog.agents){const route={kind:'agents',agentId:a.id};assert.deepEqual(parse(atlasHash(route)),{view:'capability',atlas:route});}
 for(const l of taxonomy.leaves){assert.deepEqual(parse('#atlas-v2/'+l.id),{view:'capability',atlas:{kind:'domains',leafId:l.id}});const route={kind:'detail',agentId:'hermes',targetKind:'v2-leaf',targetId:l.id,from:'domains'};const parsed=parse(atlasHash(route));assert.equal(parsed.atlas.targetKind,'v2-leaf');assert.equal(parsed.atlas.targetId,l.id);}
 for(const x of taxonomy.facets){assert.deepEqual(parse('#atlas-v2/facet/'+x.id),{view:'capability',atlas:{kind:'domains',facetId:x.id}});}
 for(const kind of ['domains','compare','controls'])assert.deepEqual(parse('#atlas-v2/'+kind),{view:'capability',atlas:{kind}});
});
test('C312 reviewed ordinary paths round trip exact scope and mode; selected comparison origin returns to matrix',()=>{
 for(const r of records.filter(r=>!r.controlProbeId)){
  const route=detailRoute(r,'compare');assert.deepEqual(parse(atlasHash(route)).atlas,route);
  assert.deepEqual(returnAtlasRoute(route),{kind:'compare'});
 }
 const legacyRecord=records.find(r=>r.agentId==='hermes'&&r.targetKind==='legacy');
 const leafRecord=records.find(r=>r.agentId==='hermes'&&r.targetKind==='v2-leaf');
 assert.deepEqual(returnAtlasRoute(detailRoute(legacyRecord)),{kind:'agents',agentId:'hermes'});
 assert.deepEqual(returnAtlasRoute(detailRoute(leafRecord)),{kind:'domains',leafId:leafRecord.targetId});
 const synthetic={...legacyRecord,id:'different-scope',scope:{...legacyRecord.scope,version:'scope-version'}};
 const augmented=buildRouteContext(catalog,legacy,taxonomy,releases,workflows,[...records,synthetic]);
 const a=detailRoute(legacyRecord),b=detailRoute(synthetic);assert.notEqual(atlasHash(a),atlasHash(b));
 assert.deepEqual(parseRoute(atlasHash(b),augmented).atlas,b);
});
test('C312 malformed, unknown, unsafe, cross-agent and reserved-prefix collision route fallbacks',()=>{
 const r=records.find(r=>r.agentId==='hermes'&&r.targetKind==='legacy'), route=detailRoute(r);
 const bad=['#atlas-v2/agent/unknown','#atlas-v2/agent/hermes/noncanonical','#atlas-v2/compare/anything','#atlas-v2/controls/details','#atlas-v2/domains/hermes','#atlas-v2/%FF','#atlas-v2/agent/%2e%2e','#atlas-v2/agent/hermes/%2fetc','#atlas-v2/facet/not-a-facet','#atlas-v2/agent/hermes/'+r.targetId+'/path/forged','#atlas-v2/agent/hermes/'+r.targetId+'/path/'+encodeURIComponent(route.pathKey)+'/mode/absent','#atlas-v2/agent/hermes/'+r.targetId+'/from/domains',atlasHash({...route,agentId:'dots'}),atlasHash({...route,targetKind:'v2-leaf'}),atlasHash({...route,from:'controls'}),'#atlas-v2/agent/hermes/'+r.targetId+'/path/'+encodeURIComponent(route.pathKey)+'%00'];
 for(const hash of bad)assert.deepEqual(parse(hash),{view:'capability'},hash);
 assert.deepEqual(parse('#agent/hermes/release/'+releases.entries.find(r=>r.agentId!=='hermes').id),{view:'agent',id:'hermes',releaseId:undefined});
 assert.deepEqual(parse('#%FF'),{view:'agent'});
});
test('C312 resolved detail uses exact C307 qualified mode/source; crosswalk and history separate; empty/unavailable not unsupported',()=>{
 const r=records.find(r=>r.agentId==='hermes'&&r.targetKind==='legacy'&&r.targetId==='persistent-memory');
 const model=evidenceForRoute(context,records,coverage,detailRoute(r));
 assert.equal(model.state,'resolved');assert.equal(model.paths.length,1);assert.equal(model.paths[0].modes.length,1);assert.equal(model.paths[0].modes[0].records[0].record.id,r.id);
 assert.equal(model.paths[0].modes[0].records[0].references[0].link.href,r.evidenceRefs[0].url);
 assert(model.relatedLegacyHistory.every(h=>h.label.includes('context only')));
 const unresolved=evidenceForRoute(context,records,coverage,{...detailRoute(r),pathKey:'nonexistent'});assert.equal(unresolved.state,'unresolved');
 const empty=evidenceForRoute(context,records,coverage,{kind:'detail',agentId:'hermes',targetKind:'v2-leaf',targetId:'graph-rag',from:'domains'});assert.equal(empty.state,'resolved');assert.equal(empty.paths.length,0);assert.equal(empty.coverage,null);
 const forged={...r,evidenceRefs:[{...r.evidenceRefs[0],url:'https://user@hermesagent.com/docs'}]};
 const unsafe=evidenceForRoute(context,[forged],coverage,detailRoute(forged));assert.equal(unsafe.paths[0].modes[0].resolution,'unresolved');assert(unsafe.paths[0].modes[0].records[0].references.every(ref=>ref.state==='unresolved'));
 const out=evidenceForRoute(context,records,coverage,detailRoute(r),{deployment:'cloud'});assert.equal(out.paths[0].applicability,'outside-scope');assert.equal(out.paths[0].modes[0].documentedCurrent,false);
});

test('C312 explicit route agent wins over incompatible mounted category/search; filter change routes to fallback or generic empty selector',()=>{
 for(const [category,query,expected] of [
  ['managed','',{category:'all',query:''}],
  ['self-hosted','Dots',{category:'self-hosted',query:''}],
  ['managed','Hermes',{category:'all',query:'Hermes'}],
  ['self-hosted','Hermes',{category:'self-hosted',query:'Hermes'}],
  ['managed','Dots',{category:'all',query:''}],
 ]){
  const f=reconcileExplicitAgentFilters(catalog,'hermes',category,query);
  assert.deepEqual(f,expected);
  assert(visibleAgents(catalog,f.category,f.query).some(a=>a.id==='hermes'));
 }
 assert.deepEqual(reconcileExplicitAgentFilters(catalog,undefined,'managed','Dots'),{category:'managed',query:'Dots'});
 const fallback=agentRouteForFilter(catalog,'hermes','managed','');
 assert.equal(fallback.kind,'agents');
 assert.equal(fallback.agentId,visibleAgents(catalog,'managed','')[0].id);
 assert.deepEqual(parse(atlasHash(fallback)).atlas,fallback);
 assert.equal(agentRouteForFilter(catalog,'hermes','self-hosted','Hermes'),null);
 const empty=agentRouteForFilter(catalog,'hermes','all','zz-no-such-agent');
 assert.deepEqual(empty,{kind:'agents',agentId:undefined});assert.equal(atlasHash(empty),'#capability');
 assert.equal(agentRouteForFilter(catalog,undefined,'managed','Dots'),null);
});
