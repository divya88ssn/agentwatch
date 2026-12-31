import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const json=name=>JSON.parse(read('data/'+name+'.json'));
const compile=(module,imports={})=>{
 let source=ts.transpileModule(read('src/'+module+'.ts'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
 for(const [key,value] of Object.entries(imports))source=source.replaceAll("'./"+key+"'",JSON.stringify(value)).replaceAll('"./'+key+'"',JSON.stringify(value));
 return 'data:text/javascript;base64,'+Buffer.from(source).toString('base64');
};
const contract=compile('capability-assessment-contract'),profile=compile('capability-profile');
const selector=compile('capability-assessment',{'capability-assessment-contract':contract,'capability-profile':profile});
const {selectCapabilityAssessment:select}=await import(selector);
const {buildCapabilityEvidenceDetail:detail,safeEvidenceHref}=await import(compile('capability-evidence-detail',{'capability-assessment':selector}));
const c={catalog:json('catalog'),legacy:json('capabilities'),taxonomy:json('capability-taxonomy-v2'),releases:json('releases'),changes:json('changes'),mappings:json('mappings'),market:json('market-coverage')};
const target={agentId:'hermes',targetKind:'legacy',targetId:'scheduled-tasks'};
const scope={product:'Hermes Agent',version:null,plan:null,platform:null,geography:null,deployment:'local',prerequisites:[],permissions:[]};
// Synthetic references use a fictional section on a product-scoped catalogue root;
// no vendor facts are represented.
const base={...target,id:'fixture-a',pathKey:'local-output',pathTitle:'Synthetic path',pathSummary:'Fixture only',scope,
 mode:'native',evidenceState:'documented-direct',lifecycle:'released',assertion:'positive',evidenceNote:'Synthetic source rationale',limitations:['Fixture only'],
 evidenceRefs:[{sourceId:'hermes-docs',url:'https://hermesagent.com/docs/synthetic-fixture#local',kind:'official-doc',locator:'Synthetic section'}],
 checkedAt:'2026-12-23',sourcePublishedAt:'2026-12-22',observedEventDate:'2026-12-21',reviewRef:'fixture-review'};
const rec=patch=>({...structuredClone(base),...patch});
const result=(rows,query=target,opts={},coverage=[])=>select(rows,coverage,query,opts);
const build=(rows,query=target,opts={},coverage=[],selection)=>detail(c,result(rows,query,opts,coverage),query,selection);
const assertResolved=d=>assert.equal(d.state,'resolved');
test('exact native mode and original source locator, path summary, scope, evidence dates, review and limitations',()=>{
 const d=build([base]);assertResolved(d);
 const p=d.paths[0],m=p.modes[0],r=m.records[0],ref=r.references[0];
 assert.deepEqual(r.record,base);assert.equal(m.documentedCurrent,true);
 assert.equal(m.status,'documented');assert.equal(m.resolution,'resolved');
 assert.equal(ref.state,'resolved');assert.equal(ref.role,'scoped-documentary');assert.equal(ref.link.sourceId,'hermes-docs');assert.equal(ref.link.href,base.evidenceRefs[0].url);assert.equal(ref.locator,'Synthetic section');
 assert.equal(r.record.reviewRef,'fixture-review');assert.deepEqual(r.record.scope,scope);
 assert.equal(r.record.sourcePublishedAt,'2026-12-22');assert.equal(r.record.observedEventDate,'2026-12-21');assert.equal(r.record.checkedAt,'2026-12-23');
 assert.equal(p.key,result([base]).paths[0].key);
});
test('per-mode record IDs do not borrow qualification from other active paths, planned metadata separate',()=>{
 const planned=rec({id:'fixture-b',mode:'configurable',lifecycle:'planned',observedEventDate:'2027-02-01',evidenceNote:'Synthetic plan'});
 const sameModePlan=rec({id:'fixture-c',mode:'native',lifecycle:'planned',observedEventDate:'2027-03-01'});
 const selected=result([base,planned,sameModePlan]);
 const key=selected.paths[0].key;
 const d=detail(c,selected,target,{pathKey:key,mode:'configurable'});assertResolved(d);
 const p=d.paths[0],m=p.modes[0];assert.equal(p.status,'planned');assert.equal(p.documentedCurrent,false);assert.equal(m.status,'planned');
 assert.deepEqual(m.records.map(r=>r.record.id),['fixture-b']);assert.deepEqual(p.plannedMetadata.map(r=>r.record.id),['fixture-c']);
 const n=detail(c,selected,target,{pathKey:key,mode:'native'});assertResolved(n);assert.equal(n.paths[0].documentedCurrent,true);assert.deepEqual(n.paths[0].modes[0].records.map(r=>r.record.id),['fixture-a']);
 assert.equal(detail(c,selected,target,{pathKey:'local-output'}).state,'unresolved');
 assert.equal(detail(c,selected,target,{pathKey:key,mode:'integration-dependent'}).state,'unresolved');
});
test('same-scope superseded history retains original source, dates and status; stale and conflicting stay qualified',()=>{
 const withdrawal=rec({id:'fixture-withdrawal',assertion:'negative',mode:'unsupported',lifecycle:'removed-withdrawn',supersedes:[base.id],checkedAt:'2026-12-27',sourcePublishedAt:'2026-12-26',observedEventDate:'2026-12-25',reviewRef:'fixture-review-2',evidenceNote:'Synthetic withdrawal rationale'});
 const d=build([base,withdrawal]);assertResolved(d);const p=d.paths[0];assert.equal(p.status,'withdrawn');assert.equal(p.documentedCurrent,false);
 const old=p.historicalEvidence[0];assert.equal(old.qualification,'historical');assert.deepEqual(old.record,base);assert.equal(old.references[0].link.href,base.evidenceRefs[0].url);
 const stale=build([base],target,{asOf:'2026-12-31',maxAgeDays:1});assert.equal(stale.paths[0].modes[0].freshness,'stale');assert.equal(stale.paths[0].documentedCurrent,false);
 const conflict=build([base,rec({id:'fixture-conflict',mode:'configurable'})]);assert.equal(conflict.paths[0].status,'conflicting');assert.equal(conflict.paths[0].documentedCurrent,false);assert.equal(conflict.paths[0].modes.length,2);
});
test('exact target kind/agent/control action and path scope; no cross-target or mis-scoped records',()=>{
 const a=result([base]);
 for(const q of [{...target,targetKind:'v2-leaf'},{...target,agentId:'dots'},{...target,controlProbeId:'fixture',controlAction:'inspect'}])assert.equal(detail(c,a,q).state,'unresolved');
 const control={...target,controlProbeId:'fixture-probe',controlAction:'inspect'};
 const controlRecord=rec(control),d=build([base,controlRecord],control);assertResolved(d);assert.equal(d.paths[0].modes[0].records[0].record.controlAction,'inspect');
 assert.equal(detail(c,result([controlRecord],control),{...control,controlAction:'edit'}).state,'unresolved');
 const wrong=result([base]);wrong.paths[0].active[0]={...base,scope:{...scope,version:'unrelated'}};assert.equal(detail(c,wrong,target).state,'unresolved');
 const alien=result([base]);alien.paths[0].active[0]={...base,agentId:'dots'};assert.equal(detail(c,alien,target).state,'unresolved');
 const dangling=result([base]);dangling.paths[0].modeDetails[0].recordIds=['unknown-id'];const unresolved=detail(c,dangling,target);assertResolved(unresolved);assert.equal(unresolved.paths[0].modes[0].status,'unverified');assert.equal(unresolved.paths[0].documentedCurrent,false);
});
test('cross-agent, wrong official source, unsafe and generic provider descendant links fail closed',()=>{
 const ref=base.evidenceRefs[0];
 for(const patch of [{sourceId:'dots-help'},{sourceId:'absent'},{url:'https://hermesagent.com/docs-fake/fixture'},{url:'https://example.invalid/docs/fixture'},{url:'javascript:alert(1)'},{url:'https://user@hermesagent.com/docs'},{url:'https://hermesagent.com/docs/%2f..'},{url:'http://hermesagent.com/docs'},{url:'https:hermesagent.com/docs/synthetic-fixture'},{url:'https:/hermesagent.com/docs/synthetic-fixture'},{url:'https:///hermesagent.com/docs/synthetic-fixture'},{url:'https://hermesagent.com/docs/synthetic-fixture\u0000'}]){
  const d=build([rec({evidenceRefs:[{...ref,...patch}]})]);assertResolved(d);const m=d.paths[0].modes[0];assert.equal(m.status,'unverified');assert.equal(m.documentedCurrent,false);assert.equal(m.records[0].references[0].state,'unresolved');assert.ok(!('link'in m.records[0].references[0]));
 }
 const siri={...target,agentId:'siri'},d=build([rec({...siri,scope:{...scope,product:'Siri AI'},evidenceRefs:[{sourceId:'siri-newsroom',url:'https://www.apple.com/newsroom/2026/12/unrelated-fixture',kind:'official-doc',locator:'Fixture'}]})],siri);
 assert.equal(d.paths[0].modes[0].status,'unverified');
 for(const u of ['javascript:alert(1)','https://user@x.invalid/','https://x.invalid:999/','http://x.invalid/','https://x.invalid/%2e%2f','https://x.invalid/ a','https:x.invalid/a','https:/x.invalid/a','https:///x.invalid/a','https:////x.invalid/a','https:\\x.invalid/a','https://x.invalid/a\u0000','https://x.invalid/a\u007f'])assert.equal(safeEvidenceHref(u),null);
 assert.equal(safeEvidenceHref('https://example.invalid/a#b'),'https://example.invalid/a#b');
 assert.equal(safeEvidenceHref('HTTPS://example.invalid/a?b=c#d'),'HTTPS://example.invalid/a?b=c#d');
});
test('exact release/change/market-observation links and contextual legacy references cannot promote support',()=>{
 const q={agentId:'dots',targetKind:'legacy',targetId:'notifications'};
 const release=c.releases.entries.find(r=>r.id==='dots:email-plus'),change=c.changes.changes.find(x=>x.id==='dots:email-plus:email');
 const ref={sourceId:release.sourceId,url:release.url,kind:'official-release',releaseId:release.id,changeId:change.id,locator:'Fixture exact release section'};
 const current={sourceId:'dots-help',url:'https://help.openai.com/en/articles/20001530-getting-started-with-your-dot',kind:'official-doc',locator:'Fixture current doc'};
 const r=rec({...q,scope:{...scope,product:'ChatGPT dots'},evidenceRefs:[ref,current]});
 const good=build([r],q);assertResolved(good);
 const rr=good.paths[0].modes[0].records[0].references[0];assert.equal(rr.role,'legacy-context');assert.deepEqual(rr.release,release);assert.deepEqual(rr.change,change);
 for(const patch of [{releaseId:'missing'},{releaseId:'siri:siri-release'},{changeId:'missing'},{changeId:'dots:launch:background'},{sourceId:'dots-help'},{url:current.url}]){
  const bad=build([{...r,evidenceRefs:[{...ref,...patch},current]}],q);assert.equal(bad.paths[0].modes[0].status,'unverified');
 }
 const obs=c.market.agents.find(x=>x.agentId==='dots').observations.find(x=>x.capabilityId==='coding-delegation'&&c.catalog.agents.find(a=>a.id==='dots').sources.some(s=>s.url===x.sourceUrl));
 assert.ok(obs);
 const source=c.catalog.agents.find(a=>a.id==='dots').sources.find(s=>s.url===obs.sourceUrl);
 const doc={sourceId:source.id,url:source.url,kind:'official-doc',observationId:obs.id,locator:'Fixture original obs'};
 const obsQuery={...q,targetId:obs.capabilityId};
 const observed=build([{...r,...obsQuery,checkedAt:'2026-12-31',evidenceRefs:[doc,current]}],obsQuery);
 assert.deepEqual(observed.paths[0].modes[0].records[0].references[0].observation,obs);
 const corrupt=build([{...r,...obsQuery,checkedAt:'2026-12-31',evidenceRefs:[{...doc,observationId:'alien:obs-tools'},current]}],obsQuery);
 assert.equal(corrupt.paths[0].modes[0].status,'unverified');
 const leaf={...q,targetKind:'v2-leaf',targetId:'email-interface'};
 const wrongLeaf=build([{...r,...leaf,evidenceRefs:[ref,current]}],leaf);
 assert.equal(wrongLeaf.paths[0].modes[0].status,'unverified');
});
test('unassessed leaf/canonical and control coverage retain separate context-only legacy links and original inventory',()=>{
 const q={agentId:'dots',targetKind:'legacy',targetId:'notifications'},before=JSON.stringify(c);
 const d=build([],q);assertResolved(d);assert.deepEqual(d.paths,[]);assert.match(d.unverifiedReason,/No reviewed/);
 assert.ok(d.relatedLegacyHistory.length);
 const docs=build([],{...q,targetId:'coding-delegation'});assert.ok(docs.relatedLegacyDocuments.length);assert.ok(docs.relatedLegacyDocuments.every(x=>x.label==='Legacy documentation observation (context only)'));
 for(const history of d.relatedLegacyHistory){assert.equal(history.relationship,'canonical-context');assert.equal(history.release.agentId,q.agentId);assert.equal(history.mapping.capabilityId,q.targetId);assert.equal(history.href,history.change.sourceUrl);assert.deepEqual(history.release,c.releases.entries.find(x=>x.id===history.release.id));}
 const leaf={...q,targetKind:'v2-leaf',targetId:'email-interface'},granular=build([],leaf);assertResolved(granular);assert.equal(granular.paths.length,0);assert.ok(granular.relatedLegacyHistory.length);assert.ok(granular.relatedLegacyHistory.every(x=>x.relationship==='crosswalk-context'));
 const cell={...q,status:'unavailable',checkedAt:'2026-12-28',lastSuccessAt:'2026-12-23',sourceChecks:[],searchScope:'Fixture',limitations:[],nextAction:'Retry',assessmentIds:[],reviewRef:'fixture-review'};
 const covered=build([],q,{},[cell]);assert.deepEqual(covered.coverage,cell);assert.match(covered.unverifiedReason,/unavailable/);
 assert.equal(JSON.stringify(c),before);
});
