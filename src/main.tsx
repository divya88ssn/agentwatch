/// <reference types="vite/client" />
import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import catalogData from '../data/catalog.json';
import datasetData from '../data/releases.json';
import changesData from '../data/changes.json';
import capabilitiesData from '../data/capabilities.json';
import workflowsData from '../data/workflows.json';
import mappingsData from '../data/mappings.json';
import type {Catalog,Dataset,Agent,Entry,Status,ChangesDataset,CapabilitiesDataset,WorkflowsDataset,MappingsDataset} from './types';
import {buildIntelligence,newest,coverageFor,assessCapability,groupChanges,workflowProofCounts} from './intelligence';
import type {Evidence,Assessment,EvidenceState} from './intelligence';
import './styles.css';
import {UseCaseRegistry} from './UseCaseRegistry';
import {CapabilityAtlas} from './CapabilityAtlas';
import taxonomyV2Data from '../data/capability-taxonomy-v2.json';
import assessmentData from '../data/capability-assessments.json';
import assessmentCoverageData from '../data/capability-assessment-coverage.json';
import type {TaxonomyV2} from './capability-profile';
import type {AssessmentDataset,CoverageDataset} from './capability-assessment-contract';
import workflowStepsData from '../data/workflow-steps.json';
import type {MarketCoverage,MarketObservation,WorkflowProof,WorkflowSteps} from './types';
// Missing only on the infrastructure branch. CI requires the integrated publication.
const coverageModules=import.meta.glob('../data/market-coverage.json',{eager:true,import:'default'});
const marketCoverage=(coverageModules['../data/market-coverage.json'] as MarketCoverage|undefined);
const marketByAgent=new Map((marketCoverage?.agents??[]).map(a=>[a.agentId,a]));
const workflowSteps=workflowStepsData as WorkflowSteps;

