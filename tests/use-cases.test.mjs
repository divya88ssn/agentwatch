import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(new URL('../data/'+p,import.meta.url),'utf8'));
const catalog=read('catalog.json'),data=read('use-cases.json');
const iso=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
test('use-case registry covers every agent exactly once and marks sampling consistently',()=>{
 assert.equal(data.schemaVersion,1);assert.ok(iso(data.assessedAt));
 assert.deepEqual(data.coverage.map(c=>c.agentId).sort(),catalog.agents.map(a=>a.id).sort());
 for(const c of data.coverage){assert.ok(['sampled','not-researched','no-qualifying-story','candidate-pending'].includes(c.status));assert.ok(c.note.trim());assert.equal(data.entries.some(e=>e.agentId===c.agentId),c.status==='sampled')}
});
test('every use case has a unique identity, provenance, valid evidence type, and limits',()=>{
 const ids=new Set();const sources=new Set();
 for(const e of data.entries){assert.ok(catalog.agents.some(a=>a.id===e.agentId));assert.ok(e.id.startsWith(e.agentId+':'));assert.ok(!ids.has(e.id));ids.add(e.id);assert.ok(['community-report','vendor-case-study','documented-tutorial'].includes(e.kind));assert.ok(iso(e.checkedAt)&&e.checkedAt<=data.assessedAt);assert.ok(e.publishedAt===null||iso(e.publishedAt)&&e.publishedAt<=e.checkedAt);const u=new URL(e.sourceUrl);assert.equal(u.protocol,'https:');assert.ok(!u.username&&!u.password);assert.ok(!sources.has(e.agentId+'|'+e.sourceUrl+'|'+e.title));sources.add(e.agentId+'|'+e.sourceUrl+'|'+e.title);
 for(const key of ['domain','title','summary','attribution','trigger','inputs','actions','output','limitations'])assert.ok(typeof e[key]==='string'&&e[key].trim().length>0,key+' missing');}
});

test('separate discovery source registry covers each agent and each use case references a tracked source',()=>{
 const registry=read('use-case-sources.json');assert.equal(registry.schemaVersion,1);assert.ok(iso(registry.assessedAt));assert.deepEqual(registry.coverage.map(c=>c.agentId).sort(),catalog.agents.map(a=>a.id).sort());const ids=new Set(),urls=new Set();for(const s of registry.sources){assert.ok(catalog.agents.some(a=>a.id===s.agentId));assert.ok(!ids.has(s.id));ids.add(s.id);assert.ok(!urls.has(s.agentId+'|'+s.url));urls.add(s.agentId+'|'+s.url);assert.equal(new URL(s.url).protocol,'https:');assert.ok(['provider-showcase','provider-case-study','community-forum','first-person-project','tutorial','tutorial-recipe-index','app-store-review'].includes(s.sourceClass));assert.equal(s.access,'public');assert.ok(['recurring-discovery-surface','individual-evidence-page'].includes(s.scope));assert.ok(iso(s.checkedAt)&&s.checkedAt<=registry.assessedAt);for(const k of ['label','limitations','method','nextTask'])assert.ok(s[k].trim())}for(const c of registry.coverage){assert.ok(['verified-source','not-researched','none-verified'].includes(c.status));assert.ok(c.note.trim());assert.equal(registry.sources.some(s=>s.agentId===c.agentId),c.status==='verified-source')}for(const e of data.entries){const s=registry.sources.find(s=>s.id===e.sourceId);assert.ok(s);assert.equal(s.agentId,e.agentId);assert.equal(s.url,e.sourceUrl);assert.equal(s.scope,'individual-evidence-page')}
});
