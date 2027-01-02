import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createServer} from 'vite';
import {loadEvolutionContext} from '../scripts/validate-technology-evolution.mjs';

test('TE-R2 actual React timeline renders only two selectors, every named agent, exact quarter/change labels and source links',async()=>{
 const server=await createServer({configFile:false,logLevel:'silent',optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,hmr:false},appType:'custom'});
 try{
  const {TechnologyEvolution}=await server.ssrLoadModule('/src/TechnologyEvolution.tsx');
  const {inputs}=loadEvolutionContext();
  const catalog=inputs.catalog;
  const match=(s,re)=>[...s.matchAll(re)];
  const esc=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const capBy=new Map(inputs.capabilities.capabilities.map(c=>[c.id,c]));
  const qkey=r=>r.date.slice(0,4)+'-Q'+Math.ceil(Number(r.date.slice(5,7))/3);
  for(const agent of catalog.agents){
   // Reorder presentation only to exercise each initial selected agent against unchanged evidence.
   const html=renderToStaticMarkup(React.createElement(TechnologyEvolution,{...inputs,catalog:{...catalog,agents:[agent,...catalog.agents.filter(a=>a.id!==agent.id)]}}));
   assert.equal(match(html,/<select\b/g).length,2);
   assert.equal(match(html,/<input\b/g).length,0);
   assert.equal(match(html,/<option\b/g).length,25);
   assert.ok(html.includes('value="'+agent.id+'" selected=""'));
   for(const t of inputs.capabilities.themes)assert.ok(html.includes('data-theme="'+t.id+'"'));
   const rows=inputs.releases.entries.filter(r=>r.agentId===agent.id).sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id));
   const quarters=[...new Set(rows.map(qkey))];
   assert.deepEqual(match(html,/data-quarter="([^"]+)"/g).map(x=>x[1]),quarters);
   assert.deepEqual(match(html,/data-release-id="([^"]+)"/g).map(x=>x[1]),rows.map(r=>esc(r.id)));
   const rowIds=new Set(rows.map(r=>r.id));
   const changes=inputs.changes.changes.filter(c=>rowIds.has(c.releaseId));
   assert.deepEqual(match(html,/data-change-id="([^"]+)"/g).map(x=>x[1]).sort(),changes.map(c=>esc(c.id)).sort());
   for(const r of rows)assert.ok(html.includes('href="'+esc(r.url)+'"'));
   const changeIds=new Set(changes.map(c=>c.id));
   const expected=inputs.mappings.mappings.filter(m=>changeIds.has(m.changeId)).map(m=>m.capabilityId+':'+m.relevance).sort();
   const actual=match(html,/data-capability="([^"]+)" data-relevance="([^"]+)"/g).map(x=>x[1]+':'+x[2]).sort();
   assert.deepEqual(actual,expected,agent.id);
   assert.ok(expected.every(x=>capBy.has(x.split(':')[0])));
   if(!rows.length)assert.match(html,/No recorded dated release history/);
   assert.doesNotMatch(html,/Evolution capability|Evolution from date|Evolution timeline order|Explore Hermes journey|What changed for the user\?/);
  }
 }finally{await server.close()}
});