const catalog=catalogData as Catalog;
const dataset=datasetData as Dataset;
const changes=changesData as ChangesDataset;
const capabilities=capabilitiesData as CapabilitiesDataset;
const workflows=workflowsData as WorkflowsDataset;
const mappings=mappingsData as MappingsDataset;
const index=buildIntelligence(catalog,dataset,changes,capabilities,workflows,mappings);
const statusLabel:Record<Status,string>={released:'Released',prerelease:'Prerelease',beta:'Beta / preview',announced:'Announced',planned:'Planned',withdrawn:'Withdrawn'};
const analysisLabel={analyzed:'Analyzed',partial:'Partially analyzed',no_material_changes:'No material changes recorded',unavailable:'Source unavailable'};
const evidenceLabel:Record<EvidenceState,string>={direct:'Directly evidenced',conditional:'Conditional',unknown:'Not evidenced'};
const kindLabel={added:'Added',improved:'Improved',fixed:'Fixed',removed:'Removed',security:'Security',other:'Other'};
const dateLabel=(date:string)=>{const parsed=new Date(date);return Number.isNaN(parsed.getTime())?date:new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(parsed)};
type Route={view:'agent';id?:string;releaseId?:string}|{view:'capability';id?:string}|{view:'workflow';id?:string}|{view:'use-cases';id?:string};
const encode=encodeURIComponent;
function fromHash():Route {
  try {
    const h=location.hash.slice(1);
    const [view,id='',part='',release='']=h.split('/').map(decodeURIComponent);
    if(view==='capability') return {view,id:index.capabilityById.has(id)?id:undefined};
    if(view==='use-cases') return {view,id:index.agents.has(id)?id:undefined};
    if(view==='workflow') return {view,id:index.workflowById.has(id)?id:undefined};
    if(view==='agent'&&index.agents.has(id)) return {view,id,releaseId:part==='release'&&index.releaseById.get(release)?.agentId===id?release:undefined};
    if(index.agents.has(view)) return {view:'agent',id:view}; // Existing Phase 1 links
  }catch{/* Invalid fragment falls back to overview. */}
  return {view:'agent'};
}
function routeHash(route:Route) {
  if(route.view==='agent') return route.id?(route.releaseId?'#agent/'+encode(route.id)+'/release/'+encode(route.releaseId):'#'+encode(route.id)):'#';
  return '#'+route.view+(route.id?'/'+encode(route.id):'');
}
function sourceLink(url:string,label='Official source ↗'){return <a href={url} target="_blank" rel="noopener noreferrer">{label}</a>}
function EvidenceBadge({state}:{state:EvidenceState}) {return <span className={'evidence-badge '+state}>{evidenceLabel[state]}</span>}
function SectionHead({title,children}:{title:string;children?:React.ReactNode}){return <div className="section-head"><h3>{title}</h3>{children}</div>}
function CurrentEvidence({e,label}:{e:MarketObservation|WorkflowProof;label?:string}) {
  return <article className="evidence-item"><div className="release-meta"><span className={'evidence-badge '+(e.availability==='documented'?'direct':'conditional')}>{e.availability==='documented'?'Documented source evidence':'Conditional source evidence'}</span><small>Checked {dateLabel(e.checkedAt)} · not launch date</small></div>{label&&<h4>{label}</h4>}<p>{e.summary}</p><p className="small-note"><b>Source evidence:</b> {e.evidenceNote}</p>{sourceLink(e.sourceUrl)}</article>
}
function MarketProfile({agentId,navigate}:{agentId:string;navigate:(r:Route)=>void}) {
 const row=marketByAgent.get(agentId);
 if(!row)return <div className="notice">Market-wide source audit not yet published for this agent.</div>;
 return <><SectionHead title="Market-wide source assessment"><span>Checked {dateLabel(row.checkedAt)}</span></SectionHead>
 <div className="coverage-panel"><div className="release-meta"><span className="badge">{row.identityStatus} identity</span><span className="badge">{row.coverageStatus}</span></div><p>{row.summary}</p><p className="small-note">{row.limitations}</p><details><summary>{row.sourceChecks.length} checked source references</summary>{row.sourceChecks.map(s=><div className="source" key={s.url+s.checkedAt+s.status}><div>{sourceLink(s.url,s.url)}<p>{s.note}</p></div><div className="source-status"><span className="badge">{s.status}</span><small>{dateLabel(s.checkedAt)}</small></div></div>)}</details></div>
 <SectionHead title="Current documented capability observations"><span>{row.observations.length} observations</span></SectionHead>
 <p className="small-note">Official documentation checked at the stated date, independent of dated release history. Not a runtime test or full product census.</p>
 {row.observations.length?row.observations.map(e=><div key={e.id}><button className="tag-button" onClick={()=>navigate({view:'capability',id:e.capabilityId})}>{index.capabilityById.get(e.capabilityId)?.name??e.capabilityId} →</button><CurrentEvidence e={e} label={e.title}/></div>):<p className="empty">No documented observations established in this review. Unknown does not mean unsupported.</p>}</>
}
function CoveragePanel({agentId}:{agentId:string}) {
  const c=coverageFor(index,agentId);
  return <div className="coverage-panel"><div><strong>{c.full}/{c.total}</strong><span> historical entries fully analyzed</span></div><div className="coverage-bar" role="img" aria-label={c.full+' fully analyzed, '+c.partial+' partial, '+c.unavailable+' unavailable, '+c.unanalyzed+' awaiting analysis'}>{c.total>0&&<><span className="full" style={{width:(100*c.full/c.total)+'%'}}/><span className="partial" style={{width:(100*c.partial/c.total)+'%'}}/><span className="unavailable" style={{width:(100*c.unavailable/c.total)+'%'}}/></>}</div><p>{c.partial} partial · {c.unavailable} unavailable · {c.unanalyzed} awaiting analysis</p>{!c.full&&!c.partial&&<p>No historical release analysis established yet; current documentation may be shown separately.</p>}</div>
}
function EvidenceItem({evidence,navigate}:{evidence:Evidence;navigate:(route:Route)=>void}) {
  const {change,release,mapping}=evidence;
  return <article className="evidence-item"><div className="release-meta"><time dateTime={release.date}>{dateLabel(release.date)}</time><span className={'badge '+release.status}>{statusLabel[release.status]}</span><span className="badge">{kindLabel[change.kind]}</span><span className={'badge '+(mapping.relevance==='inferred'?'partial':'')}>{mapping.relevance==='direct'?'Direct mapping':'Inferred mapping'}</span></div><h4>{change.title}</h4><p>{change.summary}</p><p className="small-note"><b>Source evidence:</b> {change.evidenceNote}</p><p className="small-note"><b>Mapping rationale:</b> {mapping.rationale}</p>{index.analysesByRelease.get(release.id)&&<p className="small-note"><b>Release context:</b> {index.analysesByRelease.get(release.id)?.summary}</p>}<div className="inline-actions"><button className="text-button" onClick={()=>navigate({view:'agent',id:release.agentId,releaseId:release.id})}>{index.agents.get(release.agentId)?.name} · {release.version??release.title} →</button>{sourceLink(change.sourceUrl,'Official release ↗')}</div></article>
}
function AssessmentSummary({assessment,navigate}:{assessment:Assessment;navigate:(route:Route)=>void}) {
  const item=assessment.evidence;
  return <div className="assessment"><EvidenceBadge state={assessment.state}/><p>{assessment.reason}</p>{item&&<><p>{item.change.summary}</p>{index.analysesByRelease.get(item.release.id)&&<p><b>Release context:</b> {index.analysesByRelease.get(item.release.id)?.summary}</p>}<div className="inline-actions"><button className="text-button" onClick={()=>navigate({view:'agent',id:item.release.agentId,releaseId:item.release.id})}>{dateLabel(item.release.date)} · {item.release.version??item.release.title} · {item.change.title} →</button>{sourceLink(item.change.sourceUrl,'Source ↗')}</div></>}</div>
}
function ReleaseCard({entry,showAgent,navigate,target=false}:{entry:Entry;showAgent:boolean;navigate:(route:Route)=>void;target?:boolean}) {
  const analysis=index.analysesByRelease.get(entry.id);
  const groups=groupChanges(index,entry.id);
  const count=groups.reduce((n,g)=>n+g.changes.length,0);
  return <article className={'release '+(target?'target-release':'')} id={'release-'+entry.id} tabIndex={target?-1:undefined}><div className="release-meta"><time dateTime={entry.date}>{dateLabel(entry.date)}</time><span className={'badge '+entry.status}>{statusLabel[entry.status]}</span>{entry.version&&<span className="version">{entry.version}</span>}</div>
    {showAgent&&<button className="agent-link" onClick={()=>navigate({view:'agent',id:entry.agentId,releaseId:entry.id})}>{index.agents.get(entry.agentId)?.name} ↗</button>}
    <h4>{entry.title}</h4><p>{analysis?.summary??entry.summary}</p>
    <div className="inline-actions">{sourceLink(entry.url)}<small className="verified">Release checked {dateLabel(entry.checkedAt)}</small></div>
    <details className="release-expand" open={target?true:undefined}><summary><span>Release intelligence · {count} change{count===1?'':'s'}</span><span className={'badge '+(analysis?.status==='analyzed'?'checked':analysis?.status==='partial'?'partial':analysis?.status==='unavailable'?'failed':'pending')}>{analysis?analysisLabel[analysis.status]:'Awaiting analysis'}</span></summary>
    <div className="expand-body">{analysis?<p className="small-note">Analysis checked {dateLabel(analysis.checkedAt)} · {sourceLink(analysis.sourceUrl,'Analysis source ↗')}</p>:<p className="small-note">Release metadata is available, but substantive changes have not yet been classified from the source.</p>}
    {groups.map(group=><section className="change-group" key={group.name}><h5>{group.name}</h5>{group.changes.map(change=><div className="feature-change" key={change.id}><div className="release-meta"><span className="badge">{kindLabel[change.kind]}</span><strong>{change.title}</strong></div><p>{change.summary}</p><p className="small-note"><b>Evidence:</b> {change.evidenceNote} · {sourceLink(change.sourceUrl,'Official source ↗')}</p><div className="mapping-list">{(index.mappingByChange.get(change.id)??[]).map(mapping=><div key={mapping.capabilityId}><button className="tag-button" onClick={()=>navigate({view:'capability',id:mapping.capabilityId})}>{index.capabilityById.get(mapping.capabilityId)?.name} · {mapping.relevance}</button><p>{mapping.rationale}</p></div>)}</div></div>)}</section>)}
    {!count&&analysis&&<p className="small-note">No individual feature changes are recorded for this analysis. This is not a statement about unsupported capabilities.</p>}</div></details>
  </article>
}
function AgentRow({agent,active,count,pick}:{agent:Agent;active:boolean;count:number;pick:(id:string)=>void}){return <button className={'agent-row '+(active?'active':'')} onClick={()=>pick(agent.id)} aria-current={active?'page':undefined}><span className="avatar" aria-hidden="true">{agent.name.split(/\s+/).map(x=>x[0]).slice(0,2).join('').toUpperCase()}</span><span className="agent-label"><b>{agent.name}</b><small>{agent.provider}</small></span><span className="agent-count" title={count+' verified entries'}>{count||'—'}</span></button>}
function AgentProfile({agent,navigate}:{agent:Agent;navigate:(route:Route)=>void}) {
  const observed=capabilities.capabilities.map(c=>({capability:c,assessment:assessCapability(index,agent.id,c.id)})).filter(x=>x.assessment.history.length);
  return <><SectionHead title="Capability profile"><span>{observed.length}/{capabilities.capabilities.length} capabilities with mapped evidence</span></SectionHead>{observed.length?<div className="profile-grid">{observed.map(({capability,assessment})=><button className="profile-tile" key={capability.id} onClick={()=>navigate({view:'capability',id:capability.id})}><b>{capability.name}</b><EvidenceBadge state={assessment.state}/></button>)}</div>:<div className="notice">No capability mappings for this agent yet. This does not mean the agent lacks these capabilities.</div>}<p className="small-note">Labels summarize available release evidence, not tested availability. Unmapped capabilities remain unknown.</p></>
}
function AgentDetail({agent,route,navigate,filter,setFilter}:{agent:Agent;route:Route;navigate:(r:Route)=>void;filter:'all'|Status;setFilter:(f:'all'|Status)=>void}) {
  const entries=index.releaseByAgent.get(agent.id)??[];
  const planned=entries.filter(e=>e.status==='planned');
  const historical=entries.filter(e=>e.status!=='planned');
  const [analysisFilter,setAnalysisFilter]=useState<'all'|'classified'|'awaiting'>('all');
  const filtered=historical.filter(e=>(filter==='all'||e.status===filter)&&(analysisFilter==='all'||(analysisFilter==='classified'?index.changesByRelease.has(e.id):!index.analysesByRelease.has(e.id))));
  const releaseId=route.view==='agent'?route.releaseId:undefined;
  return <><button className="back" onClick={()=>navigate({view:'agent'})}>← Market overview</button><div className="eyebrow">{catalog.categories.find(c=>c.id===agent.categoryId)?.name}</div><h2 className="detail-heading">{agent.name}</h2><p className="provider">{agent.provider} · Catalog classification</p><p className="positioning">{agent.positioning}</p><button className="tag-button" onClick={()=>navigate({view:'use-cases',id:agent.id})}>Explore reported use cases →</button><CoveragePanel agentId={agent.id}/><MarketProfile agentId={agent.id} navigate={navigate}/><AgentProfile agent={agent} navigate={navigate}/>
  <SectionHead title="Forward roadmap"><span>{planned.length} verified planned items</span></SectionHead>
  {planned.length?planned.map(e=><ReleaseCard key={e.id} entry={e} showAgent={false} navigate={navigate} target={e.id===releaseId}/>):<div className="notice">No verified public future roadmap recorded. This does not mean the provider has no plans.</div>}
  <SectionHead title="Release timeline"><label>Show <select value={filter} onChange={e=>setFilter(e.target.value as typeof filter)}><option value="all">All historical evidence</option>{Object.entries(statusLabel).filter(([value])=>value!=='planned').map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label></SectionHead>
  <div className="pills" aria-label="Filter release intelligence"><button aria-pressed={analysisFilter==='all'} onClick={()=>setAnalysisFilter('all')}>All analysis</button><button aria-pressed={analysisFilter==='classified'} onClick={()=>setAnalysisFilter('classified')}>With classified changes</button><button aria-pressed={analysisFilter==='awaiting'} onClick={()=>setAnalysisFilter('awaiting')}>Awaiting analysis</button></div>
  <div className="timeline">{filtered.map(e=><ReleaseCard key={e.id} entry={e} showAgent={false} navigate={navigate} target={e.id===releaseId}/>)}</div>
  {!filtered.length&&<div className="empty large"><b>No verified historical entries in this view.</b><p>{agent.sources.length?'Source registration does not guarantee historical coverage. A future refresh will add only dated, verified evidence.':'The product/source identity still requires verification.'}</p></div>}
  <SectionHead title="Official source registry"><span>{agent.sources.length} sources</span></SectionHead>{agent.sources.length?<div className="sources">{agent.sources.map(s=>{const c=dataset.coverage[s.id];return <div className="source" key={s.id}><div>{sourceLink(s.url,s.label+' ↗')}<p>{s.method==='github'?'Structured GitHub release API':'Research and source verification'}</p></div><div className="source-status"><span className={'badge '+(c?.status??'pending')}>{c?.status??'Registered'}</span><small>{c?'Attempt: '+dateLabel(c.checkedAt):'No source check recorded'}</small>{c&&<><small>{c.lastSuccessAt?'Last success: '+dateLabel(c.lastSuccessAt):'Last success: not recorded'}</small><small>{c.detail}</small></>}</div></div>})}</div>:<p className="empty">No official source registered; do not infer availability or roadmap.</p>}</>
}
function AgentOverview({setCategory,setQuery,navigate}:{setCategory:(s:string)=>void;setQuery:(s:string)=>void;navigate:(r:Route)=>void}) {
  const recentAnalyzed=newest(dataset.entries.filter(e=>e.status!=='planned'&&index.changesByRelease.has(e.id))).slice(0,4);
  const recentEntries=newest(dataset.entries.filter(e=>e.status!=='planned')).slice(0,4);
  return <><div className="eyebrow">MARKET OVERVIEW</div><h2 className="detail-heading">Latest evidence</h2><p className="positioning">Choose an agent to explore its source-backed release and capability history. Market-wide source assessment is a bounded evidence baseline, not an exhaustive market census.</p><div className="category-grid">{catalog.categories.map(c=><button key={c.id} className="category-tile" onClick={()=>{setCategory(c.id);setQuery('')}}><span>{catalog.agents.filter(a=>a.categoryId===c.id).length} AGENTS</span><b>{c.name}</b><small>{c.description}</small></button>)}</div><SectionHead title="Newest releases with classified changes"><span>Newest first</span></SectionHead>{recentAnalyzed.length?recentAnalyzed.map(e=><ReleaseCard key={e.id} entry={e} showAgent navigate={navigate}/>):<p className="empty">No classified feature changes in the current snapshot.</p>}<SectionHead title="Recent recorded releases"><span>Newest first</span></SectionHead>{recentEntries.map(e=><ReleaseCard key={e.id} entry={e} showAgent navigate={navigate}/>)}</>
}
function CapabilityView({id,navigate}:{id?:string;navigate:(r:Route)=>void}) {
  const capability=id?index.capabilityById.get(id):undefined;
  const [agentFilter,setAgentFilter]=useState('all');
  useEffect(()=>setAgentFilter('all'),[id]);
  if(!capability)return <><div className="eyebrow">CAPABILITY ATLAS</div><h2 className="detail-heading">Explore agent capabilities</h2><p className="positioning">Shared themes connect specific feature changes across vendors. Select a capability to compare evidence and browse its evolution.</p><div className="atlas-grid">{capabilities.themes.map(t=><section className="atlas-card" key={t.id}><h3>{t.name}</h3><p>{t.description}</p>{(index.capabilitiesByTheme.get(t.id)??[]).map(c=><button className="atlas-link" key={c.id} onClick={()=>navigate({view:'capability',id:c.id})}><b>{c.name}</b><span>{index.evidenceByCapability.get(c.id)?.length??0} mappings →</span></button>)}</section>)}</div></>;
  const history=(index.evidenceByCapability.get(capability.id)??[]).filter(e=>agentFilter==='all'||e.release.agentId===agentFilter);
  const assessed=catalog.agents.filter(a=>agentFilter==='all'||a.id===agentFilter).map(agent=>({agent,assessment:assessCapability(index,agent.id,capability.id)})).sort((a,b)=>Number(b.assessment.history.length>0)-Number(a.assessment.history.length>0));
  const related=workflows.workflows.filter(w=>w.requiredCapabilityIds.includes(capability.id));
  return <><button className="back" onClick={()=>navigate({view:'capability'})}>← All capability themes</button><div className="eyebrow">{index.themeById.get(capability.themeId)?.name}</div><h2 className="detail-heading">{capability.name}</h2><p className="positioning">{capability.description}</p><div className="notice">Release-note evidence and current documentation are shown separately; neither is an independent product test. Not evidenced means unknown. Inferred or non-stable evidence and removals require additional verification.</div>
  <SectionHead title="Cross-agent release-evidence comparison"><label>Filter agent <select value={agentFilter} onChange={e=>setAgentFilter(e.target.value)}><option value="all">All agents</option>{catalog.agents.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></label></SectionHead><p className="small-note">{assessed.filter(x=>x.assessment.state==='direct').length} directly evidenced · {assessed.filter(x=>x.assessment.state==='conditional').length} conditional · {assessed.filter(x=>x.assessment.state==='unknown').length} not evidenced</p>
  <div className="comparison-list">{assessed.map(({agent,assessment})=><section key={agent.id} className="compare-row"><button className="text-button agent-name" onClick={()=>navigate({view:'agent',id:agent.id})}>{agent.name} →</button><AssessmentSummary assessment={assessment} navigate={navigate}/></section>)}</div>
  <SectionHead title="Current documented observations"><span>Checked-source evidence · not release history</span></SectionHead>
  {assessed.map(({agent})=>{const obs=(marketByAgent.get(agent.id)?.observations??[]).filter(e=>e.capabilityId===capability.id);return obs.length?<section key={agent.id}><button className="text-button" onClick={()=>navigate({view:'agent',id:agent.id})}>{agent.name} →</button>{obs.map(e=><CurrentEvidence key={e.id} e={e} label={e.title}/>)}</section>:null})}
  {!assessed.some(({agent})=>(marketByAgent.get(agent.id)?.observations??[]).some(e=>e.capabilityId===capability.id))&&<p className="empty">No current documentation observations for this capability in the selected scope.</p>}
  <SectionHead title="Release evolution"><span>{history.length} mapped changes · newest first</span></SectionHead>{history.length?history.map(e=><EvidenceItem key={e.change.id+':'+e.mapping.capabilityId} evidence={e} navigate={navigate}/>):<p className="empty">No verified mappings for this capability yet.</p>}
  <SectionHead title="Related workflows"><span>Analytical associations</span></SectionHead><div className="mapping-list">{related.length?related.map(w=><button key={w.id} className="tag-button" onClick={()=>navigate({view:'workflow',id:w.id})}>{w.name} →</button>):<p className="small-note">No workflow requirement currently maps here.</p>}</div></>
}
function WorkflowView({id,navigate}:{id?:string;navigate:(r:Route)=>void}) {
  const workflow=id?index.workflowById.get(id):undefined;
  if(!workflow)return <><div className="eyebrow">WORKFLOW EXPLORER</div><h2 className="detail-heading">From capabilities to workflows</h2><p className="positioning">Explore the user outcomes these capability combinations may enable. Requirements are analyst-defined; they do not establish an end-to-end validated workflow.</p><div className="atlas-grid">{workflows.workflows.map(w=><button key={w.id} className="category-tile workflow-tile" onClick={()=>navigate({view:'workflow',id:w.id})}><span>{w.requiredCapabilityIds.length} REQUIRED CAPABILITIES</span><b>{w.name} →</b><small>{w.description}</small></button>)}</div></>;
  return <><button className="back" onClick={()=>navigate({view:'workflow'})}>← All workflows</button><div className="eyebrow">WORKFLOW EXPLORER</div><h2 className="detail-heading">{workflow.name}</h2><p className="positioning">{workflow.description}</p><div className="notice"><b>Analyst-defined workflow:</b> {workflow.limitations} No agent has been independently tested to execute this complete workflow. Workflow-specific evidence is documented source evidence, not confirmed end-to-end feasibility or a successful run.</div><SectionHead title="Required capabilities"><span>{workflow.requiredCapabilityIds.length} prerequisites</span></SectionHead><div className="mapping-list">{workflow.requiredCapabilityIds.map(c=><button className="tag-button" key={c} onClick={()=>navigate({view:'capability',id:c})}>{index.capabilityById.get(c)?.name??c} →</button>)}</div>
  <SectionHead title="Workflow-specific acceptance criteria"><span>Evidence of individual steps, not execution tests</span></SectionHead>
  {workflowSteps.steps.filter(x=>x.workflowId===workflow.id).map(step=><section className="requirement" key={step.id}><h4>{step.label}</h4><p>{step.criterion}</p></section>)}
  <SectionHead title="Compare workflow-specific evidence"><span>Expand each agent for individual steps</span></SectionHead><div className="comparison-list">{catalog.agents.map(agent=>{const proofs=(marketByAgent.get(agent.id)?.workflowEvidence??[]).filter(e=>e.workflowId===workflow.id);const steps=workflowSteps.steps.filter(x=>x.workflowId===workflow.id);const counts=workflowProofCounts(steps,proofs);return <details className="workflow-agent" key={agent.id}><summary><b>{agent.name}</b><span className="count-group">{counts.documented} documented steps · {counts.conditional} conditional · {counts.unknown} unknown</span></summary><div className="workflow-detail">{steps.map(step=>{const records=proofs.filter(p=>p.stepId===step.id);return <section key={step.id} className="requirement"><h4>{step.label}</h4><p>{step.criterion}</p>{records.length?records.map(p=><CurrentEvidence key={p.id} e={p}/>):<p className="empty">Step not evidenced; execution or manual handoff unknown.</p>}</section>})}<button className="text-button" onClick={()=>navigate({view:'agent',id:agent.id})}>Open agent profile →</button></div></details>})}</div></>
}
function App(){
  const [route,setRoute]=useState<Route>(fromHash),[query,setQuery]=useState(''),[category,setCategory]=useState('all'),[filter,setFilter]=useState<'all'|Status>('all');
  const focusRoute=(next:Route)=>requestAnimationFrame(()=>{const target=next.view==='agent'&&next.releaseId?document.getElementById('release-'+next.releaseId):document.getElementById('detail');target?.focus({preventScroll:true});if(next.view==='agent'&&next.releaseId||window.matchMedia('(max-width: 850px)').matches)target?.scrollIntoView({block:'start',behavior:'auto'})});
  useEffect(()=>{const initial=fromHash();if(initial.view==='agent'&&initial.releaseId)focusRoute(initial);const handle=()=>{const next=fromHash();setRoute(next);setFilter('all');focusRoute(next)};window.addEventListener('hashchange',handle);return()=>window.removeEventListener('hashchange',handle)},[]);
  const navigate=(next:Route)=>{setRoute(next);setFilter('all');if(location.hash!==routeHash(next))location.hash=routeHash(next);focusRoute(next)};
  const matches=catalog.agents.filter(a=>(category==='all'||a.categoryId===category)&&[a.name,a.provider,a.positioning].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  const agent=route.view==='agent'&&route.id?index.agents.get(route.id):undefined;
  const sourceCount=catalog.agents.reduce((n,a)=>n+a.sources.length,0);
  const coveredAgents=catalog.agents.filter(a=>a.sources.length>0).length;
  const analyzed=changes.releaseAnalyses.filter(a=>a.status==='analyzed'||a.status==='no_material_changes').length;
  const partial=changes.releaseAnalyses.filter(a=>a.status==='partial').length;
  return <div className="shell">
    <header className="mast"><a href="#" className="brand" onClick={e=>{e.preventDefault();navigate({view:'agent'})}}><span className="mark" aria-hidden="true">AW</span><span>AgentWatch<small>PERSONAL AGENT INTELLIGENCE</small></span></a><div className="mast-status"><span className="dot"/> WEEKLY SOURCE AUDIT <span className="mobile-hide">/ PHASE 02</span></div></header>
    <section className="intro"><div className="eyebrow">MARKET WATCH / SEED {dateLabel(catalog.seedDate)}</div><h1>Follow the evolution<br/>of personal agents.</h1><p>Explore the market by agent, capability, workflow or use case. Distinguish official release evidence from reported usage and future roadmap claims.</p><div className="stats"><div><b>{catalog.agents.length}</b><span>Agents tracked</span></div><div><b>{sourceCount}</b><span>Official sources</span></div><div><b>{analyzed+partial}/{dataset.entries.length}</b><span>Entries analyzed (full or partial)</span></div><div><b>{changes.changes.length}</b><span>Individual changes</span></div></div><p className="asof">{dataset.lastRun?'Last collection attempt: '+dateLabel(dataset.lastRun):'Initial curated snapshot · scheduled source audit not yet recorded'} · {marketCoverage?.agents.length??0}/{catalog.agents.length} agents have market audit records; {coveredAgents}/{catalog.agents.length} have a registered source. {analyzed} fully analyzed, {partial} partially analyzed. Feature analysis and source coverage are not exhaustive.</p></section>
    <nav className="view-nav" aria-label="Intelligence views">{([{view:'agent',label:'Agent Explorer'},{view:'capability',label:'Capability Atlas'},{view:'workflow',label:'Workflow Explorer'},{view:'use-cases',label:'Use-case Registry'}] as const).map(v=><button key={v.view} aria-current={route.view===v.view?'page':undefined} onClick={()=>navigate({view:v.view})}>{v.label}</button>)}</nav>
    <div className="workspace"><aside aria-label={route.view==='agent'?'Agent watchlist':route.view==='capability'?'Capability themes':route.view==='use-cases'?'Use-case registry':'Workflows'}>
    {route.view==='agent'?<><div className="aside-title"><span>WATCHLIST</span><span>{matches.length} / {catalog.agents.length}</span></div><label htmlFor="search" className="sr">Search agents</label><input id="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search agent or company" type="search"/><div className="pills" aria-label="Filter by market category"><button aria-pressed={category==='all'} onClick={()=>setCategory('all')}>All</button>{catalog.categories.map(c=><button key={c.id} aria-pressed={category===c.id} onClick={()=>setCategory(c.id)}>{c.id==='self-hosted'?'Self-hosted':c.id==='managed'?'Managed':'Emerging'}</button>)}</div>{catalog.categories.map(c=>{const agents=matches.filter(a=>a.categoryId===c.id);return agents.length?<section className="group" key={c.id}><h2>{c.name}<span>{agents.length}</span></h2>{agents.map(a=><AgentRow key={a.id} agent={a} active={a.id===route.id} count={index.releaseByAgent.get(a.id)?.length??0} pick={id=>navigate({view:'agent',id})}/>)}</section>:null})}{!matches.length&&<p className="empty">No agents match this search.</p>}</>:route.view==='capability'?<><div className="aside-title"><span>HISTORICAL CAPABILITY THEMES</span><span>{capabilities.capabilities.length}</span></div>{capabilities.themes.map(t=><section className="group" key={t.id}><h2>{t.name}</h2>{(index.capabilitiesByTheme.get(t.id)??[]).map(c=><button className={'sidebar-link '+(route.id===c.id?'active':'')} aria-current={route.id===c.id?'page':undefined} key={c.id} onClick={()=>navigate({view:'capability',id:c.id})}>{c.name}</button>)}</section>)}</>:route.view==='use-cases'?<><div className="aside-title"><span>USE-CASE REGISTRY</span></div><p className="small-note">Browse attributed public reports and documented examples. Use the category, agent, evidence and domain filters to explore the seed.</p><button className="sidebar-link" onClick={()=>navigate({view:'use-cases'})}>All agent use cases</button><p className="small-note">Official release and capability evidence remains separate.</p></>:<><div className="aside-title"><span>WORKFLOWS</span><span>{workflows.workflows.length}</span></div>{workflows.workflows.map(w=><button className={'sidebar-link '+(route.id===w.id?'active':'')} aria-current={route.id===w.id?'page':undefined} key={w.id} onClick={()=>navigate({view:'workflow',id:w.id})}>{w.name}</button>)}</>}
    </aside><main id="detail" tabIndex={-1}>{route.view==='agent'?(agent?<AgentDetail key={agent.id+':'+(route.releaseId??'')} agent={agent} route={route} navigate={navigate} filter={filter} setFilter={setFilter}/>:<AgentOverview setCategory={setCategory} setQuery={setQuery} navigate={navigate}/>):route.view==='capability'?(route.id?<CapabilityView id={route.id} navigate={navigate}/>:<CapabilityAtlas catalog={catalog} legacy={capabilities} taxonomy={taxonomyV2Data as TaxonomyV2} records={(assessmentData as AssessmentDataset).records} coverage={(assessmentCoverageData as CoverageDataset).cells} evidenceContext={{catalog,legacy:capabilities,taxonomy:taxonomyV2Data as TaxonomyV2,releases:dataset,changes,mappings,market:marketCoverage??{schemaVersion:1,assessedAt:"",agents:[]}}} openHistorical={id=>navigate({view:'capability',id})}/>):route.view==='use-cases'?<UseCaseRegistry catalog={catalog} id={route.id} selectAgent={id=>navigate({view:'use-cases',id})} openAgent={id=>navigate({view:'agent',id})}/>:<WorkflowView id={route.id} navigate={navigate}/>}</main></div>
    <footer>AgentWatch · Public-source research · <span>Seed roster is provisional. No inferred launch dates or roadmap claims. Workflow associations are analytical.</span></footer>
  </div>
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);
