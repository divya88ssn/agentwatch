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

test('CT03 actual React comparative tab renders three lanes, 21 agents and exact quarter counts, explicit gaps, no filters',async()=>{
 const server=await createServer({configFile:false,logLevel:'silent',optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,hmr:false},appType:'custom'});
 try{
  const {TechnologyEvolution,ComparativeTimeline}=await server.ssrLoadModule('/src/TechnologyEvolution.tsx');
  const {inputs,projection}=loadEvolutionContext();
  const root=renderToStaticMarkup(React.createElement(TechnologyEvolution,inputs));
  assert.match(root,/role="tablist"/);
  assert.equal([...root.matchAll(/role="tab"/g)].length,2);
  assert.match(root,/aria-selected="true" aria-controls="te-individual-panel"/);
  assert.match(root,/aria-selected="false" aria-controls="te-comparative-panel"/);
  assert.match(root,/id="te-comparative-panel" role="tabpanel" aria-labelledby="te-comparative-tab" hidden=""/);
  assert.equal([...root.matchAll(/<select\b/g)].length,2);
  const html=renderToStaticMarkup(React.createElement(ComparativeTimeline,{projection}));
  assert.equal([...html.matchAll(/<select\b|<input\b/g)].length,0);
  const laneMatches=[...html.matchAll(/data-ct-lane="([^"]+)"/g)];
  assert.deepEqual(laneMatches.map(x=>x[1]),['managed','self-hosted','emerging']);
  const events=projection.events;
  for(let i=0;i<laneMatches.length;i++){
   const lane=laneMatches[i],body=html.slice(lane.index,laneMatches[i+1]?.index??html.length);
   const agentMatches=[...body.matchAll(/data-ct-agent="([^"]+)"/g)];
   const expectedAgents=inputs.catalog.agents.filter(a=>a.categoryId===lane[1]);
   assert.deepEqual(agentMatches.map(x=>x[1]),expectedAgents.map(a=>a.id));
   for(let j=0;j<agentMatches.length;j++){
    const agent=agentMatches[j][1],account=body.slice(agentMatches[j].index,agentMatches[j+1]?.index??body.length);
    const rows=projection.releases.filter(r=>r.agent.id===agent);
    const quarterMatches=[...account.matchAll(/data-ct-quarter="([^"]+)"/g)];
    if(!rows.length){assert.equal(quarterMatches.length,0);assert.match(account,/No recorded dated release history/);continue}
    const years=[Number(rows[0].release.date.slice(0,4)),Number(rows.at(-1).release.date.slice(0,4))];
    const expectedKeys=[];for(let y=years[1];y>=years[0];y--)for(let q=4;q>=1;q--)expectedKeys.push(y+'-Q'+q);
    assert.deepEqual(quarterMatches.map(x=>x[1]),expectedKeys);
    for(let k=0;k<quarterMatches.length;k++){
     const key=quarterMatches[k][1],card=account.slice(quarterMatches[k].index,quarterMatches[k+1]?.index??account.length);
     const qrows=rows.filter(r=>r.release.date.slice(0,4)+'-Q'+Math.ceil(Number(r.release.date.slice(5,7))/3)===key);
     const selected=new Set(qrows.map(r=>r.release.id));
     const counts=[...card.matchAll(/data-theme="([^"]+)" data-ct-count="([^"]+)"/g)].map(m=>[m[1],m[2]]);
     const wanted=inputs.capabilities.themes.map(t=>{
      const caps=new Set(inputs.capabilities.capabilities.filter(c=>c.themeId===t.id).map(c=>c.id));
      return [t.id,qrows.length?String(events.filter(e=>selected.has(e.release.id)&&[...e.direct,...e.inferred].some(m=>caps.has(m.capabilityId))).length):'unknown'];
     });
     assert.deepEqual(counts,wanted,agent+' '+key);
    }
   }
  }
 }finally{await server.close()}
});
