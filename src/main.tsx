import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import catalogData from '../data/catalog.json';
import datasetData from '../data/releases.json';
import changesData from '../data/changes.json';
import capabilitiesData from '../data/capabilities.json';
import workflowsData from '../data/workflows.json';
import mappingsData from '../data/mappings.json';
import type {Catalog,Dataset,Agent,Entry,Status,ChangesDataset,CapabilitiesDataset,WorkflowsDataset,MappingsDataset} from './types';
import {buildIntelligence,newest,coverageFor,assessCapability,assessWorkflow,groupChanges} from './intelligence';
import type {Evidence,Assessment,EvidenceState} from './intelligence';
import './styles.css';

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
type Route={view:'agent';id?:string;releaseId?:string}|{view:'capability';id?:string}|{view:'workflow';id?:string};
const encode=encodeURIComponent;
function fromHash():Route {
  try {
    const h=location.hash.slice(1);
    const [view,id='',part='',release='']=h.split('/').map(decodeURIComponent);
    if(view==='capability') return {view,id:index.capabilityById.has(id)?id:undefined};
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
function CoveragePanel({agentId}:{agentId:string}) {
  const c=coverageFor(index,agentId);
  return <div className="coverage-panel"><div><strong>{c.full}/{c.total}</strong><span> historical entries fully analyzed</span></div><div className="coverage-bar" role="img" aria-label={c.full+' fully analyzed, '+c.partial+' partial, '+c.unavailable+' unavailable, '+c.unanalyzed+' awaiting analysis'}>{c.total>0&&<><span className="full" style={{width:(100*c.full/c.total)+'%'}}/><span className="partial" style={{width:(100*c.partial/c.total)+'%'}}/><span className="unavailable" style={{width:(100*c.unavailable/c.total)+'%'}}/></>}</div><p>{c.partial} partial · {c.unavailable} unavailable · {c.unanalyzed} awaiting analysis</p>{!c.full&&!c.partial&&<p>Feature-level evidence is not yet established for this agent in the current snapshot.</p>}</div>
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
  return <><button className="back" onClick={()=>navigate({view:'agent'})}>← Market overview</button><div className="eyebrow">{catalog.categories.find(c=>c.id===agent.categoryId)?.name}</div><h2 className="detail-heading">{agent.name}</h2><p className="provider">{agent.provider} · Seed classification</p><p className="positioning">{agent.positioning}</p><CoveragePanel agentId={agent.id}/><AgentProfile agent={agent} navigate={navigate}/>
  <SectionHead title="Forward roadmap"><span>{planned.length} verified planned items</span></SectionHead>
  {planned.length?planned.map(e=><ReleaseCard key={e.id} entry={e} showAgent={false} navigate={navigate} target={e.id===releaseId}/>):<div className="notice">No verified public future roadmap recorded. This does not mean the provider has no plans.</div>}
  <SectionHead title="Release timeline"><label>Show <select value={filter} onChange={e=>setFilter(e.target.value as typeof filter)}><option value="all">All historical evidence</option>{Object.entries(statusLabel).filter(([value])=>value!=='planned').map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label></SectionHead>
  <div className="pills" aria-label="Filter release intelligence"><button aria-pressed={analysisFilter==='all'} onClick={()=>setAnalysisFilter('all')}>All analysis</button><button aria-pressed={analysisFilter==='classified'} onClick={()=>setAnalysisFilter('classified')}>With classified changes</button><button aria-pressed={analysisFilter==='awaiting'} onClick={()=>setAnalysisFilter('awaiting')}>Awaiting analysis</button></div>
  <div className="timeline">{filtered.map(e=><ReleaseCard key={e.id} entry={e} showAgent={false} navigate={navigate} target={e.id===releaseId}/>)}</div>
  {!filtered.length&&<div className="empty large"><b>No verified historical entries in this view.</b><p>{agent.sources.length?'Source registration does not guarantee historical coverage. A future refresh will add only dated, verified evidence.':'The product/source identity still requires verification.'}</p></div>}
  <SectionHead title="Official source registry"><span>{agent.sources.length} sources</span></SectionHead>{agent.sources.length?<div className="sources">{agent.sources.map(s=>{const c=dataset.coverage[s.id];return <div className="source" key={s.id}><div>{sourceLink(s.url,s.label+' ↗')}<p>{s.method==='github'?'Structured GitHub release API':'Research and source verification'}</p></div><div className="source-status"><span className={'badge '+(c?.status??'pending')}>{c?.status??'Registered'}</span><small>{c?'Attempt: '+dateLabel(c.checkedAt):'No monthly check recorded'}</small>{c&&<><small>{c.lastSuccessAt?'Last success: '+dateLabel(c.lastSuccessAt):'Last success: not recorded'}</small><small>{c.detail}</small></>}</div></div>})}</div>:<p className="empty">No official source registered; do not infer availability or roadmap.</p>}</>
}
function AgentOverview({setCategory,setQuery,navigate}:{setCategory:(s:string)=>void;setQuery:(s:string)=>void;navigate:(r:Route)=>void}) {
  const recentAnalyzed=newest(dataset.entries.filter(e=>e.status!=='planned'&&index.changesByRelease.has(e.id))).slice(0,4);
  const recentEntries=newest(dataset.entries.filter(e=>e.status!=='planned')).slice(0,4);
  return <><div className="eyebrow">MARKET OVERVIEW</div><h2 className="detail-heading">Latest evidence</h2><p className="positioning">Choose an agent to explore its source-backed release and capability history. Feature analysis is a pilot, not a complete market census.</p><div className="category-grid">{catalog.categories.map(c=><button key={c.id} className="category-tile" onClick={()=>{setCategory(c.id);setQuery('')}}><span>{catalog.agents.filter(a=>a.categoryId===c.id).length} AGENTS</span><b>{c.name}</b><small>{c.description}</small></button>)}</div><SectionHead title="Recently analyzed releases"><span>Newest first</span></SectionHead>{recentAnalyzed.length?recentAnalyzed.map(e=><ReleaseCard key={e.id} entry={e} showAgent navigate={navigate}/>):<p className="empty">No classified feature changes in the current snapshot.</p>}<SectionHead title="Recent recorded releases"><span>Newest first</span></SectionHead>{recentEntries.map(e=><ReleaseCard key={e.id} entry={e} showAgent navigate={navigate}/>)}</>
}
function CapabilityView({id,navigate}:{id?:string;navigate:(r:Route)=>void}) {
  const capability=id?index.capabilityById.get(id):undefined;
  const [agentFilter,setAgentFilter]=useState('all');
  useEffect(()=>setAgentFilter('all'),[id]);
  if(!capability)return <><div className="eyebrow">CAPABILITY ATLAS</div><h2 className="detail-heading">Explore agent capabilities</h2><p className="positioning">Shared themes connect specific feature changes across vendors. Select a capability to compare evidence and browse its evolution.</p><div className="atlas-grid">{capabilities.themes.map(t=><section className="atlas-card" key={t.id}><h3>{t.name}</h3><p>{t.description}</p>{(index.capabilitiesByTheme.get(t.id)??[]).map(c=><button className="atlas-link" key={c.id} onClick={()=>navigate({view:'capability',id:c.id})}><b>{c.name}</b><span>{index.evidenceByCapability.get(c.id)?.length??0} mappings →</span></button>)}</section>)}</div></>;
  const history=(index.evidenceByCapability.get(capability.id)??[]).filter(e=>agentFilter==='all'||e.release.agentId===agentFilter);
  const assessed=catalog.agents.filter(a=>agentFilter==='all'||a.id===agentFilter).map(agent=>({agent,assessment:assessCapability(index,agent.id,capability.id)})).sort((a,b)=>Number(b.assessment.history.length>0)-Number(a.assessment.history.length>0));
  const related=workflows.workflows.filter(w=>w.requiredCapabilityIds.includes(capability.id));
  return <><button className="back" onClick={()=>navigate({view:'capability'})}>← All capability themes</button><div className="eyebrow">{index.themeById.get(capability.themeId)?.name}</div><h2 className="detail-heading">{capability.name}</h2><p className="positioning">{capability.description}</p><div className="notice">Comparisons describe release-note evidence, not independent product tests. Not evidenced means unknown. Inferred or non-stable evidence and removals require additional verification.</div>
  <SectionHead title="Cross-agent comparison"><label>Filter agent <select value={agentFilter} onChange={e=>setAgentFilter(e.target.value)}><option value="all">All agents</option>{catalog.agents.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></label></SectionHead><p className="small-note">{assessed.filter(x=>x.assessment.state==='direct').length} directly evidenced · {assessed.filter(x=>x.assessment.state==='conditional').length} conditional · {assessed.filter(x=>x.assessment.state==='unknown').length} not evidenced</p>
  <div className="comparison-list">{assessed.map(({agent,assessment})=><section key={agent.id} className="compare-row"><button className="text-button agent-name" onClick={()=>navigate({view:'agent',id:agent.id})}>{agent.name} →</button><AssessmentSummary assessment={assessment} navigate={navigate}/></section>)}</div>
  <SectionHead title="Release evolution"><span>{history.length} mapped changes · newest first</span></SectionHead>{history.length?history.map(e=><EvidenceItem key={e.change.id+':'+e.mapping.capabilityId} evidence={e} navigate={navigate}/>):<p className="empty">No verified mappings for this capability yet.</p>}
  <SectionHead title="Related workflows"><span>Analytical associations</span></SectionHead><div className="mapping-list">{related.length?related.map(w=><button key={w.id} className="tag-button" onClick={()=>navigate({view:'workflow',id:w.id})}>{w.name} →</button>):<p className="small-note">No workflow requirement currently maps here.</p>}</div></>
}
function WorkflowView({id,navigate}:{id?:string;navigate:(r:Route)=>void}) {
  const workflow=id?index.workflowById.get(id):undefined;
  if(!workflow)return <><div className="eyebrow">WORKFLOW EXPLORER</div><h2 className="detail-heading">From capabilities to workflows</h2><p className="positioning">Explore the user outcomes these capability combinations may enable. Requirements are analyst-defined; they do not establish an end-to-end validated workflow.</p><div className="atlas-grid">{workflows.workflows.map(w=><button key={w.id} className="category-tile workflow-tile" onClick={()=>navigate({view:'workflow',id:w.id})}><span>{w.requiredCapabilityIds.length} REQUIRED CAPABILITIES</span><b>{w.name} →</b><small>{w.description}</small></button>)}</div></>;
  return <><button className="back" onClick={()=>navigate({view:'workflow'})}>← All workflows</button><div className="eyebrow">WORKFLOW EXPLORER</div><h2 className="detail-heading">{workflow.name}</h2><p className="positioning">{workflow.description}</p><div className="notice"><b>Analyst-defined workflow:</b> {workflow.limitations} No agent has been independently tested to execute this complete workflow. Requirement coverage only measures mapped evidence.</div><SectionHead title="Required capabilities"><span>{workflow.requiredCapabilityIds.length} prerequisites</span></SectionHead><div className="mapping-list">{workflow.requiredCapabilityIds.map(c=><button className="tag-button" key={c} onClick={()=>navigate({view:'capability',id:c})}>{index.capabilityById.get(c)?.name??c} →</button>)}</div>
  <SectionHead title="Compare workflow evidence"><span>Expand each agent for source traceability</span></SectionHead><div className="comparison-list">{catalog.agents.map(agent=>{const assessment=assessWorkflow(index,agent.id,workflow.id);return <details className="workflow-agent" key={agent.id}><summary><b>{agent.name}</b><span className="count-group"><span className="evidence-badge direct">{assessment.direct} direct</span><span className="evidence-badge conditional">{assessment.conditional} conditional</span><span className="evidence-badge unknown">{assessment.unknown} not evidenced</span></span></summary><div className="workflow-detail"><p className="small-note">These counts are not a readiness score or proof of feasibility.</p>{assessment.requirements.map(r=><section key={r.id} className="requirement"><button className="text-button" onClick={()=>navigate({view:'capability',id:r.id})}>{r.capability?.name??r.id} →</button><AssessmentSummary assessment={r.assessment} navigate={navigate}/></section>)}<button className="text-button" onClick={()=>navigate({view:'agent',id:agent.id})}>Open agent profile →</button></div></details>})}</div></>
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
    <header className="mast"><a href="#" className="brand" onClick={e=>{e.preventDefault();navigate({view:'agent'})}}><span className="mark" aria-hidden="true">AW</span><span>AgentWatch<small>PERSONAL AGENT INTELLIGENCE</small></span></a><div className="mast-status"><span className="dot"/> MONTHLY WATCH (PROPOSED) <span className="mobile-hide">/ PHASE 02</span></div></header>
    <section className="intro"><div className="eyebrow">MARKET WATCH / SEED {dateLabel(catalog.seedDate)}</div><h1>Follow the evolution<br/>of personal agents.</h1><p>Explore the market by agent, capability or workflow. Follow each finding back to official release evidence and distinguish future roadmap claims from released features.</p><div className="stats"><div><b>{catalog.agents.length}</b><span>Agents tracked</span></div><div><b>{sourceCount}</b><span>Official sources</span></div><div><b>{analyzed+partial}/{dataset.entries.length}</b><span>Entries analyzed (full or partial)</span></div><div><b>{changes.changes.length}</b><span>Individual changes</span></div></div><p className="asof">{dataset.lastRun?'Last collection attempt: '+dateLabel(dataset.lastRun):'Initial curated snapshot · monthly refresh not yet recorded'} · {coveredAgents}/{catalog.agents.length} agents have a source registered. {analyzed} fully analyzed, {partial} partially analyzed. Feature analysis and source coverage are not exhaustive.</p></section>
    <nav className="view-nav" aria-label="Intelligence views">{([{view:'agent',label:'Agent Explorer'},{view:'capability',label:'Capability Atlas'},{view:'workflow',label:'Workflow Explorer'}] as const).map(v=><button key={v.view} aria-current={route.view===v.view?'page':undefined} onClick={()=>navigate({view:v.view})}>{v.label}</button>)}</nav>
    <div className="workspace"><aside aria-label={route.view==='agent'?'Agent watchlist':route.view==='capability'?'Capability themes':'Workflows'}>
    {route.view==='agent'?<><div className="aside-title"><span>WATCHLIST</span><span>{matches.length} / {catalog.agents.length}</span></div><label htmlFor="search" className="sr">Search agents</label><input id="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search agent or company" type="search"/><div className="pills" aria-label="Filter by market category"><button aria-pressed={category==='all'} onClick={()=>setCategory('all')}>All</button>{catalog.categories.map(c=><button key={c.id} aria-pressed={category===c.id} onClick={()=>setCategory(c.id)}>{c.id==='self-hosted'?'Self-hosted':c.id==='managed'?'Managed':'Emerging'}</button>)}</div>{catalog.categories.map(c=>{const agents=matches.filter(a=>a.categoryId===c.id);return agents.length?<section className="group" key={c.id}><h2>{c.name}<span>{agents.length}</span></h2>{agents.map(a=><AgentRow key={a.id} agent={a} active={a.id===route.id} count={index.releaseByAgent.get(a.id)?.length??0} pick={id=>navigate({view:'agent',id})}/>)}</section>:null})}{!matches.length&&<p className="empty">No agents match this search.</p>}</>:route.view==='capability'?<><div className="aside-title"><span>CAPABILITY THEMES</span><span>{capabilities.capabilities.length}</span></div>{capabilities.themes.map(t=><section className="group" key={t.id}><h2>{t.name}</h2>{(index.capabilitiesByTheme.get(t.id)??[]).map(c=><button className={'sidebar-link '+(route.id===c.id?'active':'')} aria-current={route.id===c.id?'page':undefined} key={c.id} onClick={()=>navigate({view:'capability',id:c.id})}>{c.name}</button>)}</section>)}</>:<><div className="aside-title"><span>WORKFLOWS</span><span>{workflows.workflows.length}</span></div>{workflows.workflows.map(w=><button className={'sidebar-link '+(route.id===w.id?'active':'')} aria-current={route.id===w.id?'page':undefined} key={w.id} onClick={()=>navigate({view:'workflow',id:w.id})}>{w.name}</button>)}</>}
    </aside><main id="detail" tabIndex={-1}>{route.view==='agent'?(agent?<AgentDetail key={agent.id+':'+(route.releaseId??'')} agent={agent} route={route} navigate={navigate} filter={filter} setFilter={setFilter}/>:<AgentOverview setCategory={setCategory} setQuery={setQuery} navigate={navigate}/>):route.view==='capability'?<CapabilityView id={route.id} navigate={navigate}/>:<WorkflowView id={route.id} navigate={navigate}/>}</main></div>
    <footer>AgentWatch · Public-source research · <span>Seed roster is provisional. No inferred launch dates or roadmap claims. Workflow associations are analytical.</span></footer>
  </div>
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);
