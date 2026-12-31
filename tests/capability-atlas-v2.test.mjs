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
const {projectCanonicalProfiles,selectCapabilityAssessment}=await import(assessment);
const detail=compile('capability-evidence-detail',{'capability-assessment':assessment});
const {defaultAtlasFilters:f,canonicalTargets,domainTargets,visibleAgents,selectedComparisonAgents,presentAssessment,evaluateAtlasCell,displayModeCounts,resolveAtlasPathRecords}=await import(compile('capability-atlas-view',{'capability-assessment-contract':contract,'capability-assessment':assessment,'capability-evidence-detail':detail}));
const catalog=json('catalog'),legacy=json('capabilities'),taxonomy=json('capability-taxonomy-v2'),records=json('capability-assessments').records,coverage=json('capability-assessment-coverage').cells;
const rows=canonicalTargets(legacy);
test('C311 canonical agent-first profiles: all 21 identities, six ordered themes and all 18 ordered capabilities, default includes unknowns',()=>{
 const profiles=projectCanonicalProfiles(catalog,legacy,records,coverage);
 assert.equal(profiles.size,21);
 assert.deepEqual([...profiles.keys()],catalog.agents.map(a=>a.id));
 for(const p of profiles.values()){
  assert.equal(p.totalCapabilities,18);
  assert.deepEqual(p.groups.map(g=>g.theme.id),legacy.themes.map(g=>g.id));
  assert.deepEqual(p.groups.flatMap(g=>g.rows.map(r=>r.targetId)),rows.flatMap(g=>g.targets.map(r=>r.targetId)));
  for(const r of p.groups.flatMap(g=>g.rows))assert(presentAssessment(r.result,f).hasMatch);
 }
});
test('C311 12 domains, 56 typed leaves, model facet separate; outside manifest explicit unassessed',()=>{
 const groups=domainTargets(taxonomy);assert.equal(groups.length,13);assert.equal(groups.slice(0,12).flatMap(g=>g.targets).length,56);
 assert.equal(groups[12].targets.length,1);assert.equal(groups[12].targets[0].targetKind,'facet');
 const memory=groups.find(g=>g.id==='memory');assert.equal(memory.targets.length,5);
 const omitted=groups.flatMap(g=>g.targets).find(t=>!coverage.some(c=>c.agentId==='hermes'&&c.targetKind===t.targetKind&&c.targetId===t.targetId&&!c.controlProbeId));
 assert.match(evaluateAtlasCell(records,coverage,'hermes',omitted,f).coverageLabel,/Outside frozen/);
});
test('C311 comparison selects any/all 21 in catalog order; category/search intersection and empty',()=>{
 const all=catalog.agents.map(a=>a.id).reverse();
 assert.equal(selectedComparisonAgents(catalog,all,'all','').length,21);
 assert.deepEqual(selectedComparisonAgents(catalog,all,'all','').map(a=>a.id),catalog.agents.map(a=>a.id));
 assert.deepEqual(selectedComparisonAgents(catalog,['hermes','dots'],'self-hosted','').map(a=>a.id),['hermes']);
 assert.equal(visibleAgents(catalog,'all','no-result-zzzz').length,0);
 assert.equal(selectedComparisonAgents(catalog,[],'all','').length,0);
});
test('C311 actual Hermes memory path remains qualified by mode/evidence/lifecycle and partial research; unknown agent not unsupported',()=>{
 const t=rows.flatMap(g=>g.targets).find(t=>t.targetId==='persistent-memory');
 const c=evaluateAtlasCell(records,coverage,'hermes',t,f);
 assert.match(c.coverageLabel,/partial/);
 assert(c.groups.find(g=>g.mode==='native').items.length);
 assert(c.groups.find(g=>g.mode==='unverified').placeholder);
 assert.equal(evaluateAtlasCell(records,coverage,'hermes',t,{...f,mode:'native',lifecycle:'planned'}).hasMatch,false);
 const unknown=catalog.agents.find(a=>!['hermes','dots','openclaw'].includes(a.id));
 const unknownCoverage=[{agentId:unknown.id,targetKind:t.targetKind,targetId:t.targetId,status:'not-attempted',checkedAt:null,lastSuccessAt:null,sourceChecks:[],searchScope:null,limitations:['Synthetic not-attempted fixture.'],nextAction:'Synthetic future check.',assessmentIds:[],reviewRef:null}];
 const u=evaluateAtlasCell([],unknownCoverage,unknown.id,t,f);assert.match(u.coverageLabel,/not attempted/);assert.equal(u.groups.find(g=>g.mode==='unsupported').items.length,0);
});
const target={agentId:'hermes',targetKind:'legacy',targetId:'scheduled-tasks'};
const t=rows.flatMap(g=>g.targets).find(t=>t.targetId===target.targetId);
const base={...target,id:'fixture-native',pathKey:'run',pathTitle:'fixture',pathSummary:'fixture',scope:{product:'hermes',version:null,plan:null,platform:null,geography:null,deployment:'local',prerequisites:[],permissions:[]},mode:'native',evidenceState:'documented-direct',lifecycle:'released',assertion:'positive',evidenceNote:'Synthetic only',limitations:[],evidenceRefs:[{sourceId:'test',url:'https://example.invalid',kind:'official-doc',locator:'test'}],checkedAt:'2026-12-31T00:00:00Z',sourcePublishedAt:null,observedEventDate:null,reviewRef:'Synthetic review'};
test('C311 same scoped path planned alternate cannot borrow released mode status or evidence; filters intersect per record',()=>{
 const future={...base,id:'fixture-plan',mode:'configurable',lifecycle:'planned',evidenceState:'documented-conditional'};
 const c=evaluateAtlasCell([base,future],[],'hermes',t,f);
 const native=c.groups.find(g=>g.mode==='native').items[0],planned=c.groups.find(g=>g.mode==='configurable').items[0];
 assert.deepEqual(native.records.map(r=>r.id),['fixture-native']);
 assert.deepEqual(planned.records.map(r=>r.id),['fixture-plan']);assert.equal(planned.detail.status,'planned');assert.equal(planned.detail.documentedCurrent,false);
 assert.equal(evaluateAtlasCell([base,future],[],'hermes',t,{...f,mode:'configurable',evidence:'documented-direct',lifecycle:'planned'}).hasMatch,false);
 const counts=displayModeCounts([{target:t,cell:c},{target:t,cell:c}]);assert.equal(counts.native,1);assert.equal(counts.configurable,1);
});
test('C311 contradictory scope, unsupported, withdrawal and scope mismatch retain distinct qualification',()=>{
 const conflict={...base,id:'fixture-conflict',mode:'unsupported',assertion:'negative'};
 const c=evaluateAtlasCell([base,conflict],[],'hermes',t,f);
 assert.equal(c.groups.find(g=>g.mode==='native').items.length,0);assert(c.groups.find(g=>g.mode==='unverified').items.length);
 const unsupported=evaluateAtlasCell([conflict],[],'hermes',t,f);assert.equal(unsupported.groups.find(g=>g.mode==='unsupported').items[0].detail.status,'unsupported');
 const withdraw={...base,id:'fixture-withdraw',lifecycle:'removed-withdrawn'};
 const w=evaluateAtlasCell([withdraw],[],'hermes',t,f);assert.equal(w.groups.find(g=>g.mode==='native').items.length,0);assert(w.groups.find(g=>g.mode==='unverified').items.some(i=>i.records.some(r=>r.lifecycle==='removed-withdrawn')));
 const scoped=evaluateAtlasCell([base],[],'hermes',t,{...f,scopeValue:'cloud'});assert.equal(scoped.groups.find(g=>g.mode==='native').items.length,0);assert(scoped.groups.find(g=>g.mode==='unverified').items.some(i=>i.path.applicability==='outside-scope'));
 const stale=presentAssessment(selectCapabilityAssessment([base],[],target,{asOf:'2027-02-01',maxAgeDays:1}),f);
 assert(stale.groups.find(g=>g.mode==='unverified').items.some(i=>i.detail?.freshness==='stale'));
});

