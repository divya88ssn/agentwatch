import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const raw=readFileSync(new URL('../data/capability-taxonomy-v2.json',import.meta.url));
const legacyRaw=readFileSync(new URL('../data/capabilities.json',import.meta.url));
const v2=JSON.parse(raw),legacy=JSON.parse(legacyRaw);
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const inventory={
 'knowledge-management':'content-ingestion content-indexing semantic-retrieval rag graph-rag source-citations',
 memory:'short-term-memory long-term-memory episodic-memory semantic-memory procedural-memory',
 reasoning:'task-planning task-decomposition decision-rules reflection',
 execution:'terminal-execution browser-execution code-execution file-operations',
 integration:'mcp-client mcp-server api-integration app-connectors webhook-integration',
 automation:'schedule-execution recurring-execution event-execution conditional-execution',
 orchestration:'agent-profiles agent-delegation parallel-agents agent-coordination',
 learning:'skill-authoring skill-reuse experience-accumulation feedback-refinement',
 persistence:'background-execution durable-checkpoints task-resumption',
 'system-creation':'app-creation database-creation api-creation workflow-creation',
 governance:'permission-controls approval-gates sandbox-controls audit-trails trace-access behavior-evaluation controlled-change-rollback',
 interaction:'chat-interface voice-interface email-interface messaging-interface dashboard-interface result-delivery'
};
test('C302 freezes independently specified 12-domain and 56-leaf inventory in additive contract',()=>{
 assert.equal(v2.schemaVersion,1);
 assert.deepEqual(v2.domains.map(d=>d.id),Object.keys(inventory));
 assert.deepEqual(v2.leaves.map(l=>l.id),Object.values(inventory).flatMap(s=>s.split(' ')));
 for(const [domain,ids] of Object.entries(inventory)) assert.deepEqual(v2.leaves.filter(l=>l.domainId===domain).map(l=>l.id),ids.split(' '));
 assert.ok(v2.domains.every(d=>d.name&&d.description));
 assert.ok(v2.leaves.every(l=>l.name&&l.definition&&l.excludes.length&&l.excludes.every(x=>x.trim())));
});
test('C302 pins exact contract and original legacy bytes; crosswalk has one explicit non-evidentiary row per original ID',()=>{
 assert.equal(sha(raw),'e29fa28a60cdc93f45f2dd095f3110e2ee717357556ad0c056e949c25436cd56');
 assert.equal(sha(legacyRaw),'35fc4b0c07f2962c148ed3171ef8a45e66a9e55ff83885baf5e71c8557e88edb');
 assert.deepEqual(legacy.themes.map(t=>t.id),['continuity','automation','research','execution','governance','experience']);
 assert.equal(legacy.capabilities.length,18);
 assert.deepEqual(v2.legacyLinks.map(l=>l.legacyCapabilityId),legacy.capabilities.map(c=>c.id));
 const leafIds=new Set(v2.leaves.map(l=>l.id));
 for(const l of v2.legacyLinks){
  assert.ok(['related','broader','equivalent','retained','facet'].includes(l.relation));
  assert.ok(l.rationale.includes('No evidence or support transfers'));
  assert.equal(new Set(l.leafIds).size,l.leafIds.length);
  assert.ok(l.leafIds.every(id=>leafIds.has(id)));
  assert.ok(!Object.hasOwn(l,'availability')&&!Object.hasOwn(l,'status')&&!Object.hasOwn(l,'evidence'));
 }
 assert.deepEqual(v2.facets.map(f=>f.id),['platform-model-provider']);
 assert.deepEqual(v2.legacyLinks.find(l=>l.legacyCapabilityId==='model-provider').facetIds,['platform-model-provider']);
});
test('C302 definition fixture uses typed identities, not bare slugs; no collisions across actual inventory',()=>{
 const all=[...legacy.capabilities,...v2.domains,...v2.leaves,...v2.facets].map(x=>x.id);
 assert.equal(new Set(all).size,all.length);
 const key=(kind,id)=>JSON.stringify([kind,id]); // synthetic identity fixture, not C303 index
 const sharedSlug='model-provider';
 const indexes=new Map([[key('legacy',sharedSlug),{kind:'legacy'}],[key('facet',sharedSlug),{kind:'facet'}]]);
 assert.equal(indexes.size,2);assert.equal(indexes.get(key('legacy',sharedSlug)).kind,'legacy');assert.equal(indexes.get(key('facet',sharedSlug)).kind,'facet');
});
