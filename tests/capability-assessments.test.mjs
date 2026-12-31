import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadAssessmentContext,validateAssessments} from '../scripts/validate-capability-assessments.mjs';

// Fictional source excerpts and classification fixtures; no claim about real agents.
const context=loadAssessmentContext();
const fixture={
 id:'synthetic-a',agentId:'hermes',targetKind:'legacy',targetId:'scheduled-tasks',
 pathKey:'synthetic-local-output',pathTitle:'Synthetic local path',pathSummary:'Fictional fixture only.',
 scope:{product:'Hermes Agent',version:null,plan:null,platform:null,geography:null,deployment:'local',prerequisites:[],permissions:[]},
 mode:'native',evidenceState:'documented-direct',lifecycle:'released',assertion:'positive',
 evidenceNote:'Synthetic source explicitly describes local scheduling.',limitations:[],
 evidenceRefs:[{sourceId:'hermes-docs',url:'https://hermesagent.com/docs/synthetic-fixture',kind:'official-doc',locator:'Synthetic local scheduling section'}],
 checkedAt:'2026-12-31',sourcePublishedAt:null,observedEventDate:null,reviewRef:'synthetic-review'
};
const record=patch=>Object.assign(structuredClone(fixture),patch);
const dataset=(...records)=>({schemaVersion:1,records});
const valid=(...records)=>assert.equal(validateAssessments(dataset(...records),context).records,records.length);
const invalid=(pattern,...records)=>assert.throws(()=>validateAssessments(dataset(...records),context),pattern);
const ref=patch=>({...fixture.evidenceRefs[0],...patch});
test('actual checked-in documentary dataset is shape-valid',()=>{
 const input=JSON.parse(readFileSync(new URL('../data/capability-assessments.json',import.meta.url),'utf8'));
 assert.equal(validateAssessments(input,context).records,input.records.length);
});
test('separate native and integration paths and typed leaf/facet/control records',()=>{
 valid(fixture,record({id:'synthetic-b',mode:'integration-dependent',pathKey:'slack',scope:{...fixture.scope,prerequisites:['Authorized account','Configured Slack target']}}),
 record({id:'synthetic-c',targetKind:'v2-leaf',targetId:'recurring-execution'}),
 record({id:'synthetic-d',targetKind:'facet',targetId:'platform-model-provider',controlProbeId:'model-provider-edit',controlAction:'edit',evidenceNote:'Probe model-provider-edit/edit: fictional exact model selection mechanism.',limitations:['Fictional deployment only']}));
 // The same canonical path may have separately scoped versions and modes.
 valid(fixture,record({id:'synthetic-b',scope:{...fixture.scope,version:'fixture-2'},lifecycle:'beta-preview'}),
 record({id:'synthetic-c',mode:'configurable',evidenceState:'documented-conditional'}));
});
test('shape rejects all required fields, enums, null fields, extra keys, malformed arrays and bounded notes',()=>{
 for(const key of Object.keys(fixture)) {
  const r=record({});delete r[key];invalid(/Missing|Invalid/,r);
 }
 for(const key of Object.keys(fixture.scope)) {
  const scope={...fixture.scope};delete scope[key];invalid(/Missing|Invalid/,record({scope}));
 }
 for(const [key,value] of Object.entries({mode:'yes',evidenceState:'high',assertion:'possible',lifecycle:'production',targetKind:'domain',id:'bad id',pathKey:'',pathTitle:'x'.repeat(513),evidenceNote:'a'.repeat(8193),reviewRef:' ',checkedAt:null,limitations:'no',evidenceRefs:[null],bogus:'x'})) {
  invalid(/Invalid|Unknown|Malformed|Excessive/,record({[key]:value}));
 }
 invalid(/paired/,record({controlProbeId:'test-probe'}));
 invalid(/paired/,record({controlAction:'inspect'}));
 invalid(/enum/,record({controlProbeId:'test-probe',controlAction:'run'}));
 invalid(/Invalid/,record({scope:{...fixture.scope,permissions:[null]}}));
 invalid(/Unknown field/,record({evidenceRefs:[ref({marketing:true})]}));
 invalid(/Invalid enum/,record({evidenceRefs:[ref({kind:'community'})]}));
 assert.throws(()=>validateAssessments({schemaVersion:2,records:[]},context),/Invalid/);
});
test('catalog and typed target references and scope are exact, no provider alias or crosswalk',()=>{
 invalid(/Unknown agent/,record({agentId:'missing'}));
 invalid(/typed target/,record({targetKind:'v2-leaf'}));
 invalid(/typed target/,record({targetKind:'legacy',targetId:'recurring-execution'}));
 invalid(/typed target/,record({targetKind:'facet',targetId:'memory'}));
 invalid(/Scope product/,record({scope:{...fixture.scope,product:'Nous Research'}}));
 invalid(/Scope product/,record({scope:{...fixture.scope,product:'all'}}));
 invalid(/source/,record({evidenceRefs:[ref({sourceId:'dots-help'})]}));
 invalid(/source/,record({evidenceRefs:[ref({sourceId:'use-case-fixture'})]}));
 invalid(/Unregistered source URL/,record({evidenceRefs:[ref({url:'https://example.invalid/docs/synthetic-fixture'})]}));
 invalid(/Unregistered source URL/,record({evidenceRefs:[ref({url:'https://hermesagent.com/docs-evil/synthetic-fixture'})]}));
 invalid(/Unregistered source URL/,record({evidenceRefs:[ref({url:'https://hermesagent.com/docs/synthetic-fixture?q=unregistered'})]}));
 for(const url of ['not a url','http://hermesagent.com/docs','https://user@hermesagent.com/docs','https://hermesagent.com/docs/%2e%2e%2f','https://hermesagent.com:8080/docs']) invalid(/URL/,record({evidenceRefs:[ref({url})]}));
});
test('strict ISO dates and chronology while a documented planned event may be future',()=>{
 for(const checkedAt of ['2026-02-29','2026-12-32','2026-12-01Tbad','2026-12-01T24:00:00Z','2026-12-01T12:00:00','2026-12-01T14:00:00+05:90']) invalid(/ISO|calendar|date/,record({checkedAt}));
 invalid(/published after/,record({sourcePublishedAt:'2027-01-01'}));
 invalid(/Event after/,record({observedEventDate:'2027-01-01'}));
 valid(record({checkedAt:'2026-12-31T12:10:22.123-05:00',observedEventDate:'2027-01-02',sourcePublishedAt:'2026-12-30',lifecycle:'planned'}));
});
test('positives and negative claims require scoped source evidence and never imply tested or inherited support',()=>{
 for(const patch of [{mode:'unverified'},{evidenceState:'unknown'},{mode:'unsupported'},{evidenceRefs:[]},{evidenceRefs:[ref({locator:undefined})]}]) invalid(/Unverified|Unknown evidence|Unsupported|source evidence|Invalid/,record(patch));
 invalid(/authoritative negative/,record({mode:'unsupported',assertion:'negative',evidenceState:'analyst-inferred'}));
 invalid(/independently located/,record({mode:'unsupported',assertion:'negative',evidenceRefs:[{sourceId:'hermes-docs',url:fixture.evidenceRefs[0].url,kind:'official-doc'}]}));
 valid(record({mode:'unsupported',assertion:'negative',lifecycle:'removed-withdrawn',evidenceNote:'Synthetic authoritative statement: removed in this environment.'}));
 valid(record({mode:'unverified',assertion:'unknown',evidenceState:'unknown',lifecycle:'unknown',evidenceRefs:[]}));
 invalid(/Tested requires/,record({evidenceState:'reproducibly-tested'}));
 invalid(/documentary/,record({evidenceState:'reproducibly-tested',evidenceRefs:[ref({kind:'reproducible-test',testArtifact:'fixture.log'})]}));
 invalid(/documentary/,record({evidenceRefs:[ref({kind:'reproducible-test',testArtifact:'fixture.log'})]}));
 const wajo=record({agentId:'fo',scope:{...fixture.scope,product:'Fo'},evidenceRefs:[{sourceId:'fo-wajo-trust',url:'https://wajo.ai/blog/trust-and-task-completion/',kind:'official-doc',locator:'Fixture marketing excerpt'}]});
 invalid(/marketing/,wajo);
 invalid(/marketing/,record({...wajo,evidenceRefs:[{sourceId:'fo-wajo-home',url:'https://wajo.ai/',kind:'official-doc',locator:'Fixture homepage'}]}));
});
test('exact historical release/change/observation reference scope and no bare automatic native mapping',()=>{
 const dot=record({agentId:'dots',scope:{...fixture.scope,product:'ChatGPT dots'},targetId:'notifications'});
 const release=context.releases.entries.find(e=>e.id==='dots:email-plus');
 const change=context.changes.changes.find(c=>c.id==='dots:email-plus:email');
 const hist={sourceId:release.sourceId,url:release.url,kind:'official-release',releaseId:release.id,changeId:change.id,locator:'Fictional excerpt'};
 invalid(/historical mapping/,{...dot,evidenceRefs:[hist]});
 valid({...dot,evidenceRefs:[hist,{sourceId:'dots-help',url:'https://help.openai.com/en/articles/20001530-getting-started-with-your-dot',kind:'official-doc',locator:'Fictional exact reviewed excerpt'}]});
 invalid(/release agent\/source\/URL/,{...dot,evidenceRefs:[{...hist,url:'https://example.invalid/'}]});
 invalid(/release agent\/source\/URL/,{...dot,evidenceRefs:[{...hist,sourceId:'dots-help'}]});
 invalid(/change lineage/,{...dot,evidenceRefs:[{...hist,changeId:'missing'}]});
 invalid(/change target/,{...dot,targetId:'persistent-memory',evidenceRefs:[hist]});
 invalid(/change target/,{...dot,targetKind:'v2-leaf',targetId:'email-interface',evidenceRefs:[hist]});
 invalid(/change lineage/,{...dot,evidenceRefs:[{...hist,releaseId:context.releases.entries.find(e=>e.agentId==='dots'&&e.sourceId===release.sourceId&&e.url===release.url&&e.id!==release.id).id}]});
 const obs=context.market.agents.find(a=>a.agentId==='dots').observations[0];
 const source=context.catalog.agents.find(a=>a.id==='dots').sources.find(s=>s.url===obs.sourceUrl);
 assert.ok(source);
 const obsRef={sourceId:source.id,url:obs.sourceUrl,kind:'official-doc',observationId:obs.id,locator:'Synthetic section'};
 invalid(/historical mapping/,{...dot,targetId:obs.capabilityId,evidenceRefs:[obsRef]});
 invalid(/observation kind\/target/,{...dot,targetKind:'facet',targetId:'platform-model-provider',evidenceRefs:[obsRef]});
 invalid(/observation agent\/URL/,{...dot,targetId:obs.capabilityId,evidenceRefs:[{...obsRef,observationId:'alien:obs-memory'}]});
});
test('normalized uniqueness, scoped supersession, and stale or cyclic corrections are rejected',()=>{
 invalid(/Duplicate assessment ID/,fixture,fixture);
 invalid(/Duplicate scoped assertion/,fixture,record({id:'synthetic-b'}));
 const scope={...fixture.scope,permissions:['write','read']};
 invalid(/Duplicate scoped assertion/,record({scope}),record({id:'synthetic-b',scope:{...scope,permissions:['read','write']}}));
 invalid(/Duplicate scope/,record({scope:{...scope,permissions:['read','read']}}));
 invalid(/Duplicate evidence/,record({evidenceRefs:[fixture.evidenceRefs[0],fixture.evidenceRefs[0]]}));
 const next=record({id:'synthetic-b',mode:'configurable',supersedes:[fixture.id],evidenceNote:'Synthetic correction: documented configuration is required.',reviewRef:'synthetic-reviewed-correction'});
 valid(fixture,next);valid(next,fixture);
 invalid(/Dangling/,next);
 invalid(/self/,record({supersedes:[fixture.id]}));
 invalid(/Duplicate supersession/,fixture,{...next,supersedes:[fixture.id,fixture.id]});
 invalid(/Cross-target\/path\/scope/,fixture,{...next,scope:{...scope,version:'2'}});
 invalid(/Cross-target\/path\/scope/,fixture,{...next,targetKind:'v2-leaf',targetId:'recurring-execution'});
 invalid(/Cross-target\/path\/scope/,fixture,{...next,pathKey:'different-path'});
 invalid(/Stale supersession/,fixture,{...next,checkedAt:'2026-12-30'});
 invalid(/Cyclic/,{...fixture,supersedes:[next.id]},next);
});

