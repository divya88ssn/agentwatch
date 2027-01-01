// TE05/TE06: interpret documented changes over time, without inferring adoption
// or first-ever capability launches. Existing canonical history stays authoritative.
import React,{useEffect,useMemo,useState} from 'react';
import type {EvolutionInputs,EvolutionFilter,EvolutionChange,EvolutionRelease,EvolutionDataset,ResolvedMilestone,EvolutionProjection} from './technology-evolution';
import {buildEvolutionProjection,emptyEvolutionFilter,evolutionCoverage,evolutionFingerprint,resolveEvolutionMilestones,selectEvolution} from './technology-evolution';
import type {Status,FeatureChange} from './types';
import {routeHash} from './atlas-routing';
import rawMilestones from '../data/technology-evolution.json';
import './technology-evolution.css';

const milestoneData=rawMilestones as EvolutionDataset;
const releaseLabel:Record<Status,string>={released:'Released',prerelease:'Prerelease',beta:'Beta',announced:'Announced',planned:'Planned',withdrawn:'Withdrawn'};
const kindLabel:Record<FeatureChange['kind'],string>={added:'Addition',improved:'Expansion / improvement',fixed:'Fix',removed:'Removal',security:'Security change',other:'Other change'};
const analysisLabel={analyzed:'Analyzed',partial:'Partially analyzed',no_material_changes:'No material changes identified',unavailable:'Analysis unavailable'};
const outcomeChoices=[
 ['scheduled-tasks','Work that starts on a schedule'],
 ['human-approval','Control what agents may do'],
 ['persistent-memory','Carry context between conversations'],
 ['coding-delegation','Delegate and steer software work'],
 ['session-context','Continue and redirect ongoing work'],
 ['file-access','Work with files and notes']
] as const;
function ReleaseLink({row}:{row:EvolutionRelease|EvolutionChange}){
 return <a href={routeHash({view:'agent',id:row.agent.id,releaseId:row.release.id})}>Open release record →</a>;
}
function ExternalSource({url,label='Original source'}:{url:string;label?:string}){
 return <a href={url} target="_blank" rel="noopener noreferrer">{label} ↗</a>;
}
function ChangeEvidence({event,projection}:{event:EvolutionChange;projection:EvolutionProjection}){
 return <div className="te-evidence-body">
  <p><strong>Historical change:</strong> {event.change.title} · {kindLabel[event.change.kind]}</p>
  <p>{event.change.summary}</p>
  <p><strong>Recorded evidence:</strong> {event.change.evidenceNote}</p>
  <p><strong>Parent release:</strong> {event.release.title} · {releaseLabel[event.release.status]} · {event.release.date}</p>
  <p><strong>Release analysis:</strong> {analysisLabel[event.analysis.status]} · checked {event.analysis.checkedAt}</p>
  {event.direct.length+event.inferred.length?<ul className="te-mapping">{[...event.direct,...event.inferred].map(m=><li key={m.capabilityId}><strong>{projection.capabilityById.get(m.capabilityId)?.name}</strong> · {m.relevance==='direct'?'Direct historical mapping':'Inferred association only'}. {m.rationale} <a href={routeHash({view:'capability',id:m.capabilityId})}>Canonical capability →</a></li>)}</ul>:<p>No historical capability mapping recorded for this change.</p>}
  <div className="te-links"><ReleaseLink row={event}/><ExternalSource url={event.change.sourceUrl}/></div>
  <small>Change ID: <code>{event.change.id}</code></small>
 </div>
}
function MilestoneCard({m,projection}:{m:ResolvedMilestone;projection:EvolutionProjection}){
 return <article className="te-card" data-evolution-milestone={m.id} data-change-id={m.changeId}>
  <div className="te-card-kicker"><time dateTime={m.event.release.date}>{m.event.release.date}</time><span>{m.event.agent.name}</span><span className="te-pill">{kindLabel[m.event.change.kind]}</span></div>
  <h3>{m.headline}</h3>
  <p className="te-behavior">{m.enabledBehavior}</p>
  <p><strong>What this enables:</strong> {m.practicalSignificance}</p>
  <p className="te-limit"><strong>Scope:</strong> {m.limitations}</p>
  <details><summary>Inspect source and historical mapping</summary><ChangeEvidence event={m.event} projection={projection}/></details>
 </article>;
}
function InventoryRow({row,eventIds,projection}:{row:EvolutionRelease;eventIds:Set<string>;projection:EvolutionProjection}){
 const matching=row.events.filter(e=>eventIds.has(e.change.id));
 return <details className="te-release-row" data-release-id={row.release.id}>
  <summary><span><time dateTime={row.release.date}>{row.release.date}</time> · <strong>{row.agent.name}</strong> · {row.release.title}</span><span className="te-release-meta">{releaseLabel[row.release.status]} parent release · {matching.length} matching changes</span></summary>
  <div className="te-evidence-body">
   <p>{row.release.summary}</p>
   <p><strong>Analysis:</strong> {row.analysis?analysisLabel[row.analysis.status]:'Not analyzed in the existing change dataset'}{row.analysis?' · checked '+row.analysis.checkedAt:''}. {row.analysis?.summary}</p>
   {!matching.length&&<p className="te-limit">No matching analyzed changes here. This is not evidence that no capability changed.</p>}
   <div className="te-links"><ReleaseLink row={row}/><ExternalSource url={row.release.url}/></div>
   {matching.map(e=><details className="te-inventory-change" key={e.change.id} data-inventory-change={e.change.id}><summary>{kindLabel[e.change.kind]} · {e.change.title} {e.direct.length===0?(e.inferred.length?' · inferred links only':' · unmapped'):''}</summary><ChangeEvidence event={e} projection={projection}/></details>)}
  </div>
 </details>;
}
function PageControls({page,setPage,total,size,label}:{page:number;setPage:(n:number)=>void;total:number;size:number;label:string}){
 if(total<=size)return null;
 const pages=Math.ceil(total/size);
 return <div className="te-pager" aria-label={label+' pagination'}><button disabled={page===0} onClick={()=>setPage(page-1)}>Previous</button><span aria-live="polite">{page*size+1}–{Math.min((page+1)*size,total)} of {total}</span><button disabled={page>=pages-1} onClick={()=>setPage(page+1)}>Next</button></div>;
}

