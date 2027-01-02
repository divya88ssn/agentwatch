// Per-agent chronological release timeline over exact canonical history.
import React,{useMemo,useRef,useState} from 'react';
import type {EvolutionInputs,EvolutionChange,EvolutionRelease,EvolutionProjection,EvolutionQuarter,CanonicalAssociation,ComparativeQuarter,ComparativeAgent} from './technology-evolution';
import {buildEvolutionProjection,buildAgentTimeline,canonicalAssociations,buildComparativeTimeline} from './technology-evolution';
import type {Status,FeatureChange} from './types';
import {routeHash} from './atlas-routing';
import './technology-evolution.css';

const statuses:Record<Status,string>={released:'Released',prerelease:'Prerelease',beta:'Beta',announced:'Announced',planned:'Planned',withdrawn:'Withdrawn'};
const kinds:Record<FeatureChange['kind'],string>={added:'Addition',improved:'Improvement',fixed:'Fix',removed:'Removal',security:'Security change',other:'Other change'};
const analyses={analyzed:'Analyzed',partial:'Partially analyzed',no_material_changes:'No material changes identified',unavailable:'Analysis unavailable'};
const months=['Jan–Mar','Apr–Jun','Jul–Sep','Oct–Dec'];
function SourceLink({url,label='Official source'}:{url:string;label?:string}){
 return <a href={url} target="_blank" rel="noopener noreferrer">{label} ↗</a>;
}
function MappingGroup({group}:{group:CanonicalAssociation}){
 return <div className="te-mapped-group" data-theme={group.theme.id}>
  <span className="te-theme-name"><i className="te-dot" aria-hidden="true"/>{group.theme.name}</span>
  <div className="te-capability-chips">{group.capabilities.map(({capability,relevance})=><a key={capability.id} data-capability={capability.id} data-relevance={relevance} className={'te-capability '+(relevance==='inferred'?'te-inferred':'')} href={routeHash({view:'capability',id:capability.id})}>{capability.name}{relevance==='inferred'?' (inferred)':''}</a>)}</div>
 </div>;
}
function ChangeRow({event,projection}:{event:EvolutionChange;projection:EvolutionProjection}){
 const groups=canonicalAssociations(projection,event);
 return <article className="te-change" data-change-id={event.change.id}>
  <div className="te-change-heading"><h4>{event.change.title}</h4><span className="te-pill">{kinds[event.change.kind]}</span></div>
  <p>{event.change.summary}</p>
  {groups.length?<div className="te-mapped-groups">{groups.map(group=><MappingGroup key={group.theme.id} group={group}/>)}</div>:<p className="te-unmapped">No canonical capability mapping recorded</p>}
  <details className="te-evidence"><summary>Evidence and mapping rationale</summary><p>{event.change.evidenceNote}</p><ul>{[...event.direct,...event.inferred].map(m=><li key={m.capabilityId}>{projection.capabilityById.get(m.capabilityId)?.name} · {m.relevance}: {m.rationale}</li>)}</ul><SourceLink url={event.change.sourceUrl}/></details>
 </article>;
}
function ReleaseCard({row,projection}:{row:EvolutionRelease;projection:EvolutionProjection}){
 const r=row.release;
 return <article className="te-release" data-release-id={r.id}>
  <div className="te-release-header"><time dateTime={r.date}>{r.date}</time><span className={'te-pill '+(r.status==='released'?'te-released':'')}>{statuses[r.status]}</span><span className="te-analysis">{row.analysis?analyses[row.analysis.status]:'Not yet analyzed'}</span></div>
  <h3>{r.title}</h3>
  <p>{r.summary}</p>
  <div className="te-links"><SourceLink url={r.url}/><a href={routeHash({view:'agent',id:row.agent.id,releaseId:r.id})}>Release record →</a></div>
  {row.events.length?<div className="te-changes">{row.events.map(event=><ChangeRow key={event.change.id} event={event} projection={projection}/>)}</div>:<p className="te-empty-change">{row.analysis?.status==='no_material_changes'?'No material changes were identified in the recorded analysis.':'No analyzed changes recorded for this release. Capability categories cannot be assigned yet.'}</p>}
 </article>;
}
function Quarter({quarter,projection,initiallyOpen}:{quarter:EvolutionQuarter;projection:EvolutionProjection;initiallyOpen:boolean}){
 const [open,setOpen]=useState(initiallyOpen);
 return <details className="te-quarter" data-quarter={quarter.key} open={open} onToggle={e=>setOpen(e.currentTarget.open)}>
  <summary className="te-quarter-summary">
   <span className="te-quarter-label"><strong>Q{quarter.quarter} {quarter.year}</strong><span>{months[quarter.quarter-1]}</span></span>
   <span className="te-quarter-totals">{quarter.releases.length} releases · {quarter.changes} recorded changes</span>
   <span className="te-quarter-preview">{quarter.groups.filter(g=>g.changes>0).map(g=><span key={g.theme.id} data-theme={g.theme.id}><i className="te-dot" aria-hidden="true"/>{g.theme.name} · {g.changes}</span>)}{!quarter.groups.some(g=>g.changes>0)&&<span className="te-muted">No canonical mappings recorded</span>}</span>
  </summary>
  <div className="te-quarter-body">
   <div className="te-quarter-groups" aria-label="Categories and capabilities in this quarter">
    {quarter.groups.filter(g=>g.changes>0).map(g=><div key={g.theme.id} className="te-quarter-group" data-theme={g.theme.id}>
     <div className="te-theme-name"><i className="te-dot" aria-hidden="true"/>{g.theme.name} <span className="te-count">{g.changes}</span></div>
     <div className="te-quarter-capabilities">{g.capabilities.map(c=><span key={c.capability.id} className="te-capability" data-quarter-capability={c.capability.id}>{c.capability.name} · {c.direct+c.inferred}{c.inferred>0?' ('+c.inferred+' inferred)':''}</span>)}</div>
    </div>)}
    {!quarter.groups.some(g=>g.changes>0)&&<p className="te-muted">No canonical classifications recorded for this quarter.</p>}
   </div>
   {(quarter.withoutAnalysis>0||quarter.unmapped>0)&&<p className="te-coverage-note">{quarter.withoutAnalysis>0?quarter.withoutAnalysis+' releases without usable analysis. ':''}{quarter.unmapped>0?quarter.unmapped+' changes without a canonical mapping.':''}</p>}
   <div className="te-timeline">{quarter.releases.map(row=><ReleaseCard key={row.release.id} row={row} projection={projection}/>)}</div>
  </div>
 </details>;
}
// CT03: compact comparative view is purely a different projection of the
// existing historical evidence. It never changes the individual selection.
const shortTheme:Record<string,string>={continuity:'Context',automation:'Automation',research:'Research',execution:'Execution',governance:'Governance',experience:'Interface'};
const laneName:Record<string,string>={managed:'Managed', 'self-hosted':'Self-hosted',emerging:'Emerging'};
function ComparativeQuarterRow({q}:{q:ComparativeQuarter}){
 const r=q.record;
 const partial=r?.releases.filter(row=>row.analysis?.status==='partial').length??0;
 return <div className={'ct-quarter'+(r?'':' ct-gap')} data-ct-quarter={q.key}>
  <div className="ct-quarter-head"><strong>Q{q.quarter} {q.year}</strong><span>{r?r.releases.length+' releases · '+r.changes+' changes':'No release records'}</span></div>
  <div className="ct-count-grid" aria-label={'Six canonical category counts for Q'+q.quarter+' '+q.year}>
   {q.counts.map(c=><div key={c.theme.id} className="ct-count-cell" data-theme={c.theme.id} data-ct-count={c.changes===null?'unknown':c.changes} aria-label={c.theme.name+': '+(c.changes===null?'no recorded release history':c.changes+' mapped changes')} title={c.theme.name}>
    <span>{shortTheme[c.theme.id]??c.theme.name}</span><b>{c.changes===null?'—':c.changes}</b>
   </div>)}
  </div>
  {r&&(r.withoutAnalysis>0||partial>0||r.unmapped>0)&&<p className="ct-coverage">{r.withoutAnalysis>0?r.withoutAnalysis+' without analysis. ':''}{partial>0?partial+' partial. ':''}{r.unmapped>0?r.unmapped+' unmapped change(s).':''}</p>}
 </div>;
}
function ComparativeAgentCard({item}:{item:ComparativeAgent}){
 return <article className="ct-agent" data-ct-agent={item.agent.id}>
  <header className="ct-agent-header"><h3>{item.agent.name}</h3><span>{item.releaseCount} recorded releases · {item.changeCount} changes</span></header>
  {item.quarters.length?<div className="ct-agent-timeline">{item.quarters.map(q=><ComparativeQuarterRow key={q.key} q={q}/>)}</div>:<p className="ct-no-history">No recorded dated release history.</p>}
 </article>;
}
export function ComparativeTimeline({projection}:{projection:EvolutionProjection}){
 const lanes=useMemo(()=>buildComparativeTimeline(projection),[projection]);
 return <div className="ct-view" aria-label="Comparative release timeline">
  <div className="ct-intro"><h2>Comparative Timeline</h2><p>All 21 agents, grouped by market category. Each vertical agent timeline runs newest quarter first, with counts of mapped changes under the six canonical categories.</p></div>
  <div className="te-legend" aria-label="Six canonical capability categories">{projection.inputs.capabilities.themes.map(t=><span key={t.id} data-theme={t.id}><i className="te-dot" aria-hidden="true"/>{t.name}</span>)}</div>
  <p className="te-muted">Counts include direct and inferred historical mappings. A change may count in more than one group. 0 means no mapped changes in the recorded history; — means no dated release records for that quarter. Partial and missing analysis are not evidence of absence.</p>
  <div className="ct-lanes">{lanes.map(lane=><section className="ct-lane" key={lane.category.id} data-ct-lane={lane.category.id} aria-label={lane.category.name}>
   <div className="ct-lane-header"><h2>{laneName[lane.category.id]??lane.category.name}</h2><span>{lane.agents.length} agents</span></div>
   {lane.agents.map(item=><ComparativeAgentCard item={item} key={item.agent.id}/>)}
  </section>)}</div>
 </div>;
}
export function TechnologyEvolution(inputs:EvolutionInputs){
 const [tab,setTab]=useState<'individual'|'comparative'>('individual');
 const individualTab=useRef<HTMLButtonElement>(null),comparativeTab=useRef<HTMLButtonElement>(null);
 const switchByKey=(event:React.KeyboardEvent<HTMLButtonElement>)=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
  event.preventDefault();
  const next=event.key==='Home'?'individual':event.key==='End'?'comparative':tab==='individual'?'comparative':'individual';
  setTab(next);(next==='individual'?individualTab:comparativeTab).current?.focus();
 };
 const [category,setCategory]=useState('all');
 const [agentId,setAgentId]=useState(inputs.catalog.agents[0]?.id??'');
 const projection=useMemo(()=>{
  try{return {value:buildEvolutionProjection(inputs),error:null}}catch(e){return {value:null,error:e instanceof Error?e.message:'Could not join release records'}}
 },[inputs.catalog,inputs.releases,inputs.changes,inputs.mappings,inputs.capabilities]);
 const choices=inputs.catalog.agents.filter(a=>category==='all'||a.categoryId===category);
 const agent=choices.find(a=>a.id===agentId)??choices[0];
 const timeline=useMemo(()=>projection.value&&agent?buildAgentTimeline(projection.value,agent.id):[],[projection.value,agent?.id]);
 return <section className="te-view" aria-labelledby="te-title">
  <header className="te-hero"><p className="te-overline">TECHNOLOGY INTELLIGENCE</p><h1 id="te-title">Technology Evolution</h1><p>See how each agent evolved, release by release. Changes are classified using the six canonical capability categories.</p></header>
  <div className="te-tabs" role="tablist" aria-label="Technology Evolution views">
   <button ref={individualTab} id="te-individual-tab" type="button" role="tab" aria-selected={tab==='individual'} aria-controls="te-individual-panel" tabIndex={tab==='individual'?0:-1} onKeyDown={switchByKey} onClick={()=>setTab('individual')}>Individual Timeline</button>
   <button ref={comparativeTab} id="te-comparative-tab" type="button" role="tab" aria-selected={tab==='comparative'} aria-controls="te-comparative-panel" tabIndex={tab==='comparative'?0:-1} onKeyDown={switchByKey} onClick={()=>setTab('comparative')}>Comparative Timeline</button>
  </div>
  <div id="te-individual-panel" role="tabpanel" aria-labelledby="te-individual-tab" className="te-individual-panel" hidden={tab!=='individual'}>
  <div className="te-filters" aria-label="Choose agent">
   <label>Agent category<select aria-label="Evolution agent category" value={category} onChange={e=>{const selected=e.target.value;setCategory(selected);if(selected!=='all'&&agent?.categoryId!==selected)setAgentId(inputs.catalog.agents.find(a=>a.categoryId===selected)?.id??'')}}><option value="all">All categories</option>{inputs.catalog.categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
   <label>Agent<select aria-label="Evolution agent" value={agent?.id??''} onChange={e=>setAgentId(e.target.value)}>{choices.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
  </div>
  <div className="te-legend" aria-label="Six canonical capability categories">{inputs.capabilities.themes.map(t=><span key={t.id} data-theme={t.id}><i className="te-dot" aria-hidden="true"/>{t.name}</span>)}</div>
  <section aria-label="Chronological release timeline" className="te-release-history">
   <div className="te-history-heading"><h2>{agent?.name??'Agent'} · Release timeline</h2><span>{timeline.reduce((n,q)=>n+q.releases.length,0)} releases · {timeline.reduce((n,q)=>n+q.changes,0)} recorded changes</span></div>
   <p className="te-muted">Oldest to newest by recorded release date. Expand any quarter to inspect its capability groups and individual releases. Colors show historical mapping, not current support; inferred links are marked. A change can contribute to more than one category. Partial or missing analysis is not evidence of absence.</p>
   {!projection.value?<p role="alert">Historical joins could not be validated. {projection.error}</p>:timeline.length?<div className="te-quarters" key={agent?.id}>{timeline.map((q,i)=><Quarter key={q.key} quarter={q} projection={projection.value!} initiallyOpen={i===timeline.length-1}/>)}</div>:<p className="te-empty">No recorded dated release history for this agent. This is not evidence that no releases exist.</p>}
  </section>
  </div>
  <div id="te-comparative-panel" role="tabpanel" aria-labelledby="te-comparative-tab" hidden={tab!=='comparative'}>
   {tab==='comparative'&&(projection.value?<ComparativeTimeline projection={projection.value}/>:<p role="alert">Historical joins could not be validated. {projection.error}</p>)}
  </div>
 </section>;
}