test('supersession cannot merely relabel cloned evidence, even with a later check',()=>{
 const clone=record({id:'synthetic-b',assertion:'negative',mode:'unsupported',lifecycle:'removed-withdrawn',supersedes:[fixture.id]});
 invalid(/new applicable evidence/,fixture,clone);
 invalid(/new applicable evidence/,fixture,{...clone,checkedAt:'2027-01-01'});
 invalid(/new applicable evidence/,fixture,{...clone,reviewRef:'synthetic-review-2'});
 invalid(/new applicable evidence/,fixture,{...clone,evidenceNote:fixture.evidenceNote.toUpperCase()+'!',reviewRef:'synthetic-review-2'});
 invalid(/new applicable evidence/,fixture,{...clone,evidenceNote:'Synthetic changed rationale without new review.'});
 invalid(/new applicable evidence/,fixture,record({id:'synthetic-b',mode:'configurable',supersedes:[fixture.id]}));
 valid(fixture,{...clone,evidenceNote:'Synthetic correction: previously misread this section; configuration is now withdrawn in this scope.',reviewRef:'synthetic-correction-review'});
 valid(fixture,{...clone,evidenceNote:'Synthetic authoritative withdrawal announcement for the same scope.',evidenceRefs:[ref({url:'https://hermesagent.com/docs/synthetic-withdrawal',locator:'Synthetic withdrawal section'})]});
});
test('generic multi-product collections cannot authorize arbitrary descendant pages',()=>{
 const siri=record({agentId:'siri',scope:{...fixture.scope,product:'Siri AI'},evidenceRefs:[{sourceId:'siri-newsroom',url:'https://www.apple.com/newsroom/2026/12/fake-iphone-release/',kind:'official-doc',locator:'Synthetic unrelated iPhone feature'}]});
 invalid(/Unregistered source URL/,siri);
 const muse=record({agentId:'muse',scope:{...fixture.scope,product:'Muse'},evidenceRefs:[{sourceId:'muse-news',url:'https://about.fb.com/news/2026/12/fake-unrelated-product/',kind:'official-doc',locator:'Synthetic unrelated product'}]});
 invalid(/Unregistered source URL/,muse);
 // Exact approved agent-specific page stays valid; no source content claim.
 valid({...siri,evidenceRefs:[{sourceId:'siri-news',url:'https://www.apple.com/newsroom/2026/09/siri-ai-a-profoundly-more-capable-and-personal-assistant-is-here/',kind:'official-doc',locator:'Synthetic fixture section'}]});
 const release=context.releases.entries.find(e=>e.agentId==='siri'&&e.sourceId==='siri-newsroom');
 assert.ok(release); valid({...siri,evidenceRefs:[{sourceId:release.sourceId,url:release.url,kind:'official-release',releaseId:release.id,locator:'Synthetic fixture section'}]});
});

test('C305/C308 evidence href requires explicit absolute HTTPS authority before WHATWG normalization',()=>{
 const host='hermesagent.com/docs/synthetic-fixture';
 for(const url of [
   'https:'+host,'https:/'+host,'https:///'+host,'https:////'+host,
   'https://\\'+host,'https:\\'+host,
   'https://hermesagent.com/\t/docs/synthetic-fixture',
   'https://hermesagent.com/docs/synthetic-fixture\u0000',
   'https://hermesagent.com/docs/synthetic-fixture\u007f',
   'http://'+host,'//'+host,'https://@'+host
 ]) invalid(/URL|Invalid text/,record({evidenceRefs:[ref({url})]}));
 // Explicit absolute HTTPS remains accepted, including source locator fragment.
 valid(record({evidenceRefs:[ref({url:'https://'+host+'#exact-section'})]}));
});