export function TechnologyEvolution(inputs:EvolutionInputs){
 const [filter,setFilter]=useState<EvolutionFilter>(emptyEvolutionFilter);
 const [order,setOrder]=useState<'earliest'|'latest'>('earliest');
 const [milestonePage,setMilestonePage]=useState(0);
 const [releasePage,setReleasePage]=useState(0);
 const [snapshot,setSnapshot]=useState<{fingerprint:string|null;status:'loading'|'checked';projection:EvolutionProjection|null}>({fingerprint:null,status:'loading',projection:null});
 const projection=useMemo(()=>{
  try{return {value:buildEvolutionProjection(inputs),error:null}}catch(e){return {value:null,error:e instanceof Error?e.message:'Could not join release records'}}
 },[inputs.catalog,inputs.releases,inputs.changes,inputs.mappings,inputs.capabilities]);
 useEffect(()=>{
  let active=true;
  setSnapshot({fingerprint:null,status:'loading',projection:projection.value});
  evolutionFingerprint(inputs).then(fingerprint=>{if(active)setSnapshot({fingerprint,status:'checked',projection:projection.value})});
  return()=>{active=false};
 },[projection.value]);
 const snapshotReady=snapshot.status==='checked'&&snapshot.projection===projection.value;
 const milestones=useMemo(()=>{
  if(!projection.value||!snapshotReady)return {value:[] as ResolvedMilestone[],error:null};
  try{return {value:resolveEvolutionMilestones(milestoneData,projection.value,snapshot.fingerprint),error:null}}
  catch(e){return {value:[] as ResolvedMilestone[],error:e instanceof Error?e.message:'Semantic review required'}}
 },[projection.value,snapshot,snapshotReady]);
 const changeFilter=(patch:Partial<EvolutionFilter>)=>{setFilter(f=>({...f,...patch}));setMilestonePage(0);setReleasePage(0)};
 const reset=()=>{setFilter(emptyEvolutionFilter);setOrder('earliest');setMilestonePage(0);setReleasePage(0)};
 if(!projection.value)return <section className="te-view"><h1>Technology Evolution</h1><p role="alert">Historical joins could not be validated. {projection.error}</p></section>;
 const p=projection.value;
 const selected=selectEvolution(p,filter);
 const events=new Set(selected.events.map(e=>e.change.id));
 const stories=milestones.value.filter(m=>events.has(m.changeId));
 const orderedStories=order==='earliest'?stories:[...stories].reverse();
 const orderedReleases=order==='earliest'?selected.releases:[...selected.releases].reverse();
 const coverage=evolutionCoverage(p);
 const agentChoices=inputs.catalog.agents.filter(a=>filter.categoryId==='all'||a.categoryId===filter.categoryId);
 return <section className="te-view" aria-labelledby="te-title">
  <div className="te-hero">
   <p className="te-overline">INTELLIGENCE · 3B.3</p>
   <h1 id="te-title">Technology Evolution</h1>
   <p>Follow how agents’ documented abilities have changed over time: what was added, how it works differently, and what it enables.</p>
   <p className="te-limit">Dates are recorded release-note dates, not first-ever launch dates. A released package can include preview features; historical changes do not establish current support or actual adoption.</p>
  </div>
  <section className="te-choose" aria-label="Outcome and agent filters">
   <h2>Choose a question to explore</h2>
   <div className="te-outcome-buttons">{outcomeChoices.map(([id,label])=><button key={id} aria-pressed={filter.capabilityId===id} onClick={()=>changeFilter({capabilityId:filter.capabilityId===id?'all':id})}>{label}</button>)}</div>
   <div className="te-featured"><div><strong>Example journey: scheduling with Hermes</strong><p>Compare dated changes to setup, continuity and approval.</p></div><button onClick={()=>{setFilter({...emptyEvolutionFilter,agentId:'hermes',categoryId:'self-hosted',capabilityId:'scheduled-tasks'});setOrder('earliest');setMilestonePage(0);setReleasePage(0)}}>Explore Hermes journey</button></div>
   <div className="te-filters">
    <label>Agent category<select aria-label="Evolution agent category" value={filter.categoryId} onChange={e=>changeFilter({categoryId:e.target.value,agentId:'all'})}><option value="all">All categories</option>{inputs.catalog.categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
    <label>Agent<select aria-label="Evolution agent" value={filter.agentId} onChange={e=>changeFilter({agentId:e.target.value})}><option value="all">All selected agents</option>{agentChoices.map(a=><option value={a.id} key={a.id}>{a.name}</option>)}</select></label>
    <label>Historical capability<select aria-label="Evolution capability" value={filter.capabilityId} onChange={e=>changeFilter({capabilityId:e.target.value})}><option value="all">All canonical capabilities</option>{inputs.capabilities.capabilities.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
    <label>Timeline order<select aria-label="Evolution timeline order" value={order} onChange={e=>{setOrder(e.target.value as typeof order);setMilestonePage(0);setReleasePage(0)}}><option value="earliest">Earliest first</option><option value="latest">Latest first</option></select></label>
   </div>
   <div className="te-advanced-title"><details className="te-advanced"><summary>Time range, change type and historical status</summary><div className="te-filters">
    <label>From (inclusive)<input type="date" aria-label="Evolution from date" value={filter.from} onChange={e=>changeFilter({from:e.target.value})}/></label>
    <label>To (inclusive)<input type="date" aria-label="Evolution to date" value={filter.to} onChange={e=>changeFilter({to:e.target.value})}/></label>
    <label>Parent release status<select aria-label="Evolution parent release status" value={filter.status} onChange={e=>changeFilter({status:e.target.value as EvolutionFilter['status']})}><option value="all">All statuses</option>{Object.entries(releaseLabel).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
    <label>Change type<select aria-label="Evolution change type" value={filter.kind} onChange={e=>changeFilter({kind:e.target.value as EvolutionFilter['kind']})}><option value="all">All changes</option>{Object.entries(kindLabel).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
    <label className="te-checkbox"><input type="checkbox" checked={filter.includeInferred} onChange={e=>changeFilter({includeInferred:e.target.checked})}/> Include inferred historical capability associations in inventory filters</label>
   </div></details><button onClick={reset}>Reset filters</button></div>
  </section>
  {selected.error&&<p role="alert" className="te-limit">{selected.error}</p>}
  <section aria-labelledby="te-stories">
   <div className="te-section-title"><h2 id="te-stories">What changed for the user?</h2><span>{!snapshotReady?'Checking narrative snapshot…':milestones.error?'Narrative withheld':stories.length+' selected milestones'}</span></div>
   <p className="te-muted">Selected, source-linked interpretations of additions and improvements, not an exhaustive timeline. Each mechanism is described within the named product and scope.</p>
   {!snapshotReady?<p role="status">Checking historical evidence before showing interpretations…</p>:milestones.error?<p role="status" className="te-limit">Reviewed interpretations are withheld because the snapshot cannot be verified or requires renewed review. The historical inventory below still uses the current records.</p>:stories.length?<>
   <div className="te-timeline">{orderedStories.slice(milestonePage*8,(milestonePage+1)*8).map(m=><MilestoneCard key={m.id} m={m} projection={p}/>)}</div>
   <PageControls label="Milestone" page={milestonePage} setPage={setMilestonePage} size={8} total={stories.length}/>
   </>:<p className="te-empty">No curated milestone matches this selection. Explore the recorded releases and changes below; missing narrative is not evidence of absence.</p>}
  </section>
  <section className="te-inventory" aria-labelledby="te-inventory-title">
   <div className="te-section-title"><h2 id="te-inventory-title">Historical record inventory</h2><span>{selected.releases.length} releases · {selected.events.length} distinct changes</span></div>
   <p className="te-muted">All recorded releases and their matching analyzed changes, including partial analysis, preview, fixes, removals, inferred and unmapped entries. A capability or kind filter shows only releases with matching recorded changes. The same change appears once even when multiple capabilities are mapped.</p>
   {orderedReleases.length?<><div>{orderedReleases.slice(releasePage*20,(releasePage+1)*20).map(row=><InventoryRow key={row.release.id} row={row} eventIds={events} projection={p}/>)}</div><PageControls label="Release inventory" page={releasePage} setPage={setReleasePage} size={20} total={orderedReleases.length}/></>:<p className="te-empty">No historical records match these filters. This does not establish that a vendor did not introduce a capability.</p>}
  </section>
  <details className="te-coverage"><summary>Understand history coverage across all {coverage.length} agents</summary><p className="te-muted">Coverage refers to existing repository records only, regardless of current filters. Reviewed interpretations are a smaller selection. No history or no analysis does not mean no releases or capability.</p><div className="te-table-scroll"><table><thead><tr><th>Agent</th><th>Recorded releases</th><th>Analyzed</th><th>Partial</th><th>No usable analysis</th><th>No material changes identified</th><th>Recorded changes</th><th>Direct mapping present</th></tr></thead><tbody>{coverage.map(x=><tr key={x.agent.id} data-evolution-coverage-agent={x.agent.id}><th>{x.agent.name}</th><td>{x.releases||'No recorded history'}</td><td>{x.analyzed}</td><td>{x.partial}</td><td>{x.notAnalyzed}</td><td>{x.otherReviewed}</td><td>{x.changes}</td><td>{x.directChanges}</td></tr>)}</tbody></table></div></details>
 </section>;
}
