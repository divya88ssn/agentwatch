import React,{useEffect,useMemo,useRef,useState} from 'react';
import type {Catalog,CapabilitiesDataset} from './types';
import type {TaxonomyV2} from './capability-profile';
import type {AssessmentRecord,CoverageCell,ImplementationMode} from './capability-assessment-contract';
import {IMPLEMENTATION_MODES,EVIDENCE_STATES,LIFECYCLES} from './capability-assessment-contract';
import type {EvidenceDetailContext,RecordEvidenceDetail} from './capability-evidence-detail';
import type {CapabilityAssessment} from './capability-assessment';
import {atlasHash} from './atlas-routing';
import type {AtlasRoute,AtlasDetailRoute,AtlasOrigin} from './atlas-routing';
import {CapabilityPathDetail} from './CapabilityPathDetail';
import {summarizeCanonicalProfileModes} from './capability-mode-distribution';
import {canonicalProfile,canonicalTargets,domainTargets,reconcileExplicitAgentFilters,agentRouteForFilter,defaultAtlasFilters,displayModeCounts,evaluateAtlasCell,presentAssessment,resolveAtlasPathRecords,scopeSelection,selectedComparisonAgents,visibleAgents,targetKey,modeLabel,evidenceLabel,lifecycleLabel,statusLabel} from './capability-atlas-view';
import type {AtlasCell,AtlasFilters,AtlasTarget,PathDisplay} from './capability-atlas-view';
import './capability-atlas.css';
type Props={route:AtlasRoute;navigateAtlas:(route:AtlasRoute)=>void;catalog:Catalog;legacy:CapabilitiesDataset;taxonomy:TaxonomyV2;records:AssessmentRecord[];coverage:CoverageCell[];evidenceContext:EvidenceDetailContext;openHistorical:(id:string)=>void};
type View='agents'|'domains'|'compare';

