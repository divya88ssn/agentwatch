import React,{useEffect,useMemo,useRef,useState} from 'react';
import type {Catalog,CapabilitiesDataset} from './types';
import type {TaxonomyV2} from './capability-profile';
import type {AssessmentRecord,CoverageCell,ImplementationMode} from './capability-assessment-contract';
import {IMPLEMENTATION_MODES,EVIDENCE_STATES,LIFECYCLES,CONTROL_ACTIONS} from './capability-assessment-contract';
import type {EvidenceDetailContext,RecordEvidenceDetail} from './capability-evidence-detail';
import type {CapabilityAssessment} from './capability-assessment';
import {atlasHash} from './atlas-routing';
import type {AtlasRoute,AtlasDetailRoute,AtlasOrigin} from './atlas-routing';
import {CapabilityPathDetail} from './CapabilityPathDetail';
import {controlCell,visibleControlProbes,profileModeDistribution} from './capability-controls-view';
import type {ControlLens} from './capability-controls-view';
import {canonicalProfile,canonicalTargets,domainTargets,reconcileExplicitAgentFilters,agentRouteForFilter,defaultAtlasFilters,AGE_DISPLAY_CUTOFFS,createEvidenceAgePolicy,agePolicyLabel,evaluateAtlasCell,presentAssessment,resolveAtlasPathRecords,scopeSelection,selectedComparisonAgents,summarizeDomainCell,visibleAgents,targetKey,modeLabel,evidenceLabel,lifecycleLabel,statusLabel} from './capability-atlas-view';
import type {AtlasCell,AtlasFilters,AtlasTarget,AtlasGroup,PathDisplay} from './capability-atlas-view';
import {GroupRationale} from './GroupRationale';
import {domainRationale,canonicalRationale} from './group-rationale';
import './capability-atlas.css';
type Props={route:AtlasRoute;navigateAtlas:(route:AtlasRoute)=>void;controlLens:ControlLens;catalog:Catalog;legacy:CapabilitiesDataset;taxonomy:TaxonomyV2;records:AssessmentRecord[];coverage:CoverageCell[];evidenceContext:EvidenceDetailContext;openHistorical:(id:string)=>void};
type View='agents'|'domains'|'compare'|'controls';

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
 const freshness=detail?.freshness??path.freshness;
 const status=qualification.unresolved||freshness==='stale'?'unverified':detail?.status??path.status;
 const route:AtlasDetailRoute={kind:'detail',agentId:assessment.query.agentId,targetKind:assessment.query.targetKind,targetId:assessment.query.targetId,pathKey:path.key,mode:detail?.mode,from:origin,...(assessment.query.controlProbeId&&assessment.query.controlAction?{controlProbeId:assessment.query.controlProbeId,controlAction:assessment.query.controlAction}:{})};
 return <div className="atlas-v2-path"><DetailLink route={route} open={open} suffix={'-'+groupMode} label={'Open scoped path details: '+route.agentId+' · '+(route.controlProbeId??route.targetId)+' · '+(route.mode??'all modes')+' · '+path.pathKey}>Open scoped path details →</DetailLink><div className="atlas-v2-badges"><span className="atlas-v2-chip">{statusLabel[status]}</span><span className="atlas-v2-chip">{detail?.freshness??path.freshness}</span><span className="atlas-v2-chip">{path.applicability.replaceAll('-',' ')}</span></div>
  <p className="small-note">{qualification.reason??reason}</p>
  {records.map(r=><RecordCard key={r.id} record={r} resolved={qualification.records.get(r.id)}/>)}
  {!records.length&&<p className="small-note">No qualifying current record for these filters.</p>}
 </div>
}
function Cell({cell,context,origin,open,compact=false}:{cell:AtlasCell;context:EvidenceDetailContext;origin:AtlasOrigin;open:OpenDetail;compact?:boolean}){
 const groups=cell.groups.filter(g=>g.items.length||g.placeholder!==null);
 const route:AtlasDetailRoute={kind:'detail',agentId:cell.assessment.query.agentId,targetKind:cell.assessment.query.targetKind,targetId:cell.assessment.query.targetId,from:origin,...(cell.assessment.query.controlProbeId&&cell.assessment.query.controlAction?{controlProbeId:cell.assessment.query.controlProbeId,controlAction:cell.assessment.query.controlAction}:{})};
 return <div className={'atlas-v2-cell'+(compact?' compact':'')}><DetailLink route={route} open={open} label={'Open capability evidence: '+route.agentId+' · '+(route.controlProbeId??route.targetId)}>Open capability evidence · {context.catalog.agents.find(a=>a.id===route.agentId)?.name??route.agentId} →</DetailLink>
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
  <label>Evidence age display policy<select aria-label="Evidence age display policy" value={filters.agePolicy?.maxAgeDays??''} onChange={e=>set('agePolicy',e.target.value?createEvidenceAgePolicy(Number(e.target.value),new Date().toISOString()):undefined)}><option value="">No age cutoff</option>{AGE_DISPLAY_CUTOFFS.map(days=><option key={days} value={days}>Flag older than {days} days</option>)}</select></label>
  <button className="atlas-v2-btn" onClick={()=>setFilters({...defaultAtlasFilters})}>Reset path filters</button><p className="small-note atlas-v2-age-status" role="status">{agePolicyLabel(filters.agePolicy)}</p>
  <p className="small-note">Scope filters retain unresolved prerequisites and different scopes as unverified, not unsupported. Lifecycle and evidence filters refer to the same scoped record.</p>
 </fieldset>
}
type Distribution=ReturnType<typeof profileModeDistribution>['filtered'];
function ModeDistribution({full,visible,theme=false}:{full:Omit<Distribution,'agentId'|'themes'>;visible:Omit<Distribution,'agentId'|'themes'>;theme?:boolean}){
 const values=(m:ImplementationMode)=>[visible.counts.released[m],visible.counts.conditional[m],visible.counts.preview[m],visible.counts.planned[m],visible.counts.withdrawn[m],visible.counts.unknown[m]];
 const table=<><p className="small-note">{visible.visibleDenominator} / {full.fullDenominator} {theme?'theme':'canonical'} capability IDs visible. Nonexclusive: an ID can have multiple modes or unresolved remainder; duplicate paths in the same mode count once. Full counts are before path/theme filters in the selected scope; visible counts use matching scoped record IDs. Qualified includes documented, conditional, preview, explicit negative and unresolved rows, not released support or a readiness score. Planned/withdrawn separate.</p>
 <div className="atlas-v2-table-wrap distribution-wrap" role="region" aria-label={theme?'Theme capability mode distribution':'Canonical capability mode distribution'} tabIndex={0}><table className="atlas-v2-distribution"><caption>Distinct capability IDs by mode and evidence qualification. “Documented” includes scoped explicit negatives in the unsupported mode, not available features.</caption><thead><tr><th scope="col">Mode</th><th scope="col">Full qualified / unknown</th><th scope="col">Visible qualified / unknown</th>{['Documented','Conditional','Preview','Planned','Withdrawn','Unknown'].map(x=><th scope="col" key={x}>{x} visible</th>)}</tr></thead><tbody>{IMPLEMENTATION_MODES.map(m=><tr key={m} data-distribution-mode={m}><th scope="row">{modeLabel[m]}</th><td>{full.currentCounts[m]}</td><td>{visible.currentCounts[m]}</td>{values(m).map((n,i)=><td key={i}>{n}</td>)}</tr>)}</tbody></table></div></>;
 return theme?<details className="atlas-v2-distribution-details"><summary>Theme mode distribution ({visible.visibleDenominator}/{full.fullDenominator})</summary>{table}</details>:<section className="atlas-v2-distribution-details" aria-label="Profile mode distribution"><h4>Implementation mode distribution</h4>{table}</section>
}
/** Compact, qualified labels only; the existing typed evidence detail owns prose. */
function DomainSummary({groups,agents,categoryView,records,coverage,filters,context,open,expanded,setExpanded}:{groups:AtlasGroup[];agents:Catalog['agents'];categoryView:boolean;records:AssessmentRecord[];coverage:CoverageCell[];filters:AtlasFilters;context:EvidenceDetailContext;open:OpenDetail;expanded:string[];setExpanded:React.Dispatch<React.SetStateAction<string[]>>}){
 const rows=useMemo(()=>groups.map(group=>({group,rows:group.targets.map(target=>({target,cells:agents.map(agent=>{
  return {agent,marks:summarizeDomainCell(records,coverage,agent.id,target,filters,context,true)};
 }).filter(c=>c.marks.length)})).filter(row=>row.cells.length)})),[groups,agents,records,coverage,filters,context]);
 return <div className="atlas-domain-list">
  <p className="small-note">12 domains · 56 granular capabilities · separate model/provider facet. Modes describe scoped evidence, not guaranteed availability. Unknown is not unsupported. A capability can have multiple modes.</p>
  {rows.map(({group,rows})=><details className="atlas-domain-card" data-domain={group.id} key={group.id} open={expanded.includes(group.id)} onToggle={e=>{const isOpen=e.currentTarget.open;setExpanded(prev=>isOpen===prev.includes(group.id)?prev:isOpen?[...prev,group.id]:prev.filter(id=>id!==group.id))}}>
   <summary><span>{group.name}</span><GroupRationale name={group.name} copy={domainRationale[group.id]}/><span className="small-note">{rows.length}/{group.targets.length} shown</span></summary>
   <div className="atlas-domain-body"><p className="small-note">{group.description}</p>
   {!rows.length?<p className="empty">No matching evidence in this domain.</p>:rows.map(({target,cells})=><section data-capability={target.targetId} className="atlas-domain-row" key={targetKey(target)}>
    <h4>{target.name}</h4>
    <ul>{cells.map(({agent,marks})=>{const route:AtlasDetailRoute={kind:'detail',agentId:agent.id,targetKind:target.targetKind,targetId:target.targetId,from:'domains'};return <li key={agent.id} data-agent={agent.id}><DetailLink route={route} open={open} label={'Open capability evidence: '+agent.id+' · '+target.targetId}>{categoryView?agent.name:'Evidence and scope'} →</DetailLink><div className="atlas-domain-marks">{marks.map(m=><span key={m.mode+':'+m.label} className={'atlas-v2-chip atlas-domain-chip '+m.mode}><span data-mode={m.mode}>{m.label}</span>{m.uncertainty&&<span className="atlas-uncertainty" data-uncertainty={m.uncertainty}> · {m.uncertainty}</span>}</span>)}</div></li>})}</ul>
   </section>)}</div>
  </details>)}
 </div>
}
export function CapabilityAtlas({route,navigateAtlas,controlLens,catalog,legacy,taxonomy,records,coverage,evidenceContext,openHistorical}:Props){
 const initialAgent=route.kind==='agents'||route.kind==='controls'?route.agentId:route.kind==='detail'?route.agentId:undefined;
 const view:View=route.kind==='detail'?(route.from==='compare'?'compare':route.from==='domains'?'domains':route.from==='controls'?'controls':'agents'):route.kind;
 const [agentId,setAgentId]=useState(initialAgent??catalog.agents[0].id),[category,setCategory]=useState('all'),[query,setQuery]=useState('');
 const [categoryView,setCategoryView]=useState(false),[canonicalView,setCanonicalView]=useState(route.kind==='detail'&&route.from==='agents'),[expanded,setExpanded]=useState<string[]>([]);
 const explicitAgent=route.kind==='agents'?route.agentId:undefined;
 const explicitControl=route.kind==='controls'?route.agentId:undefined;
 const effective=reconcileExplicitAgentFilters(catalog,explicitAgent??explicitControl,category,query);
 useEffect(()=>{if(explicitAgent){setCategoryView(false);setAgentId(explicitAgent);setCategory(effective.category);setQuery(effective.query)}},[explicitAgent]);
 const lastTrigger=useRef<string|null>(null), previousDetail=useRef(false),previousControls=useRef(false);
 function openDetail(detail:AtlasDetailRoute,id:string){lastTrigger.current=id;navigateAtlas(detail)}
 useEffect(()=>{const was=previousDetail.current;previousDetail.current=route.kind==='detail';if(route.kind==='detail'){setAgentId(route.agentId);if(route.from==='agents')setCanonicalView(true);if(route.from==='domains'){setCanonicalView(false);const match=taxonomy.domains.find(d=>taxonomy.leaves.some(l=>l.id===route.targetId&&l.domainId===d.id));const g=match?.id??(route.targetKind==='facet'?'model-provider-facet':undefined);if(g)setExpanded(prev=>prev.includes(g)?prev:[...prev,g]);}}if(was&&route.kind!=='detail'&&lastTrigger.current){const id=lastTrigger.current;requestAnimationFrame(()=>requestAnimationFrame(()=>{document.getElementById(id)?.focus()}))}},[route]);
 const [filters,setFilters]=useState({...defaultAtlasFilters}),[theme,setTheme]=useState('all'),[comparisonKind,setComparisonKind]=useState<'canonical'|'granular'>('canonical'),[comparisonGroup,setComparisonGroup]=useState('all'),[comparisonTarget,setComparisonTarget]=useState('all');
 const [selected,setSelected]=useState<string[]>([...new Set([...catalog.agents.slice(0,2).map(a=>a.id),...(route.kind==='detail'&&route.from==='compare'?[route.agentId]:[])])]);
 const [controlSelected,setControlSelected]=useState<string[]>(initialAgent&&view==='controls'?[initialAgent]:['hermes','openclaw','dots'].filter(id=>catalog.agents.some(a=>a.id===id)));
 const [appliedControlPreset,setAppliedControlPreset]=useState(explicitControl);
 const [controlBackAgent,setControlBackAgent]=useState<string|undefined>(explicitControl),[controlGroup,setControlGroup]=useState('all'),[controlAction,setControlAction]=useState('all');
 useEffect(()=>{if(explicitControl){if(appliedControlPreset!==explicitControl||!controlSelected.includes(explicitControl))setControlSelected([explicitControl]);setAppliedControlPreset(explicitControl);setControlBackAgent(explicitControl);setCategory(effective.category);setQuery(effective.query)}},[explicitControl]);
 useEffect(()=>{const was=previousControls.current;previousControls.current=route.kind==='controls';if(was&&route.kind==='agents'&&route.agentId&&route.agentId===controlBackAgent){const id='atlas-control-link-'+route.agentId;requestAnimationFrame(()=>requestAnimationFrame(()=>document.getElementById(id)?.focus()))}},[route]);
 const agents=visibleAgents(catalog,effective.category,effective.query);
 const agent=agents.find(a=>a.id===(explicitAgent??agentId))??agents[0];
 const chosen=useMemo(()=>selectedComparisonAgents(catalog,selected,category,query),[catalog,selected,category,query]);
 const canonical=useMemo(()=>canonicalTargets(legacy),[legacy]);
 const domains=useMemo(()=>domainTargets(taxonomy),[taxonomy]);
 const isDomain=(view==='agents'&&!canonicalView)||view==='domains';
 const profile=useMemo(()=>agent&&view==='agents'&&canonicalView?canonicalProfile(catalog,legacy,records,coverage,agent.id,filters):undefined,[agent?.id,view,canonicalView,catalog,legacy,records,coverage,filters]);
 const rows=profile?.groups.map(g=>({theme:g.theme,rows:g.rows.map(r=>({target:{targetKind:r.targetKind,targetId:r.targetId,name:r.name,description:r.description,excludes:[]} as AtlasTarget,cell:presentAssessment(r.result,filters)}))}))??[];
 const filteredRows=rows.filter(g=>theme==='all'||g.theme.id===theme).map(g=>({...g,rows:g.rows.filter(r=>r.cell.hasMatch)}));
 const visibleRows=filteredRows.flatMap(g=>g.rows);
 const distribution=profile?profileModeDistribution(profile,filters,theme):undefined;
 const profileCells=profile?.groups.flatMap(g=>g.rows.map(r=>r.result.coverage))??[];
 const reviewedCells=profileCells.filter(c=>c?.reviewRef);
 const latestCheck=reviewedCells.map(c=>c?.checkedAt??'').sort().at(-1);
 const domainRoute=route.kind==='domains'?route.leafId??route.facetId:undefined;
 const routeGroup=domainRoute?domains.find(g=>g.targets.some(t=>t.targetId===domainRoute)):undefined;
 useEffect(()=>{if(routeGroup)setExpanded(prev=>prev.includes(routeGroup.id)?prev:[...prev,routeGroup.id])},[routeGroup?.id]);
 const matrixGroups=comparisonKind==='canonical'?canonical:domains;
 const comparisonTargets=matrixGroups.filter(g=>comparisonGroup==='all'||g.id===comparisonGroup).flatMap(g=>g.targets).filter(t=>comparisonTarget==='all'||targetKey(t)===comparisonTarget);
 const matrix=useMemo(()=>view==='compare'?comparisonTargets.map(target=>({target,cells:chosen.map(a=>({agent:a,cell:evaluateAtlasCell(records,coverage,a.id,target,filters)}))})).filter(r=>r.cells.some(c=>c.cell.hasMatch)):[],[view,comparisonKind,comparisonGroup,comparisonTarget,chosen,records,coverage,filters]);
 const visibleControlSelection=explicitControl&&(appliedControlPreset!==explicitControl||!controlSelected.includes(explicitControl))?[explicitControl]:controlSelected;
 const controlChosen=selectedComparisonAgents(catalog,visibleControlSelection,effective.category,effective.query);
 const probes=visibleControlProbes(controlLens,controlGroup,controlAction);
 const controlsMatrix=view==='controls'?probes.map(probe=>({probe,cells:controlChosen.map(a=>({agent:a,cell:controlCell(records,coverage,a.id,probe,filters)}))})).filter(row=>row.cells.some(c=>c.cell.hasMatch)):[];
 function updateAgentFilters(nextCategory:string,nextQuery:string){
  if(isDomain&&nextCategory!==category){setCategoryView(true);setCategory(nextCategory);setQuery(nextQuery);navigateAtlas({kind:'domains'});return;}
  setCategory(nextCategory);setQuery(nextQuery);
  const next=agentRouteForFilter(catalog,explicitAgent,nextCategory,nextQuery);
  if(next){if(next.agentId)setAgentId(next.agentId);navigateAtlas(next)}
  if(explicitControl&&agentRouteForFilter(catalog,explicitControl,nextCategory,nextQuery))navigateAtlas({kind:'controls'})
 }
 function clear(){setFilters({...defaultAtlasFilters});setTheme('all');setCategory('all');setQuery('');setCategoryView(false);setComparisonGroup('all');setComparisonTarget('all');setControlGroup('all');setControlAction('all')}
 function toggle(id:string){setSelected(s=>s.includes(id)?s.filter(x=>x!==id):[...s,id])}
 function toggleControl(id:string){setControlSelected(s=>s.includes(id)?s.filter(x=>x!==id):[...s,id]);if(explicitControl===id&&controlSelected.includes(id))navigateAtlas({kind:'controls'})}
 if(route.kind==='detail')return <CapabilityPathDetail controlLens={controlLens} route={route} context={evidenceContext} records={records} coverage={coverage} scope={route.from==='domains'?undefined:scopeSelection(filters)} agePolicy={route.from==='domains'?undefined:filters.agePolicy} onReturn={navigateAtlas}/>;
 return <div className="atlas-v2">
  <div className="eyebrow">CAPABILITY ATLAS / SCOPED EVIDENCE</div><h2 className="detail-heading">Explore agent capabilities</h2>
  <p className="positioning">Compare documented implementation paths, not scores or live tests. Missing evidence is unknown, never a claim of absence.</p>
  <nav aria-label="Capability Atlas views" className="atlas-v2-nav">
   <button className="atlas-v2-btn" aria-pressed={isDomain} onClick={()=>{setCanonicalView(false);navigateAtlas({kind:'domains'})}}>Capabilities by domain</button>
   <button className="atlas-v2-btn" aria-pressed={view==='agents'&&canonicalView} onClick={()=>{setCanonicalView(true);setCategoryView(false);navigateAtlas({kind:'agents',agentId:agent?.id})}}>Canonical profile</button>
   <button className="atlas-v2-btn" aria-pressed={view==='compare'} onClick={()=>{if(view==='agents'||view==='domains')setSelected(categoryView?agents.map(a=>a.id):agent?[agent.id]:[]);navigateAtlas({kind:'compare'})}}>Compare</button>
   <button className="atlas-v2-btn" aria-pressed={view==='controls'} onClick={()=>{if(view==='compare'){setControlSelected(selected);setControlBackAgent(undefined);navigateAtlas({kind:'controls'})}else if(categoryView){setControlSelected(agents.map(a=>a.id));setControlBackAgent(undefined);navigateAtlas({kind:'controls'})}else navigateAtlas(agent?{kind:'controls',agentId:agent.id}:{kind:'controls'})}}>Controllability</button>
  </nav>
  <fieldset className="atlas-v2-filters atlas-domain-picker"><legend>Agent selection</legend><label>Category<select aria-label="Category" value={effective.category} onChange={e=>updateAgentFilters(e.target.value,effective.query)}><option value="all">All categories</option>{catalog.categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label>Search agents<input aria-label="Search agents" type="search" value={effective.query} onChange={e=>updateAgentFilters(effective.category,e.target.value)} placeholder="Name or provider"/></label>
  {view!=='compare'&&view!=='controls'&&<label>Agent<select aria-label="Agent" value={isDomain&&categoryView?'all':agent?.id??''} onChange={e=>{if(e.target.value==='all'){setCategoryView(true);setCanonicalView(false);navigateAtlas({kind:'domains'})}else{setCategoryView(false);setAgentId(e.target.value);if(view==='agents')navigateAtlas({kind:'agents',agentId:e.target.value})}}}>{isDomain&&<option value="all">All matching agents</option>}{!agent&&<option value="">No matching agents</option>}{agents.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></label>}
  <button className="atlas-v2-btn" onClick={clear}>Reset all filters</button><p className="small-note" role="status">{agents.length} / {catalog.agents.length} agents match the category and search.</p></fieldset>
  {isDomain?<><div className="atlas-domain-toolbar"><div><h3>{categoryView?(catalog.categories.find(c=>c.id===effective.category)?.name??'All categories'):agent?.name??'No matching agents'}</h3><p className="small-note">{categoryView?agents.length+' matching agents · individual evidence':'Selected agent'} </p></div><label>Implementation mode overlay<select aria-label="Implementation mode" value={filters.mode} onChange={e=>setFilters({...filters,mode:e.target.value as AtlasFilters['mode']})}><option value="all">All modes</option>{IMPLEMENTATION_MODES.map(m=><option value={m} key={m}>{modeLabel[m]}</option>)}</select></label></div>
   {agents.length>0?<DomainSummary groups={domains} agents={categoryView?agents:agent?[agent]:[]} categoryView={categoryView} records={records} coverage={coverage} filters={{...defaultAtlasFilters,mode:filters.mode}} context={evidenceContext} open={openDetail} expanded={expanded} setExpanded={setExpanded}/>:<p className="empty">No matching agents.</p>}
  </>:<details className="atlas-advanced"><summary>Advanced evidence filters</summary><FilterPanel filters={filters} setFilters={setFilters} records={records}/></details>}
  {view==='agents'&&canonicalView&&(!profile||!agent?<p className="empty">No matching agents. Reset category or search.</p>:<>
   <header className="atlas-v2-heading"><div><h3>{agent.name}</h3><p><a className="atlas-v2-detail-link" id={'atlas-control-link-'+agent.id} href={atlasHash({kind:'controls',agentId:agent.id})}>Open {agent.name} controllability →</a></p><p>{agent.provider} · {catalog.categories.find(c=>c.id===agent.categoryId)?.name}</p><p>{reviewedCells.length} / 18 canonical research dispositions independently reviewed · {latestCheck?'latest check '+latestCheck.slice(0,10):'no reviewed check yet'}. Incomplete or not-attempted cells remain unknown.</p></div><label>Canonical theme<select aria-label="Canonical theme" value={theme} onChange={e=>setTheme(e.target.value)}><option value="all">All six themes</option>{legacy.themes.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label></header>
   <p className="small-note" role="status">{visibleRows.length} / {distribution?.full.fullDenominator??18} canonical capabilities visible. Mode distribution uses distinct capability IDs; plans and withdrawals are separate, not proof of current availability. Unknown and known can coexist.</p>{distribution&&<ModeDistribution full={distribution.full} visible={distribution.filtered}/>}
   {!visibleRows.length&&<p className="empty">No canonical capabilities match these filters.</p>}
   {filteredRows.filter(g=>g.rows.length).map(g=><section className="atlas-v2-theme" data-theme={g.theme.id} key={g.theme.id}><h3 className="atlas-group-title">{g.theme.name}<GroupRationale name={g.theme.name} copy={canonicalRationale[g.theme.id]}/></h3><p className="small-note">{g.rows.length} / {legacy.capabilities.filter(c=>c.themeId===g.theme.id).length} rows visible · {g.theme.description}</p>{distribution&&<ModeDistribution full={distribution.full.themes.find(x=>x.theme.id===g.theme.id)!} visible={distribution.filtered.themes.find(x=>x.theme.id===g.theme.id)!} theme/>}{g.rows.map(({target,cell})=><section data-capability={target.targetId} className="atlas-v2-row" key={target.targetId}><h4>{target.name}</h4><p>{target.description}</p><button className="text-button" onClick={()=>openHistorical(target.targetId)}>Historical release evidence →</button><Cell cell={cell} context={evidenceContext} origin="agents" open={openDetail}/></section>)}</section>)}
  </>)}
  {view==='compare'&&<>
   <fieldset className="atlas-v2-filters"><legend>Comparison agents</legend><button className="atlas-v2-btn" onClick={()=>setSelected(catalog.agents.map(a=>a.id))}>Select all 21 agents</button><button className="atlas-v2-btn" onClick={()=>setSelected([])}>Clear selection</button><div className="atlas-v2-checks">{agents.map(a=><label key={a.id}><input type="checkbox" checked={selected.includes(a.id)} onChange={()=>toggle(a.id)}/>{a.name}</label>)}</div></fieldset>
   <fieldset className="atlas-v2-filters"><legend>Comparison targets</legend><label>Taxonomy<select aria-label="Taxonomy" value={comparisonKind} onChange={e=>{setComparisonKind(e.target.value as typeof comparisonKind);setComparisonGroup('all');setComparisonTarget('all')}}><option value="canonical">Canonical themes</option><option value="granular">Granular domains and facet</option></select></label><label>Theme or domain<select aria-label="Theme or domain" value={comparisonGroup} onChange={e=>{setComparisonGroup(e.target.value);setComparisonTarget('all')}}><option value="all">All groups</option>{matrixGroups.map(g=><option value={g.id} key={g.id}>{g.name}</option>)}</select></label><label>Capability<select aria-label="Capability" value={comparisonTarget} onChange={e=>setComparisonTarget(e.target.value)}><option value="all">All capabilities</option>{matrixGroups.filter(g=>comparisonGroup==='all'||g.id===comparisonGroup).flatMap(g=>g.targets).map(t=><option key={targetKey(t)} value={targetKey(t)}>{t.name}</option>)}</select></label></fieldset>
   <p className="small-note" role="status">{chosen.length} / {catalog.agents.length} selected agents in view · {matrix.length} / {comparisonKind==='canonical'?18:57} targets visible ({comparisonTargets.length} before path filtering). Cells are scoped observations, not global platform scores.</p>
   {!chosen.length?<p className="empty">Select at least one matching agent to compare.</p>:!matrix.length?<p className="empty">No comparison targets match these filters.</p>:<div className="atlas-v2-table-wrap" tabIndex={0} role="region" aria-label="Scrollable side-by-side capability comparison"><table className="atlas-v2-table"><caption>Scoped capability comparison. Scroll horizontally for additional agent columns.</caption><thead><tr><th scope="col">Capability</th>{chosen.map(a=><th key={a.id} scope="col">{a.name}</th>)}</tr></thead><tbody>{matrix.map(row=><tr key={targetKey(row.target)}><th scope="row">{row.target.name}<p>{row.target.description}</p></th>{row.cells.map(({agent:a,cell})=><td key={a.id}><Cell cell={cell} context={evidenceContext} origin="compare" open={openDetail} compact/></td>)}</tr>)}</tbody></table></div>}
  </>}
  {view==='controls'&&<>
   <h3>Controllability comparison</h3><p className="notice">Seven frozen probes, one per control group. Each cell asks for the exact documented action; ordinary capabilities and adjacent controls do not transfer evidence. This is not a security audit, validated portability, optimization test, or platform score.</p>
   {controlBackAgent&&<p><a className="atlas-v2-detail-link" href={atlasHash({kind:'agents',agentId:controlBackAgent})}>← Back to {catalog.agents.find(a=>a.id===controlBackAgent)?.name??controlBackAgent} profile</a></p>}
   <fieldset className="atlas-v2-filters"><legend>Control comparison agents</legend><button className="atlas-v2-btn" onClick={()=>setControlSelected(catalog.agents.map(a=>a.id))}>Select all 21 agents</button><button className="atlas-v2-btn" onClick={()=>{setControlSelected([]);if(explicitControl)navigateAtlas({kind:'controls'})}}>Clear control selection</button><div className="atlas-v2-checks">{agents.map(a=><label key={a.id}><input type="checkbox" aria-label={'Compare control evidence for '+a.name} checked={visibleControlSelection.includes(a.id)} onChange={()=>toggleControl(a.id)}/>{a.name}</label>)}</div></fieldset>
   <fieldset className="atlas-v2-filters"><legend>Exact control probes</legend><label>Control group<select aria-label="Control group" value={controlGroup} onChange={e=>setControlGroup(e.target.value)}><option value="all">All seven groups</option>{controlLens.groups.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select></label><label>Control action<select aria-label="Control action" value={controlAction} onChange={e=>setControlAction(e.target.value)}><option value="all">All frozen actions</option>{CONTROL_ACTIONS.filter(a=>controlLens.probes.some(p=>p.action===a)).map(a=><option key={a} value={a}>{a}</option>)}</select></label></fieldset>
   <p className="small-note" role="status">{controlChosen.length} / {catalog.agents.length} selected agents in view · {controlsMatrix.length} / {controlLens.probes.length} exact control probes visible ({probes.length} before path filtering). Unknown remains unknown.</p>
   {!controlChosen.length?<p className="empty">Select at least one matching control comparison agent.</p>:!controlsMatrix.length?<p className="empty">No control probes match these filters.</p>:<div className="atlas-v2-table-wrap" tabIndex={0} role="region" aria-label="Scrollable control probe comparison"><table className="atlas-v2-table"><caption>Exact documented control actions compared by agent; scroll horizontally for more agents.</caption><thead><tr><th scope="col">Control group and exact action</th>{controlChosen.map(a=><th key={a.id} scope="col">{a.name}</th>)}</tr></thead><tbody>{controlsMatrix.map(row=><tr key={row.probe.id} data-probe={row.probe.id} data-control-action={row.probe.action}><th scope="row"><b>{controlLens.groups.find(g=>g.id===row.probe.groupId)?.name}</b><p>{row.probe.action} · {row.probe.targetKind} / {row.probe.targetId}</p><p>{row.probe.definition}</p><p><b>Required evidence:</b> {row.probe.evidenceRequired}</p><p><b>Excludes:</b> {row.probe.exclusions}</p><p>{row.probe.rationale}</p></th>{row.cells.map(({agent:a,cell})=><td key={a.id}><Cell cell={cell} context={evidenceContext} origin="controls" open={openDetail} compact/></td>)}</tr>)}</tbody></table></div>}
  </>}
 </div>
}
