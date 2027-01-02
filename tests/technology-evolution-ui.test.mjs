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

test('QF03 actual React comparison is lane → quarter → six groups → agent → release → mapped capability',async()=>{
 const server=await createServer({configFile:false,logLevel:'silent',optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,hmr:false},appType:'custom'});
 try{
  const {TechnologyEvolution,ComparativeTimeline}=await server.ssrLoadModule('/src/TechnologyEvolution.tsx');
  const {inputs,projection}=loadEvolutionContext();
  const root=renderToStaticMarkup(React.createElement(TechnologyEvolution,inputs));
  assert.equal([...root.matchAll(/role="tab"/g)].length,2);
  assert.match(root,/aria-selected="true" aria-controls="te-individual-panel"/);
  assert.match(root,/aria-selected="false" aria-controls="te-comparative-panel"/);
  assert.match(root,/id="te-comparative-panel" role="tabpanel" aria-labelledby="te-comparative-tab" tabindex="0" hidden=""/);
  assert.equal([...root.matchAll(/<select\b/g)].length,2);
  const html=renderToStaticMarkup(React.createElement(ComparativeTimeline,{projection}));
  assert.equal([...html.matchAll(/<select\b|<input\b/g)].length,0);
  assert.doesNotMatch(html,/ct-agent-timeline|ct-agent-header/);
  const matches=[...html.matchAll(/data-ct-lane="([^"]+)"/g)];
  assert.deepEqual(matches.map(x=>x[1]),['managed','self-hosted','emerging']);
  const starts=(s,re)=>[...s.matchAll(re)];
  const subset=(s,arr,i)=>s.slice(arr[i].index,arr[i+1]?.index??s.length);
  const esc=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  let mappingCount=0;
  for(let i=0;i<matches.length;i++){
   const lane=matches[i][1],body=subset(html,matches,i);
   const rows=projection.releases.filter(r=>r.agent.categoryId===lane);
   const quarterMatches=starts(body,/data-ct-quarter="([^"]+)"/g);
   assert.ok(quarterMatches.length);
   assert.doesNotMatch(body.slice(0,quarterMatches[0].index),/data-ct-agent=/);
   const expectedKeys=[];
   for(let y=Number(rows.at(-1).release.date.slice(0,4));y>=Number(rows[0].release.date.slice(0,4));y--)for(let q=4;q>=1;q--)expectedKeys.push(y+'-Q'+q);
   assert.deepEqual(quarterMatches.map(x=>x[1]),expectedKeys);
   for(let q=0;q<quarterMatches.length;q++){
    const key=quarterMatches[q][1],card=subset(body,quarterMatches,q);
    const qrows=rows.filter(r=>r.release.date.slice(0,4)+'-Q'+Math.ceil(Number(r.release.date.slice(5,7))/3)===key);
    const events=qrows.flatMap(r=>r.events);
    const groupMatches=starts(card,/data-ct-theme="([^"]+)" data-theme="[^"]+" data-ct-count="([^"]+)"/g);
    assert.deepEqual(groupMatches.map(m=>m[1]),inputs.capabilities.themes.map(t=>t.id));
    assert.doesNotMatch(card.slice(0,groupMatches[0].index),/data-ct-agent=/);
    for(let g=0;g<groupMatches.length;g++){
     const id=groupMatches[g][1],group=subset(card,groupMatches,g);
     const capIds=new Set(inputs.capabilities.capabilities.filter(c=>c.themeId===id).map(c=>c.id));
     const matches=events.filter(e=>[...e.direct,...e.inferred].some(m=>capIds.has(m.capabilityId)));
     assert.equal(groupMatches[g][2],qrows.length?String(matches.length):'unknown');
     const actual=[];
     const ag=starts(group,/data-ct-agent="([^"]+)"/g);
     assert.deepEqual(ag.map(m=>m[1]).sort(),[...new Set(matches.map(e=>e.agent.id))].sort());
     for(let a=0;a<ag.length;a++){
      const agent=ag[a][1],agentSection=subset(group,ag,a);
      const rel=starts(agentSection,/data-ct-release="([^"]+)"/g);
      for(let r=0;r<rel.length;r++){
       const release=rel[r][1],releaseSection=subset(agentSection,rel,r);
       const expectedRelease=qrows.find(row=>row.release.id===release&&row.agent.id===agent);
       assert.ok(expectedRelease,release);
       assert.ok(releaseSection.includes('href="'+esc(expectedRelease.release.url)+'"'));
       assert.ok(releaseSection.includes(esc(expectedRelease.release.title)));
       const cs=starts(releaseSection,/data-ct-change="([^"]+)"/g);
       for(let c=0;c<cs.length;c++){
        const change=cs[c][1],changeSection=subset(releaseSection,cs,c);
        const cp=starts(changeSection,/data-ct-capability="([^"]+)" data-relevance="([^"]+)"/g);
        actual.push(...cp.map(m=>[agent,release,change,m[1],m[2]].join('|')));
       }
      }
     }
     const expected=matches.flatMap(e=>[...e.direct,...e.inferred].filter(m=>capIds.has(m.capabilityId)).map(m=>[e.agent.id,e.release.id,e.change.id,m.capabilityId,m.relevance].join('|')));
     assert.deepEqual(actual.sort(),expected.sort(),lane+' '+key+' '+id);mappingCount+=actual.length;
    }
   }
  }
  assert.equal(mappingCount,358);
 }finally{await server.close()}
});