function RecordCard({record,resolved}:{record:AssessmentRecord;resolved?:RecordEvidenceDetail}){
 const scope=record.scope;
 const fields=([['Product',scope.product],['Version',scope.version],['Plan',scope.plan],['Platform',scope.platform],['Geography',scope.geography],['Deployment',scope.deployment]] as const);
 return <article className="atlas-v2-record">
  <strong>{record.pathTitle}</strong><p>{record.pathSummary}</p>
  <div className="atlas-v2-badges"><span className="atlas-v2-chip">{modeLabel[record.mode]}</span><span className="atlas-v2-chip">{lifecycleLabel[record.lifecycle]}</span><span className="atlas-v2-chip">{evidenceLabel[record.evidenceState]}</span></div>
  <dl className="atlas-v2-scope">{fields.map(([name,value])=><div key={name}><dt>{name}</dt><dd>{value??'Not specified'}</dd></div>)}</dl>
  <p><b>Prerequisites:</b> {scope.prerequisites.length?scope.prerequisites.join('; '):'Not specified'}</p><p><b>Permissions:</b> {scope.permissions.length?scope.permissions.join('; '):'Not specified'}</p>
  {record.limitations.length>0&&<p><b>Limitations:</b> {record.limitations.join('; ')}</p>}
  <p className="small-note">Checked {record.checkedAt} · source date {record.sourcePublishedAt??'not specified'}</p>
  {!resolved||resolved.resolution!=='resolved'?<p className="small-note">Source evidence unresolved — no clickable link.</p>:resolved.references.map((ref,i)=><p className="small-note" key={i}>{ref.state==='resolved'?<><a href={ref.link.href} target="_blank" rel="noopener noreferrer">Official source ↗</a> {ref.locator?<>· {ref.locator}</>:null}</>:<>Source link unavailable: {ref.reason}</>}</p>)}
 </article>
}
type OpenDetail=(route:AtlasDetailRoute,id:string)=>void;
function DetailLink({route,open,children,suffix='',label}:{route:AtlasDetailRoute;open:OpenDetail;children:React.ReactNode;suffix?:string;label?:string}){
 const href=atlasHash(route),id='atlas-link-'+encodeURIComponent(href)+suffix;
 return <a className="atlas-v2-detail-link" id={id} href={href} aria-label={label} onClick={e=>{if(e.button===0&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.shiftKey){e.preventDefault();open(route,id)}}}>{children}</a>
}
function PathCard({item,assessment,context,origin,open,groupMode}:{item:PathDisplay;assessment:CapabilityAssessment;context:EvidenceDetailContext;origin:AtlasOrigin;open:OpenDetail;groupMode:ImplementationMode}){
 const {path,detail,records,reason}=item;
 const qualification=resolveAtlasPathRecords(context,assessment,item);
 const status=qualification.unresolved?'unverified':detail?.status??path.status;
 const route:AtlasDetailRoute={kind:'detail',agentId:assessment.query.agentId,targetKind:assessment.query.targetKind,targetId:assessment.query.targetId,pathKey:path.key,mode:detail?.mode,from:origin};
 return <div className="atlas-v2-path"><DetailLink route={route} open={open} suffix={'-'+groupMode} label={'Open scoped path details: '+route.agentId+' · '+route.targetId+' · '+(route.mode??'all modes')+' · '+path.pathKey}>Open scoped path details →</DetailLink><div className="atlas-v2-badges"><span className="atlas-v2-chip">{statusLabel[status]}</span><span className="atlas-v2-chip">{detail?.freshness??path.freshness}</span><span className="atlas-v2-chip">{path.applicability.replaceAll('-',' ')}</span></div>
  <p className="small-note">{qualification.reason??reason}</p>
  {records.map(r=><RecordCard key={r.id} record={r} resolved={qualification.records.get(r.id)}/>)}
  {!records.length&&<p className="small-note">No qualifying current record for these filters.</p>}
 </div>
}
function Cell({cell,context,origin,open,compact=false}:{cell:AtlasCell;context:EvidenceDetailContext;origin:AtlasOrigin;open:OpenDetail;compact?:boolean}){
 const groups=cell.groups.filter(g=>g.items.length||g.placeholder!==null);
 const route:AtlasDetailRoute={kind:'detail',agentId:cell.assessment.query.agentId,targetKind:cell.assessment.query.targetKind,targetId:cell.assessment.query.targetId,from:origin};
 return <div className={'atlas-v2-cell'+(compact?' compact':'')}><DetailLink route={route} open={open} label={'Open capability evidence: '+route.agentId+' · '+route.targetId}>Open capability evidence · {context.catalog.agents.find(a=>a.id===route.agentId)?.name??route.agentId} →</DetailLink>
  <p className="atlas-v2-coverage"><b>{cell.coverageLabel}</b>{cell.assessment.coverage?.checkedAt?<> · checked {cell.assessment.coverage.checkedAt.slice(0,10)}</>:null}</p>
  {!groups.length?<p className="empty">No paths match these filters.</p>:groups.map(g=><section data-mode={g.mode} className={'atlas-v2-mode '+g.mode} key={g.mode}><h5>{modeLabel[g.mode]}</h5>{g.placeholder!==null&&<p className="small-note">{g.placeholder}</p>}
   {g.items.map(item=><PathCard key={item.path.key+':'+g.mode+':'+(item.detail?.mode??'unresolved')} item={item} context={context} assessment={cell.assessment} origin={origin} open={open} groupMode={g.mode}/>)}
  </section>)}
 </div>
}
function FilterPanel({filters,setFilters,records}:{filters:AtlasFilters;setFilters:(f:AtlasFilters)=>void;records:AssessmentRecord[]}){
 const scopeOptions=[...new Set(records.map(r=>r.scope[filters.scopeField]).filter((s):s is string=>s!==null))].sort();
 const set=<K extends keyof AtlasFilters>(k:K,v:AtlasFilters[K])=>setFilters({...filters,[k]:v});
 return <fieldset className="atlas-v2-filters"><legend>Filter assessment paths</legend>
  <label>Implementation mode<select aria-label="Implementation mode" value={filters.mode} onChange={e=>set('mode',e.target.value as AtlasFilters['mode'])}><option value="all">All modes</option>{IMPLEMENTATION_MODES.map(m=><option key={m} value={m}>{modeLabel[m]}</option>)}</select></label>
  <label>Evidence state<select aria-label="Evidence state" value={filters.evidence} onChange={e=>set('evidence',e.target.value as AtlasFilters['evidence'])}><option value="all">All evidence states</option>{EVIDENCE_STATES.map(m=><option key={m} value={m}>{evidenceLabel[m]}</option>)}</select></label>
  <label>Lifecycle<select aria-label="Lifecycle" value={filters.lifecycle} onChange={e=>set('lifecycle',e.target.value as AtlasFilters['lifecycle'])}><option value="all">All lifecycle states</option>{LIFECYCLES.map(m=><option key={m} value={m}>{lifecycleLabel[m]}</option>)}</select></label>
  <label>Scope field<select aria-label="Scope field" value={filters.scopeField} onChange={e=>setFilters({...filters,scopeField:e.target.value as AtlasFilters['scopeField'],scopeValue:''})}>{(['deployment','platform','plan','version','geography'] as const).map(x=><option key={x} value={x}>{x[0].toUpperCase()+x.slice(1)}</option>)}</select></label>
  <label>Scope value<select aria-label="Scope value" value={filters.scopeValue} onChange={e=>set('scopeValue',e.target.value)}><option value="">All scopes</option>{scopeOptions.map(v=><option key={v} value={v}>{v}</option>)}</select></label>
  <button className="atlas-v2-btn" onClick={()=>setFilters({...defaultAtlasFilters})}>Reset path filters</button>
  <p className="small-note">Scope filters retain unresolved prerequisites and different scopes as unverified, not unsupported. Lifecycle and evidence filters refer to the same scoped record.</p>
 </fieldset>
}
function ModeCounts({counts}:{counts:Record<ImplementationMode,number>}){
 return <div className="atlas-v2-counts" aria-label="Distinct visible capability counts by mode">{IMPLEMENTATION_MODES.map(m=><div key={m}><b>{counts[m]}</b><span>{modeLabel[m]}</span></div>)}</div>
}
export function CapabilityAtlas({route,navigateAtlas,catalog,legacy,taxonomy,records,coverage,evidenceContext,openHistorical}:Props){
 const initialAgent=route.kind==='agents'?route.agentId:route.kind==='detail'?route.agentId:undefined;
 const view:View=route.kind==='detail'?(route.from==='compare'?'compare':route.from==='domains'?'domains':'agents'):route.kind==='controls'?'agents':route.kind;
 const [agentId,setAgentId]=useState(initialAgent??catalog.agents[0].id),[category,setCategory]=useState('all'),[query,setQuery]=useState('');
 const explicitAgent=route.kind==='agents'?route.agentId:undefined;
 const effective=reconcileExplicitAgentFilters(catalog,explicitAgent,category,query);
 useEffect(()=>{if(explicitAgent){setAgentId(explicitAgent);setCategory(effective.category);setQuery(effective.query)}},[explicitAgent]);
 const lastTrigger=useRef<string|null>(null), previousDetail=useRef(false);
 function openDetail(detail:AtlasDetailRoute,id:string){lastTrigger.current=id;navigateAtlas(detail)}
 useEffect(()=>{const was=previousDetail.current;previousDetail.current=route.kind==='detail';if(route.kind==='detail')setAgentId(route.agentId);if(was&&route.kind!=='detail'&&lastTrigger.current){const id=lastTrigger.current;requestAnimationFrame(()=>requestAnimationFrame(()=>{document.getElementById(id)?.focus()}))}},[route]);
 const [filters,setFilters]=useState({...defaultAtlasFilters}),[theme,setTheme]=useState('all'),[domain,setDomain]=useState(taxonomy.domains[0].id),[comparisonKind,setComparisonKind]=useState<'canonical'|'granular'>('canonical'),[comparisonGroup,setComparisonGroup]=useState('all'),[comparisonTarget,setComparisonTarget]=useState('all');
 const [selected,setSelected]=useState<string[]>([...new Set([...catalog.agents.slice(0,2).map(a=>a.id),...(route.kind==='detail'&&route.from==='compare'?[route.agentId]:[])])]);
 const agents=visibleAgents(catalog,effective.category,effective.query);
 const agent=agents.find(a=>a.id===(explicitAgent??agentId))??agents[0];
 const chosen=useMemo(()=>selectedComparisonAgents(catalog,selected,category,query),[catalog,selected,category,query]);
 const canonical=useMemo(()=>canonicalTargets(legacy),[legacy]);
 const domains=useMemo(()=>domainTargets(taxonomy),[taxonomy]);
 const profile=useMemo(()=>agent&&view==='agents'?canonicalProfile(catalog,legacy,records,coverage,agent.id,filters):undefined,[agent?.id,view,catalog,legacy,records,coverage,filters]);
 const rows=profile?.groups.map(g=>({theme:g.theme,rows:g.rows.map(r=>({target:{targetKind:r.targetKind,targetId:r.targetId,name:r.name,description:r.description,excludes:[]} as AtlasTarget,cell:presentAssessment(r.result,filters)}))}))??[];
 const filteredRows=rows.filter(g=>theme==='all'||g.theme.id===theme).map(g=>({...g,rows:g.rows.filter(r=>r.cell.hasMatch)}));
 const visibleRows=filteredRows.flatMap(g=>g.rows);
 const fullSummary=profile?summarizeCanonicalProfileModes(profile):undefined;
 const profileCells=profile?.groups.flatMap(g=>g.rows.map(r=>r.result.coverage))??[];
 const reviewedCells=profileCells.filter(c=>c?.reviewRef);
 const latestCheck=reviewedCells.map(c=>c?.checkedAt??'').sort().at(-1);
 const domainRoute=route.kind==='domains'?route.leafId??route.facetId:undefined;
 const routeGroup=domainRoute?domains.find(g=>g.targets.some(t=>t.targetId===domainRoute)):undefined;
 const group=routeGroup??domains.find(g=>g.id===domain)??domains[0];
 const domainRows=useMemo(()=>agent&&view==='domains'?group.targets.map(target=>({target,cell:evaluateAtlasCell(records,coverage,agent.id,target,filters)})):[],[agent?.id,view,group,records,coverage,filters]);
 const matrixGroups=comparisonKind==='canonical'?canonical:domains;
 const comparisonTargets=matrixGroups.filter(g=>comparisonGroup==='all'||g.id===comparisonGroup).flatMap(g=>g.targets).filter(t=>comparisonTarget==='all'||targetKey(t)===comparisonTarget);
 const matrix=useMemo(()=>view==='compare'?comparisonTargets.map(target=>({target,cells:chosen.map(a=>({agent:a,cell:evaluateAtlasCell(records,coverage,a.id,target,filters)}))})).filter(r=>r.cells.some(c=>c.cell.hasMatch)):[],[view,comparisonKind,comparisonGroup,comparisonTarget,chosen,records,coverage,filters]);
 function updateAgentFilters(nextCategory:string,nextQuery:string){
  setCategory(nextCategory);setQuery(nextQuery);
  const next=agentRouteForFilter(catalog,explicitAgent,nextCategory,nextQuery);
  if(next){if(next.agentId)setAgentId(next.agentId);navigateAtlas(next)}
 }
 function clear(){setFilters({...defaultAtlasFilters});setTheme('all');setCategory('all');setQuery('');setComparisonGroup('all');setComparisonTarget('all')}
 function toggle(id:string){setSelected(s=>s.includes(id)?s.filter(x=>x!==id):[...s,id])}
 if(route.kind==='detail')return <CapabilityPathDetail route={route} context={evidenceContext} records={records} coverage={coverage} scope={scopeSelection(filters)} onReturn={navigateAtlas}/>;
 if(route.kind==='controls')return <div className="atlas-v2"><h2 className="detail-heading">Controllability comparison</h2><p className="notice">This reserved view is not implemented yet. Explore documented paths in the Capability Atlas.</p><a href="#capability">← Return to Capability Atlas</a></div>;
 return <div className="atlas-v2">
  <div className="eyebrow">CAPABILITY ATLAS / SCOPED EVIDENCE</div><h2 className="detail-heading">Explore agent capabilities</h2>
  <p className="positioning">Compare documented implementation paths, not scores or live tests. Missing evidence is unknown, never a claim of absence.</p>
  <nav aria-label="Capability Atlas views" className="atlas-v2-nav">{(['agents','domains','compare'] as const).map(v=><button className="atlas-v2-btn" aria-pressed={view===v} key={v} onClick={()=>navigateAtlas(v==='agents'?{kind:'agents',agentId}:v==='domains'?{kind:'domains'}:{kind:'compare'})}>{v==='agents'?'Agents':v==='domains'?'Browse by domain':'Compare'}</button>)}</nav>
  <fieldset className="atlas-v2-filters"><legend>Agent selection</legend><label>Category<select aria-label="Category" value={effective.category} onChange={e=>updateAgentFilters(e.target.value,effective.query)}><option value="all">All categories</option>{catalog.categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label>Search agents<input aria-label="Search agents" type="search" value={effective.query} onChange={e=>updateAgentFilters(effective.category,e.target.value)} placeholder="Name or provider"/></label>
  {view!=='compare'&&<label>Agent<select aria-label="Agent" value={agent?.id??''} onChange={e=>{setAgentId(e.target.value);if(view==='agents')navigateAtlas({kind:'agents',agentId:e.target.value})}}>{!agent&&<option value="">No matching agents</option>}{agents.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></label>}
  <button className="atlas-v2-btn" onClick={clear}>Reset all filters</button><p className="small-note" role="status">{agents.length} / {catalog.agents.length} agents match the category and search.</p></fieldset>
  <FilterPanel filters={filters} setFilters={setFilters} records={records}/>
  {view==='agents'&&(!profile||!agent?<p className="empty">No matching agents. Reset category or search.</p>:<>
   <header className="atlas-v2-heading"><div><h3>{agent.name}</h3><p>{agent.provider} · {catalog.categories.find(c=>c.id===agent.categoryId)?.name}</p><p>{reviewedCells.length} / 18 canonical research dispositions independently reviewed · {latestCheck?'latest check '+latestCheck.slice(0,10):'no reviewed check yet'}. Incomplete or not-attempted cells remain unknown.</p></div><label>Canonical theme<select aria-label="Canonical theme" value={theme} onChange={e=>setTheme(e.target.value)}><option value="all">All six themes</option>{legacy.themes.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label></header>
   <p className="small-note" role="status">{visibleRows.length} / {fullSummary?.fullDenominator??18} canonical capabilities visible. Counts are nonexclusive, by distinct capability ID and visible mode group; plans and withdrawals are labeled separately on paths, not proof of current availability. Unknown and known can coexist.</p><ModeCounts counts={displayModeCounts(visibleRows)}/>
   {!visibleRows.length&&<p className="empty">No canonical capabilities match these filters.</p>}
   {filteredRows.filter(g=>g.rows.length).map(g=><section className="atlas-v2-theme" data-theme={g.theme.id} key={g.theme.id}><h3>{g.theme.name}</h3><p className="small-note">{g.rows.length} / {legacy.capabilities.filter(c=>c.themeId===g.theme.id).length} rows visible · {g.theme.description}</p><ModeCounts counts={displayModeCounts(g.rows)}/>{g.rows.map(({target,cell})=><section data-capability={target.targetId} className="atlas-v2-row" key={target.targetId}><h4>{target.name}</h4><p>{target.description}</p><button className="text-button" onClick={()=>openHistorical(target.targetId)}>Historical release evidence →</button><Cell cell={cell} context={evidenceContext} origin="agents" open={openDetail}/></section>)}</section>)}
  </>)}
  {view==='domains'&&(!agent?<p className="empty">No matching agents.</p>:<>
    <h3>Domains — {agent.name}</h3><p className="small-note">12 domains · 56 granular leaves · one separate model/provider facet. No evidence transfers across related taxonomies.</p>
    <div className="atlas-v2-domain-select" aria-label="Browse domains">{domains.map(g=><button key={g.id} className="atlas-v2-btn" aria-pressed={group.id===g.id} onClick={()=>{setDomain(g.id);if(route.kind==='domains'&&(route.leafId||route.facetId))navigateAtlas({kind:'domains'})}}>{g.name} ({g.targets.length})</button>)}</div>
    <section className="atlas-v2-theme"><h3>{group.name}</h3><p>{group.description}</p><p role="status" className="small-note">{domainRows.filter(r=>r.cell.hasMatch).length} / {group.targets.length} targets visible</p>{!domainRows.some(r=>r.cell.hasMatch)&&<p className="empty">No targets match these filters.</p>}{domainRows.filter(r=>r.cell.hasMatch).map(({target,cell})=><section data-capability={target.targetId} className="atlas-v2-row" key={targetKey(target)}><h4>{target.name}</h4><p>{target.description}</p>{target.excludes.length>0&&<p className="small-note">Excludes: {target.excludes.join('; ')}</p>}{taxonomy.legacyLinks.filter(l=>target.targetKind==='facet'?l.facetIds?.includes(target.targetId):l.leafIds.includes(target.targetId)).map(l=><p className="small-note" key={l.legacyCapabilityId}>Related canonical category: {legacy.capabilities.find(c=>c.id===l.legacyCapabilityId)?.name??l.legacyCapabilityId} ({l.relation}; discovery link only)</p>)}<Cell cell={cell} context={evidenceContext} origin="domains" open={openDetail}/></section>)}</section>
  </>)}
  {view==='compare'&&<>
   <fieldset className="atlas-v2-filters"><legend>Comparison agents</legend><button className="atlas-v2-btn" onClick={()=>setSelected(catalog.agents.map(a=>a.id))}>Select all 21 agents</button><button className="atlas-v2-btn" onClick={()=>setSelected([])}>Clear selection</button><div className="atlas-v2-checks">{agents.map(a=><label key={a.id}><input type="checkbox" checked={selected.includes(a.id)} onChange={()=>toggle(a.id)}/>{a.name}</label>)}</div></fieldset>
   <fieldset className="atlas-v2-filters"><legend>Comparison targets</legend><label>Taxonomy<select aria-label="Taxonomy" value={comparisonKind} onChange={e=>{setComparisonKind(e.target.value as typeof comparisonKind);setComparisonGroup('all');setComparisonTarget('all')}}><option value="canonical">Canonical themes</option><option value="granular">Granular domains and facet</option></select></label><label>Theme or domain<select aria-label="Theme or domain" value={comparisonGroup} onChange={e=>{setComparisonGroup(e.target.value);setComparisonTarget('all')}}><option value="all">All groups</option>{matrixGroups.map(g=><option value={g.id} key={g.id}>{g.name}</option>)}</select></label><label>Capability<select aria-label="Capability" value={comparisonTarget} onChange={e=>setComparisonTarget(e.target.value)}><option value="all">All capabilities</option>{matrixGroups.filter(g=>comparisonGroup==='all'||g.id===comparisonGroup).flatMap(g=>g.targets).map(t=><option key={targetKey(t)} value={targetKey(t)}>{t.name}</option>)}</select></label></fieldset>
   <p className="small-note" role="status">{chosen.length} / {catalog.agents.length} selected agents in view · {matrix.length} / {comparisonKind==='canonical'?18:57} targets visible ({comparisonTargets.length} before path filtering). Cells are scoped observations, not global platform scores.</p>
   {!chosen.length?<p className="empty">Select at least one matching agent to compare.</p>:!matrix.length?<p className="empty">No comparison targets match these filters.</p>:<div className="atlas-v2-table-wrap" tabIndex={0} role="region" aria-label="Scrollable side-by-side capability comparison"><table className="atlas-v2-table"><caption>Scoped capability comparison. Scroll horizontally for additional agent columns.</caption><thead><tr><th scope="col">Capability</th>{chosen.map(a=><th key={a.id} scope="col">{a.name}</th>)}</tr></thead><tbody>{matrix.map(row=><tr key={targetKey(row.target)}><th scope="row">{row.target.name}<p>{row.target.description}</p></th>{row.cells.map(({agent:a,cell})=><td key={a.id}><Cell cell={cell} context={evidenceContext} origin="compare" open={openDetail} compact/></td>)}</tr>)}</tbody></table></div>}
  </>}
 </div>
}
