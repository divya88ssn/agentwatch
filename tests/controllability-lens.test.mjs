import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {loadAssessmentContext,validateAssessments} from '../scripts/validate-capability-assessments.mjs';
import {validateControlLens,frozenControlLens} from '../scripts/validate-controllability-lens.mjs';
const context=loadAssessmentContext(), lens=frozenControlLens(), probes=validateControlLens(lens,context.legacy,context.taxonomy);
const probe=lens.probes.find(p=>p.id==='model-provider-edit');
const source={sourceId:'hermes-docs',url:'https://hermesagent.com/docs/synthetic-fixture',kind:'official-doc',locator:'Fictional exact model edit section'};
const base={
 id:'synthetic-a',agentId:'hermes',targetKind:'facet',targetId:probe.targetId,controlProbeId:probe.id,controlAction:probe.action,
 pathKey:'synthetic-edit',pathTitle:'Fictional path',pathSummary:'Synthetic fixture only.',
 scope:{product:'Hermes Agent',version:null,plan:null,platform:null,geography:null,deployment:'local',prerequisites:[],permissions:[]},
 mode:'configurable',evidenceState:'documented-direct',lifecycle:'released',assertion:'positive',
 evidenceNote:'Probe model-provider-edit/edit: fictional model selector method in this scope.',limitations:['Fictional local deployment only.'],
 evidenceRefs:[source],checkedAt:'2026-12-31',sourcePublishedAt:null,observedEventDate:null,reviewRef:'synthetic-review'
};
const record=patch=>({...structuredClone(base),...patch});
const valid=(...records)=>assert.equal(validateAssessments({schemaVersion:1,records},context).records,records.length);
const invalid=(regex,...records)=>assert.throws(()=>validateAssessments({schemaVersion:1,records},context),regex);
test('C308 frozen lens seven ordered groups and typed representative actions, model-provider facet explicit',()=>{
 assert.equal(probes.size,7);assert.equal(lens.groups.length,7);
 for(const p of lens.probes){assert(p.definition&&p.exclusions&&p.evidenceRequired&&p.rationale);}
 assert.equal(probe.targetKind,'facet');assert.equal(probe.targetId,'platform-model-provider');assert.equal(probe.action,'edit');
 const skill=probes.get('skill-authoring-edit');
 assert.equal(skill.action,'edit');assert.match(skill.definition,/Modify an existing/);assert.match(skill.evidenceRequired,/modification of an existing/);assert.match(skill.exclusions,/Creation or authoring alone/);assert.match(skill.exclusions,/immutable create-only/);assert.match(skill.exclusions,/generic configuration/);
 const change=(transform,regex)=>{const d=structuredClone(lens);transform(d);assert.throws(()=>validateControlLens(d,context.legacy,context.taxonomy),regex);};
 change(d=>d.groups.pop(),/seven/);
 change(d=>d.groups[1]=d.groups[0],/group/);
 change(d=>d.probes.pop(),/Missing/);
 change(d=>d.probes[1]=d.probes[0],/duplicate/);
 change(d=>d.probes[1].groupId='wrong',/group/);
 change(d=>d.probes[1].action='run',/action/);
 change(d=>d.probes[1].targetId='missing',/typed/);
 change(d=>d.probes[3].targetKind='legacy',/typed/);
 change(d=>d.probes[3].targetId='model-provider',/typed/);
 change(d=>d.probes[3]={...d.probes[3],targetKind:'legacy',targetId:'model-provider'},/facet/);
 change(d=>d.probes[1].definition='',/definition/);
 change(d=>d.probes[1].exclusions=' ',/exclusions/);
 change(d=>d.probes[1].evidenceRequired='',/evidenceRequired/);
 change(d=>d.probes[1].rationale='',/rationale/);
 change(d=>d.probes.push({...d.probes[0],id:'conflict'}),/conflicting/);
 change(d=>d.probes[0].support=true,/fields/);
});
test('C308 action-specific control cannot inherit a generic or contextual capability record',()=>{
 valid(base);
 invalid(/Unknown control probe/,record({controlProbeId:'not-a-probe'}));
 invalid(/typed target/,record({targetKind:'legacy',targetId:'model-provider'}));
 invalid(/action/,record({controlAction:'inspect'}));
 invalid(/evidence note/,record({evidenceNote:'Model choice generally possible.'}));
 invalid(/evidence note/,record({evidenceNote:'Probe model-provider-edit/inspect: synthetic wrong action.'}));
 invalid(/evidence note/,record({evidenceNote:'Probe model-provider-edit/edit:'}));
 invalid(/limitations/,record({limitations:[]}));
 invalid(/action-specific evidence/,record({evidenceState:'analyst-inferred'}));
 invalid(/probe-specific documentary locator/,record({evidenceRefs:[]}));
 const {locator,...noLocator}=source;
 invalid(/probe-specific documentary locator/,record({evidenceRefs:[noLocator]}));
 invalid(/probe-specific documentary locator/,record({evidenceRefs:[{...source,observationId:'fixture'}]}));
 invalid(/Scope product/,record({scope:{...base.scope,product:'provider umbrella'}}));
 valid(record({mode:'unsupported',assertion:'negative',evidenceState:'documented-conditional',evidenceNote:'Probe model-provider-edit/edit: fictional negative explicitly scoped.'}));
 invalid(/evidence note/,record({mode:'unsupported',assertion:'negative',evidenceNote:'Generic provider inability.'}));
 valid(record({mode:'unverified',assertion:'unknown',evidenceState:'unknown',lifecycle:'unknown',evidenceNote:'Synthetic unresolved.',limitations:[],evidenceRefs:[]}));
 const generic=record({id:'synthetic-generic',evidenceNote:'Fictional model selection as a general capability.'});
 delete generic.controlProbeId;delete generic.controlAction;
 valid(generic,base); // same official source may support both only with distinct explicit reviews.
 invalid(/evidence note/,generic,record({evidenceNote:generic.evidenceNote}));
 invalid(/copy a generic/,generic,record({evidenceNote:'Probe model-provider-edit/edit: '+generic.evidenceNote}));
 for(const p of lens.probes)valid(record({controlProbeId:p.id,controlAction:p.action,targetKind:p.targetKind,targetId:p.targetId,evidenceNote:'Probe '+p.id+'/'+p.action+': synthetic exact action review.'}));
});
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const compile=(name,imports={})=>{
 let source=ts.transpileModule(read('src/'+name+'.ts'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
 for(const [k,v] of Object.entries(imports))source=source.replaceAll("'./"+k+"'",JSON.stringify(v)).replaceAll('"./'+k+'"',JSON.stringify(v));
 return 'data:text/javascript;base64,'+Buffer.from(source).toString('base64');
};
const contractUrl=compile('capability-assessment-contract'),profileUrl=compile('capability-profile');
const assessUrl=compile('capability-assessment',{'capability-assessment-contract':contractUrl,'capability-profile':profileUrl});
const {projectCanonicalProfiles:project}=await import(assessUrl);
const {summarizeCanonicalProfileModes:summarize}=await import(compile('capability-mode-distribution',{'capability-assessment-contract':contractUrl}));
const legacyRecord=(patch={})=>{
 const r=record({targetKind:'legacy',targetId:'model-provider',mode:'native',...patch});
 delete r.controlProbeId;delete r.controlAction;return r;
};
const distribution=(records=[],coverage=[],options={},visible)=>summarize(project(context.catalog,context.legacy,records,coverage,options).get('hermes'),visible);
test('C308 distinct canonical ID mode counts nonexclusive with qualified planned, preview, withdrawal and filters',()=>{
 const a=legacyRecord(),duplicate=legacyRecord({id:'synthetic-duplicate-path',pathKey:'second'}),integration=legacyRecord({id:'synthetic-integration',pathKey:'third',mode:'integration-dependent'}),
 planned=legacyRecord({id:'synthetic-planned',pathKey:'planned',mode:'configurable',lifecycle:'planned'}),preview=legacyRecord({id:'synthetic-preview',pathKey:'preview',mode:'custom-build-required',lifecycle:'beta-preview'}),
 conditional=legacyRecord({id:'synthetic-conditional',targetId:'scheduled-tasks',mode:'configurable',evidenceState:'documented-conditional'}),
 withdrawn=legacyRecord({id:'synthetic-withdrawn',targetId:'file-access',mode:'unsupported',assertion:'negative',lifecycle:'removed-withdrawn'}),
 facet=record({id:'synthetic-facet'}),leaf=legacyRecord({id:'synthetic-leaf',targetKind:'v2-leaf',targetId:'graph-rag'});
 const records=[a,duplicate,integration,planned,preview,conditional,withdrawn,facet,leaf];
 const out=distribution(records);
 assert.equal(out.fullDenominator,18);assert.equal(out.visibleDenominator,18);assert.equal(out.nonexclusive,true);assert.equal(out.themes.length,6);
 assert.deepEqual(out.members.released.native,['model-provider']);assert.deepEqual(out.members.released['integration-dependent'],['model-provider']);
 assert.deepEqual(out.members.planned.configurable,['model-provider']);assert.equal(out.counts.planned.configurable,1);
 assert.deepEqual(out.currentMembers.configurable,['scheduled-tasks']);
 assert.deepEqual(out.members.preview['custom-build-required'],['model-provider']);
 assert.deepEqual(out.members.conditional.configurable,['scheduled-tasks']);
 assert.deepEqual(out.members.withdrawn.unsupported,['file-access']);assert.equal(out.currentCounts.unsupported,0);
 assert(out.members.unknown.unverified.includes('file-access'));
 assert.equal(out.currentCounts.native,1);assert.equal(out.currentCounts['integration-dependent'],1);
 assert.equal(out.themes.reduce((n,t)=>n+t.fullDenominator,0),18);
 assert.deepEqual(distribution([...records].reverse()),out);
 const visible=distribution(records,[],{},new Set(['model-provider','graph-rag']));
 assert.equal(visible.visibleDenominator,1);assert.equal(visible.fullDenominator,18);assert.equal(visible.currentCounts.configurable,0);
 assert.equal(visible.counts.planned.configurable,1);
});
test('C308 absent evidence, stale/outside scope, source failures, conflicts and unknown coverage count unknown not unsupported',()=>{
 const empty=distribution();
 assert.equal(empty.currentCounts.unverified,18);
 assert.equal(empty.themes.reduce((n,t)=>n+t.currentCounts.unverified,0),18);
 for(const mode of ['native','configurable','integration-dependent','custom-build-required','unsupported'])assert.equal(empty.currentCounts[mode],0);
 const a=legacyRecord(),conflict=legacyRecord({id:'synthetic-conflict',mode:'configurable'});
 for(const out of [
  distribution([a],[],{scope:{deployment:'cloud'}}),
  distribution([a],[],{asOf:'2027-01-15',maxAgeDays:1}),
  distribution([a,conflict]),
  distribution([a],[{agentId:'hermes',targetKind:'legacy',targetId:'model-provider',status:'unavailable',checkedAt:'2026-12-31',lastSuccessAt:'2026-12-31',sourceChecks:[],searchScope:'fixture',limitations:[],nextAction:null,assessmentIds:[a.id],reviewRef:'fixture'}]),
 ]){
  assert.equal(out.currentCounts.native,0);assert.equal(out.currentCounts.configurable,0);assert.equal(out.currentCounts.unsupported,0);assert.equal(out.currentCounts.unverified,18);
 }
 // Facet/leaf/control data never creates canonical profile membership; known
 // canonical evidence can coexist with an unresolved route or partial coverage.
 const known=legacyRecord(),unknown=legacyRecord({id:'synthetic-unknown',pathKey:'unknown',mode:'unverified',assertion:'unknown',evidenceState:'unknown',lifecycle:'unknown',evidenceRefs:[]});
 const mixed=distribution([known,unknown,base]);
 assert.equal(mixed.currentCounts.native,1);assert.equal(mixed.currentCounts.unverified,18);
});