test('C311 rendered path source links use C307 exact reviewed source resolution; unsafe and foreign references never render',()=>{
 const context={catalog,legacy,taxonomy,releases:json('releases'),changes:json('changes'),mappings:json('mappings'),market:json('market-coverage')};
 const actual=records.find(r=>r.agentId==='hermes'&&r.targetKind==='legacy'&&r.targetId==='persistent-memory');
 assert(actual);
 const query={agentId:actual.agentId,targetKind:actual.targetKind,targetId:actual.targetId};
 const resolve=r=>{
  const selected=selectCapabilityAssessment([r],[],query);
  const item=presentAssessment(selected,f).groups.find(g=>g.mode===r.mode).items[0];
  return resolveAtlasPathRecords(context,selected,item);
 };
 const valid=resolve(actual);
 assert.equal(valid.unresolved,false);
 assert.equal(valid.records.get(actual.id).references[0].link.href,actual.evidenceRefs[0].url);
 const invalid=[
  ...['javascript:alert(1)','http://hermesagent.com/docs/user-guide/features/memory','https:/hermesagent.com/docs/user-guide/features/memory','https://user:pass@hermesagent.com/docs/user-guide/features/memory','https://hermesagent.com:8443/docs/user-guide/features/memory','https://hermesagent.com\\docs/user-guide/features/memory','https://hermesagent.com/docs/../bad','https://hermesagent.com/docs/%2e%2e/bad','https://hermesagent.com/docs/user-guide/features/memory\n','https://evil.invalid/docs'].map(url=>({...actual.evidenceRefs[0],url})),
  {...actual.evidenceRefs[0],sourceId:'unknown-source'},
  {...actual.evidenceRefs[0],sourceId:catalog.agents.find(a=>a.id==='dots').sources[0].id},
 ];
 for(const ref of invalid){
  const result=resolve({...actual,evidenceRefs:[ref]});assert.equal(result.unresolved,true,JSON.stringify(ref));
  const row=result.records.get(actual.id);assert(row===undefined||row.resolution==='unresolved');assert(!row?.references.some(r=>r.state==='resolved'),JSON.stringify(ref));
 }
});

