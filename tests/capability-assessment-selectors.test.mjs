import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
// Compile pure modules with isolated rewrites to data-URL imports; does not change tsconfig,
// application code, tests for C305 or Node minimum version.
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const json=name=>JSON.parse(read('data/'+name+'.json'));
const compile=(module,imports={})=>{
 let source=ts.transpileModule(read('src/'+module+'.ts'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
 for(const [key,value] of Object.entries(imports))source=source.replaceAll("'./"+key+"'",JSON.stringify(value)).replaceAll('"./'+key+'"',JSON.stringify(value));
 return 'data:text/javascript;base64,'+Buffer.from(source).toString('base64');
};
const contractUrl=compile('capability-assessment-contract'),profileUrl=compile('capability-profile');
const {selectCapabilityAssessment:select,projectCanonicalProfiles:project,groupAssessmentModes:group,scopedPathKey}=await import(compile('capability-assessment',{'capability-assessment-contract':contractUrl,'capability-profile':profileUrl}));
const {IMPLEMENTATION_MODES,EVIDENCE_STATES,LIFECYCLES}=await import(contractUrl);
const {buildIntelligence,assessWorkflow,assessCapability}=await import(compile('intelligence'));
const catalog=json('catalog'), taxonomy=json('capabilities');
const target={agentId:'synthetic-agent',targetKind:'legacy',targetId:'scheduled-tasks'};
const scope={product:'Synthetic agent',version:'1',plan:'free',platform:null,geography:null,deployment:'local',prerequisites:[],permissions:[]};
const evidence={sourceId:'synthetic-source',url:'https://example.invalid/scheduling',kind:'official-doc',locator:'Synthetic only'};
const record=(patch={})=>({...target,id:'synthetic-native',pathKey:'local',pathTitle:'Synthetic scheduling',pathSummary:'Fictional claim',scope:{...scope},mode:'native',evidenceState:'documented-direct',lifecycle:'released',assertion:'positive',evidenceNote:'Synthetic scheduling',limitations:[],evidenceRefs:[{...evidence}],checkedAt:'2026-12-20',sourcePublishedAt:null,observedEventDate:null,reviewRef:'synthetic-review',...patch});
const coverage=(patch={})=>({...target,status:'documented',checkedAt:'2026-12-20',lastSuccessAt:'2026-12-20',sourceChecks:[],searchScope:'Synthetic fixture',limitations:[],nextAction:null,assessmentIds:['synthetic-native'],reviewRef:'synthetic-review',...patch});
const modes=r=>Object.fromEntries(group(r).map(g=>[g.mode,g.paths.length]));
const only=(records,options={},cells=[])=>select(records,cells,target,options).paths[0];
const unknown=record({id:'synthetic-unknown',mode:'unverified',assertion:'unknown',evidenceState:'unknown',lifecycle:'unknown',evidenceRefs:[]});
test('C306 scoped scheduling native local and integration delivery never collapse; missing Slack setup is not unsupported or memory',()=>{
 const local=record(), slack=record({id:'synthetic-slack',pathKey:'slack-output',mode:'integration-dependent',scope:{...scope,prerequisites:['Configured Slack target'],permissions:['Authorized channel']}});
 const r=select([slack,local],[],target);
 assert.equal(r.paths.length,2);assert.deepEqual(modes(r),{native:1,configurable:0,'integration-dependent':1,'custom-build-required':0,unsupported:0,unverified:0});
 assert(r.paths.every(p=>p.documentedCurrent));
 const filtered=select([local,slack],[],target,{scope:{deployment:'local',availablePrerequisites:[],grantedPermissions:[]}});
 const missing=filtered.paths.find(p=>p.pathKey==='slack-output');
 assert.equal(missing.applicability,'prerequisites-unmet');assert.equal(missing.documentedCurrent,false);assert.equal(missing.status,'documented');
 assert.equal(modes(filtered).native,1);assert.equal(modes(filtered).unsupported,0);assert.equal(modes(filtered).unverified,1);
 const applicable=select([slack,local],[],target,{scope:{deployment:'local',availablePrerequisites:['Configured Slack target'],grantedPermissions:['Authorized channel']}});
 assert.equal(modes(applicable)['integration-dependent'],1);
 assert.equal(select([local,slack],[],{...target,targetId:'persistent-memory'}).paths.length,0);
 assert.equal(select([local,slack],[],{...target,targetKind:'v2-leaf',targetId:'recurring-execution'}).paths.length,0);
});
test('C306 modes, evidence and lifecycle axes remain independent; only stable direct positive is current',()=>{
 for(const mode of IMPLEMENTATION_MODES){
  for(const evidenceState of EVIDENCE_STATES){
   for(const lifecycle of LIFECYCLES){
    const negative=mode==='unsupported',unverified=mode==='unverified';
    const r=record({mode,evidenceState,lifecycle,assertion:negative?'negative':unverified?'unknown':'positive'});
    const p=only([r]);
    const excluded=unverified||evidenceState==='unknown'||evidenceState==='reproducibly-tested'||negative&&evidenceState==='analyst-inferred';
    assert.equal(p.documentedCurrent,!excluded&&!negative&&evidenceState==='documented-direct'&&lifecycle==='released');
    assert.deepEqual(p.evidenceStates,[evidenceState]);assert.deepEqual(p.lifecycles,[lifecycle]);
    if(excluded)assert.equal(p.status,'unverified');
    else if(lifecycle==='beta-preview')assert.equal(p.status,'preview');
    else if(lifecycle==='planned')assert.equal(p.status,'planned');
    else if(lifecycle==='removed-withdrawn')assert.equal(p.status,'withdrawn');
    else if(negative&&evidenceState==='documented-direct'&&lifecycle==='released')assert.equal(p.status,'unsupported');
    else if(p.documentedCurrent)assert.equal(p.status,'documented');
    else assert.equal(p.status,'conditional');
   }
  }
 }
});
test('C306 exact scope supersession and withdrawal, different scope preserves current documentary evidence',()=>{
 const original=record({scope:{...scope,permissions:['write','read']}}),other=record({id:'synthetic-other',scope:{...scope,version:'2'}});
 const removal=record({id:'synthetic-withdrawal',scope:{...scope,permissions:['read','write']},assertion:'negative',mode:'unsupported',lifecycle:'removed-withdrawn',evidenceNote:'Synthetic withdrawal',reviewRef:'synthetic-review-2',supersedes:[original.id],checkedAt:'2026-12-25',observedEventDate:'2026-12-24'});
 const r=select([removal,other,original],[],target);
 assert.equal(scopedPathKey(original),scopedPathKey(removal));assert.equal(r.paths.length,2);
 const removed=r.paths.find(p=>p.status==='withdrawn');
 assert.equal(removed.documentedCurrent,false);assert.deepEqual(removed.history,[original]);assert.deepEqual(removed.active,[removal]);
 assert.equal(r.paths.find(p=>p.scope.version==='2').documentedCurrent,true);
 assert.equal(modes(r).unsupported,1);assert.equal(modes(r).native,1);
 // Different-scope forged supersession cannot suppress local evidence.
 const forged={...removal,scope:{...scope,version:'3'}};
 assert(select([original,forged],[],target).paths.some(p=>p.active.some(a=>a.id===original.id)));
 const before=select([removal,original,other],[],target,{asOf:'2026-12-23'});
 assert(before.paths.every(p=>p.status==='documented'));assert(before.paths.every(p=>p.history.length===0));
 const planned={...removal,assertion:'positive',mode:'configurable',lifecycle:'planned',observedEventDate:'2027-01-01'};
 const future=only([planned,original]);
 assert(future.active.some(a=>a.id===original.id));assert.equal(future.status,'conflicting');
});
test('C306 contradictions are scoped and both exact record references preserved, no global negative',()=>{
 const a=record(),negative=record({id:'synthetic-no',mode:'unsupported',assertion:'negative',evidenceRefs:[{...evidence,locator:'Synthetic negative excerpt'}]});
 const conflict=only([a,negative]);assert.equal(conflict.status,'conflicting');assert.equal(conflict.documentedCurrent,false);
 assert.equal(conflict.active.length,2);assert.equal(conflict.history.length,0);assert.equal(modes(select([a,negative],[],target)).unsupported,0);
 const different=select([a,{...negative,scope:{...scope,plan:'team'}}],[],target,{scope:{plan:'free'}});
 assert.equal(different.paths.find(p=>p.scope.plan==='team').applicability,'outside-scope');
 assert.equal(modes(different).native,1);assert.equal(modes(different).unsupported,0);
 assert.equal(only([negative]).status,'unsupported');
 assert.equal(only([unknown]).status,'unverified');
 assert.equal(only([a,unknown]).status,'documented');
});
test('C306 unsuccessful or stale checks preserve prior evidence and success, never become unsupported or fresh support',()=>{
 const a=record();
 const failed=coverage({status:'unavailable',checkedAt:'2026-12-26',sourceChecks:[{sourceId:evidence.sourceId,url:evidence.url+'/',status:'unavailable',checkedAt:'2026-12-26',note:'Synthetic temporary failure'}]});
 const r=select([a],[failed],target,{asOf:'2026-12-27'});
 assert.equal(r.paths[0].freshness,'source-failed');assert.equal(r.paths[0].documentedCurrent,false);
 assert.deepEqual(r.paths[0].active,[a]);assert.equal(r.paths[0].lastEvidenceCheck,a.checkedAt);assert.equal(r.coverage.lastSuccessAt,'2026-12-20');
 assert.equal(modes(r).native,0);assert.equal(modes(r).unsupported,0);assert.equal(modes(r).unverified,1);
 const stale=only([a],{asOf:'2027-01-04',maxAgeDays:7});
 assert.equal(stale.freshness,'stale');assert.equal(stale.documentedCurrent,false);assert.deepEqual(stale.active,[a]);
 assert.throws(()=>only([a],{maxAgeDays:1}),/explicit asOf/);
 const unrelated={...failed,sourceChecks:[{...failed.sourceChecks[0],url:'https://example.invalid/other'}]};
 assert.equal(only([a],{},[unrelated]).freshness,'recorded');
 const historical=only([a],{asOf:'2026-12-22'},[failed]);assert.equal(historical.freshness,'recorded');
 const recovered={...failed,status:'documented',checkedAt:'2026-12-27',lastSuccessAt:'2026-12-27',sourceChecks:[...failed.sourceChecks,{...failed.sourceChecks[0],status:'checked',checkedAt:'2026-12-27'}]};
 assert.equal(only([a],{},[recovered]).freshness,'recorded');
});
test('C306 typed target/probe paths and exact explicit evidence only, no patch or context propagation',()=>{
 const a=record(),patch=record({id:'synthetic-fix',evidenceRefs:[{...evidence,kind:'official-release',releaseId:'fictional-release',changeId:'fictional-fix'}]});
 assert.equal(only([patch]).status,'unverified');
 assert.equal(only([record({evidenceRefs:[{...evidence,observationId:'fictional-observation'}]})]).status,'unverified');
 assert.equal(only([record({evidenceRefs:[]})]).status,'unverified');
 const control=record({id:'synthetic-control',controlProbeId:'fixture-probe',controlAction:'inspect'});
 const facet=record({id:'synthetic-facet',targetKind:'facet',targetId:target.targetId});
 assert.deepEqual(select([control,facet,a],[],target).paths[0].active,[a]);
 assert.deepEqual(select([control,facet,a],[],{...target,controlProbeId:'fixture-probe',controlAction:'inspect'}).paths[0].active,[control]);
 assert.equal(select([control,a],[],{...target,controlProbeId:'fixture-probe',controlAction:'edit'}).paths.length,0);
 assert.deepEqual(select([control,facet,a],[],{...target,targetKind:'facet'}).paths[0].active,[facet]);
 assert.equal(select([a],[],{...target,agentId:'elsewhere'}).paths.length,0);
});
test('C306 deterministic ordering independent of input sequence; immutable inputs, scoped unknown placeholders and distinct members',()=>{
 const rosterAgent=catalog.agents[0].id;
 const a=record({agentId:rosterAgent}),b={...a,id:'synthetic-b',pathKey:'another-local'},c={...a,id:'synthetic-c',pathKey:'integration',mode:'integration-dependent'},d={...a,id:'synthetic-d',targetKind:'v2-leaf'},e={...a,id:'synthetic-e',targetKind:'facet'},f={...a,id:'synthetic-f',controlProbeId:'probe',controlAction:'edit'},u={...unknown,agentId:rosterAgent,pathKey:'unknown-path'};
 const records=[a,b,c,d,e,f,u];const snapshot=structuredClone(records);
 const cell=coverage({agentId:rosterAgent,status:'partial'});
 const result=project(catalog,taxonomy,records,[cell]);
 assert.deepEqual(result,project(catalog,taxonomy,[...records].reverse(),[cell]));assert.deepEqual(records,snapshot);
 const profile=result.get(rosterAgent),row=profile.groups.flatMap(g=>g.rows).find(r=>r.targetId===target.targetId);
 assert.equal(result.size,21);assert.equal(profile.totalCapabilities,18);assert.equal(row.modeGroups.find(g=>g.mode==='native').paths.length,2);
 assert.deepEqual(profile.modeMembers.native,[target.targetId]);assert.deepEqual(profile.modeMembers['integration-dependent'],[target.targetId]);
 assert.equal(profile.modeMembers.unverified.length,18);
 assert.equal(profile.modeMembers.unsupported.length,0);
 const empty=project(catalog,taxonomy,[],[]);
 for(const p of empty.values()){
  assert.equal(p.totalCapabilities,18);assert.equal(p.groups.length,6);assert.equal(p.modeMembers.unverified.length,18);
  for(const r of p.groups.flatMap(g=>g.rows))assert(r.modeGroups.find(g=>g.mode==='unverified').placeholder);
 }
 assert.equal(select([],[],target).coverage,null);
 const checked=select([],[coverage({status:'checked-no-qualifying-evidence'})],target);
 assert.match(checked.unverifiedReason,/Not unsupported/);
});
test('C306 legacy release/workflow outputs remain unchanged by assessment projection; no inherited support',()=>{
 const index=buildIntelligence(catalog,json('releases'),json('changes'),taxonomy,json('workflows'),json('mappings'));
 const outputs=catalog.agents.map(a=>json('workflows').workflows.map(w=>assessWorkflow(index,a.id,w.id)));
 const baseline=JSON.stringify(outputs);
 const all=project(catalog,taxonomy,[record({agentId:catalog.agents[0].id})],[]);
 assert.equal(all.size,21);
 assert.equal(JSON.stringify(catalog.agents.map(a=>json('workflows').workflows.map(w=>assessWorkflow(index,a.id,w.id)))),baseline);
 // A frozen synthetic legacy workflow distinguishes an addition, prerelease
 // enhancement and patch-only mapping regardless of future real source refresh.
 const ids=['direct','conditional','unknown'];
 const miniCatalog={agents:[{id:'fictional'}]};
 const miniCapabilities={themes:[],capabilities:ids.map(id=>({id,name:id}))};
 const entries=ids.map(id=>({id,agentId:'fictional',date:'2026-12-01',status:id==='conditional'?'prerelease':'released'}));
 const changes=ids.map(id=>({id,releaseId:id,kind:id==='unknown'?'fixed':'added'}));
 const mini=buildIntelligence(miniCatalog,{entries},{changes,releaseAnalyses:[]},miniCapabilities,{workflows:[{id:'fixture',requiredCapabilityIds:ids}]},{mappings:ids.map(id=>({capabilityId:id,changeId:id,relevance:'direct'}))});
 const result=assessWorkflow(mini,'fictional','fixture');
 assert.deepEqual([result.direct,result.conditional,result.unknown],[1,1,1]);
 assert.match(result.requirements[2].assessment.reason,/fixes, security/);
 // Actual known or unknown legacy history remains separate from empty assessment corpus.
 const withHistory=catalog.agents.flatMap(a=>taxonomy.capabilities.map(c=>({a,c,old:assessCapability(index,a.id,c.id)}))).find(x=>x.old.history.length>0);
 assert(withHistory);
 const r=select([],[],{agentId:withHistory.a.id,targetKind:'legacy',targetId:withHistory.c.id});
 assert.equal(r.paths.length,0);assert(r.unverifiedReason);
});