test('Domain-first compact overlay uses scoped qualifications, keeps exact matching mode and never treats omissions as unsupported',async()=>{
 const {summarizeDomainCell}=await import(compile('capability-atlas-view',{'capability-assessment-contract':contract,'capability-assessment':assessment,'capability-evidence-detail':detail}));
 const context={catalog,legacy,taxonomy,releases:json('releases'),changes:json('changes'),mappings:json('mappings'),market:json('market-coverage')};
 const groups=domainTargets(taxonomy);
 const leaf=groups.flatMap(g=>g.targets).find(x=>x.targetKind==='v2-leaf'&&x.targetId==='long-term-memory');
 const all=summarizeDomainCell(records,coverage,'hermes',leaf,f,context);
 assert(all.some(x=>x.mode==='native'));
 assert.deepEqual(summarizeDomainCell(records,coverage,'hermes',leaf,{...f,mode:'native'},context),all.filter(x=>x.mode==='native'));
 const empty=summarizeDomainCell([],[],'hermes',leaf,f,context);
 assert.deepEqual(empty,[{mode:'unverified',label:'Unverified'}]);
 assert.deepEqual(summarizeDomainCell([],[],'hermes',leaf,{...f,mode:'unsupported'},context),[]);
 const r=records.find(r=>r.agentId==='hermes'&&r.targetId===leaf.targetId&&r.targetKind===leaf.targetKind&&!r.controlProbeId);
 const invalid={...r,evidenceRefs:r.evidenceRefs.map(e=>({...e,url:'https://evil.invalid'}))};
 assert(summarizeDomainCell([invalid],[],'hermes',leaf,f,context).every(x=>x.mode==='unverified'));
});

test('IMO02 rationale maps exact 13 domain/facet and six canonical groups; examples are taxonomy only',async()=>{
 const {domainRationale,canonicalRationale}=await import(compile('group-rationale'));
 assert.deepEqual(Object.keys(domainRationale),domainTargets(taxonomy).map(x=>x.id));
 assert.deepEqual(Object.keys(canonicalRationale),canonicalTargets(legacy).map(x=>x.id));
 assert([...Object.values(domainRationale),...Object.values(canonicalRationale)].every(x=>x.length>50));
});
test('IMO03 annotation preserves mode identities and counts across all 1197 actual cells',async()=>{
 const {summarizeDomainCell}=await import(compile('capability-atlas-view',{'capability-assessment-contract':contract,'capability-assessment':assessment,'capability-evidence-detail':detail}));
 const context={catalog,legacy,taxonomy,releases:json('releases'),changes:json('changes'),mappings:json('mappings'),market:json('market-coverage')};
 let investigated=0;const counts={};
 for(const agent of catalog.agents)for(const group of domainTargets(taxonomy))for(const target of group.targets){
  const before=summarizeDomainCell(records,coverage,agent.id,target,f,context),after=summarizeDomainCell(records,coverage,agent.id,target,f,context,true);
  assert.deepEqual(after.map(({uncertainty,...rest})=>rest),before);investigated++;
  for(const mark of after)if(mark.mode==='unverified'){assert(mark.uncertainty);counts[mark.uncertainty]=(counts[mark.uncertainty]??0)+1;}
 }
 assert.equal(investigated,1197);
 assert.equal(counts['Outside research scope'],693);assert.equal(counts['Checked, no qualifying evidence'],17);
 assert.equal(counts['Partial research'],371);assert.equal(counts['Known path + unresolved: Partial research'],49);
});
test('IMO03 synthetic uncertainty qualifications remain distinct (not market evidence)',async()=>{
 const {uncertaintyLabel}=await import(compile('capability-atlas-view',{'capability-assessment-contract':contract,'capability-assessment':assessment,'capability-evidence-detail':detail}));
 const p={status:'documented',freshness:'recorded',modeDetails:[]};
 for(const [status,label] of [['not-attempted','Not yet researched'],['unavailable','Source unavailable / incomplete'],['conflicting','Conflicting evidence'],['partial','Partial research']])
  assert.equal(uncertaintyLabel({coverage:{status},paths:[]},false),label);
 assert.equal(uncertaintyLabel({coverage:{status:'documented'},paths:[{...p,freshness:'stale'}]},false),'Stale evidence');
 assert.equal(uncertaintyLabel({coverage:{status:'documented'},paths:[{...p,status:'conflicting'}]},true),'Known path + unresolved: Conflicting evidence');
});
