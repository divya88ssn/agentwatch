// CI04/05 — outcomes first, product mechanisms second, breadth and evidence on demand.
import React,{useEffect,useMemo,useState} from 'react';
import type {Catalog} from './types';
import type {TaxonomyV2} from './capability-profile';
import type {AssessmentRecord,CoverageCell} from './capability-assessment-contract';
import type {EvidenceDetailContext} from './capability-evidence-detail';
import {modeLabel,lifecycleLabel} from './capability-atlas-view';
import {atlasHash,routeHash} from './atlas-routing';
import {buildLandscapeProjection,projectLandscapeFindings,verifyLandscapeRuntimeSnapshot} from './technology-landscape';
import type {LandscapeDataset,ResolvedLandscapeRef,ResolvedLandscapeExample,ResolvedLandscapeFinding} from './technology-landscape';
import {selectCompetitiveAgents,buildCompetitivePrevalence,compareCompetitiveOutcome,DEFAULT_OUTCOME,CURRENT_PREVALENCE_LIMIT,TREND_LIMIT} from './competitive-intelligence';
import type {LeafPrevalence,ProductLeaf} from './competitive-intelligence';
import './competitive-intelligence.css';

export type CompetitiveProps={
 catalog:Catalog;taxonomy:TaxonomyV2;records:AssessmentRecord[];coverage:CoverageCell[];
 dataset:LandscapeDataset;evidenceContext:EvidenceDetailContext;
};
type Verification={valid:boolean;reason:string|null};
const stateText:Record<ProductLeaf['state'],string>={released:'Released path documented','preview-only':'Preview path only','not-established':'No qualifying current path established'};
const names=(products:ProductLeaf[],state:ProductLeaf['state'])=>products.filter(p=>p.state===state).map(p=>p.agent.name).join(', ');

export function CompetitiveSidebar(){
 return <div className="competitive-sidebar">
  <div className="aside-title"><span>COMPETITIVE INTELLIGENCE</span></div>
  <p className="small-note">Compare the work products make possible, then inspect the mechanisms behind them.</p>
  <button className="sidebar-link active" aria-current="page" onClick={()=>document.getElementById('ci-outcome-select')?.focus()}>Outcome comparison</button>
  <a className="sidebar-link" href="#landscape">Category landscape →</a>
  <a className="sidebar-link" href="#evolution">Technology evolution →</a>
  <p className="small-note">Current documented support is separate from historical adoption, trend or exclusivity.</p>
 </div>
}

function PathEvidence({reference,catalog,taxonomy}:{reference:ResolvedLandscapeRef;catalog:Catalog;taxonomy:TaxonomyV2}){
 const {record,path,sourceLinks}=reference,scope=record.scope;
 const leaf=taxonomy.leaves.find(l=>l.id===record.targetId);
 const route=atlasHash({kind:'detail',agentId:record.agentId,targetKind:'v2-leaf',targetId:record.targetId,pathKey:path.key,mode:record.mode,from:'domains'});
 const restrictions=[['Product',scope.product],['Version',scope.version],['Plan',scope.plan],['Platform',scope.platform],['Geography',scope.geography],['Deployment',scope.deployment]] as const;
 return <article className="ci-path" data-ci-record={record.id}>
  <p className="ci-kicker">{catalog.agents.find(a=>a.id===record.agentId)?.name} · {leaf?.name??record.targetId}</p>
  <h5>{record.pathTitle}</h5><p>{record.pathSummary}</p>
  <div className="ci-tags"><span>{modeLabel[record.mode]}</span><span>{lifecycleLabel[record.lifecycle]}</span></div>
  <dl>{restrictions.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v??'Not specified'}</dd></div>)}</dl>
  <p><b>Prerequisites:</b> {scope.prerequisites.join('; ')||'Not specified'}</p>
  <p><b>Permissions:</b> {scope.permissions.join('; ')||'Not specified'}</p>
  <p><b>Limitations:</b> {record.limitations.join('; ')||'Not specified'}</p>
  <p className="small-note">Checked {record.checkedAt} · Record {record.id}</p>
  <ul>{sourceLinks.map((link,i)=><li key={i}><a href={link.href} target="_blank" rel="noopener noreferrer">{link.label} ↗</a></li>)}</ul>
  <a href={route}>Open exact Capability Atlas evidence →</a>
 </article>
}

function ExampleCard({example,catalog,taxonomy}:{example:ResolvedLandscapeExample;catalog:Catalog;taxonomy:TaxonomyV2}){
 const agent=catalog.agents.find(a=>a.id===example.agentId)!;
 return <article className="ci-example" data-ci-example={example.agentId}>
  <p className="ci-kicker">{catalog.categories.find(c=>c.id===agent.categoryId)?.name}</p>
  <h4>{agent.name}</h4>
  <p className="ci-mechanism">{example.how}</p>
  <p className="ci-limits"><b>Conditions & limits:</b> {example.limitations}</p>
  <details className="ci-evidence"><summary>How it is supported <span>{example.resolvedRefs.length} scoped reference{example.resolvedRefs.length===1?'':'s'}</span></summary>
   {example.resolvedRefs.map(ref=><PathEvidence key={ref.record.id} reference={ref} catalog={catalog} taxonomy={taxonomy}/>)}
  </details>
 </article>
}

function ProductPaths({product,catalog,taxonomy}:{product:ProductLeaf;catalog:Catalog;taxonomy:TaxonomyV2}){
 const [expanded,setExpanded]=useState(false);
 return <details className="ci-evidence" data-ci-product={product.agent.id} onToggle={e=>setExpanded(e.currentTarget.open)}><summary>{product.agent.name} · {stateText[product.state]}</summary>
  {expanded&&product.paths.map(ref=><PathEvidence key={ref.record.id} reference={ref} catalog={catalog} taxonomy={taxonomy}/>)}
 </details>;
}

function PrevalenceRow({leaf,catalog,taxonomy,kind}:{leaf:LeafPrevalence;catalog:Catalog;taxonomy:TaxonomyV2;kind:string}){
 return <details className="ci-leaf" data-ci-leaf={leaf.targetId} data-ci-kind={kind}>
  <summary>
   <span><strong>{leaf.name}</strong><small>{leaf.description}</small></span>
   <span className="ci-count">{leaf.released}/{leaf.population} released{leaf.previewOnly>0?' · '+leaf.previewOnly+' preview only':''}</span>
  </summary>
  <div className="ci-leaf-content">
   <p><b>Released path documented:</b> {names(leaf.products,'released')||'None in this selection'}</p>
   <p><b>Preview path only:</b> {names(leaf.products,'preview-only')||'None in this selection'}</p>
   <p><b>No qualifying current path established:</b> {names(leaf.products,'not-established')||'None in this selection'}. Missing evidence does not establish absence or unsupported capability.</p>
   {leaf.products.filter(p=>p.paths.length).map(p=><ProductPaths key={p.agent.id} product={p} catalog={catalog} taxonomy={taxonomy}/>)}
  </div>
 </details>
}

function OutcomePicker({findings,taxonomy,value,onChange}:{findings:ResolvedLandscapeFinding[];taxonomy:TaxonomyV2;value:string;onChange:(s:string)=>void}){
 return <label className="ci-picker"><span>Compare an outcome</span><select id="ci-outcome-select" value={value} onChange={e=>onChange(e.target.value)}>
  {taxonomy.domains.map(d=>{const options=findings.filter(f=>f.domainId===d.id);return options.length?<optgroup key={d.id} label={d.name}>{options.map(f=><option key={f.id} value={f.id}>{f.headline}</option>)}</optgroup>:null;})}
 </select></label>
}

export function CompetitiveIntelligence(props:CompetitiveProps){
 const {catalog,taxonomy,records,coverage,dataset,evidenceContext}=props;
 // Match Landscape's no-stale-frame guard; source context and editorial
 // identity also invalidate projection immediately when changed.
 const verifyInput=useMemo(()=>({catalog,taxonomy,records,coverage}),[catalog,taxonomy,records,coverage]);
 const [verified,setVerified]=useState<{input:typeof verifyInput;value:Verification}|null>(null);
 useEffect(()=>{
  let live=true;
  verifyLandscapeRuntimeSnapshot(verifyInput.catalog,verifyInput.taxonomy,verifyInput.records,verifyInput.coverage)
   .then(value=>{if(live)setVerified({input:verifyInput,value});})
   .catch(()=>{if(live)setVerified({input:verifyInput,value:{valid:false,reason:'Snapshot verification could not be completed.'}});});
  return ()=>{live=false};
 },[verifyInput]);
 return <CompetitiveIntelligenceView {...props} verification={verified?.input===verifyInput?verified.value:null}/>;
}

export function CompetitiveIntelligenceView({catalog,taxonomy,records,coverage,dataset,evidenceContext,verification}:CompetitiveProps&{verification:Verification|null}){
 const [outcomeId,setOutcomeId]=useState(DEFAULT_OUTCOME);
 const [category,setCategory]=useState('all');
 const [agentIds,setAgentIds]=useState<string[]|null>(null);
 const agents=useMemo(()=>selectCompetitiveAgents(catalog,{categoryId:category,agentIds}),[catalog,category,agentIds]);
 const categoryAgents=useMemo(()=>selectCompetitiveAgents(catalog,{categoryId:category,agentIds:null}),[catalog,category]);
 const projectionResult=useMemo(()=>{
  if(!verification?.valid)return {projection:null,findings:[] as ResolvedLandscapeFinding[],error:null};
  try {
   const projection=buildLandscapeProjection(catalog,taxonomy,records,coverage,evidenceContext);
   const composed=projectLandscapeFindings(dataset,projection,evidenceContext);
   if(composed.error||composed.rejected.length||!composed.findings.length)return {projection:null,findings:[] as ResolvedLandscapeFinding[],error:'Reviewed outcome references could not all be resolved. Comparisons are withheld pending review.'};
   return {projection,findings:composed.findings,error:null};
  }catch{return {projection:null,findings:[] as ResolvedLandscapeFinding[],error:'The accepted evidence projection is unavailable. Comparisons are withheld pending review.'};}
 },[catalog,taxonomy,records,coverage,dataset,evidenceContext,verification]);
 const {projection,findings,error}=projectionResult;
 const outcome=findings.find(f=>f.id===outcomeId)??findings[0];
 const leaves=useMemo(()=>projection?buildCompetitivePrevalence(projection,evidenceContext,agents):[],[projection,evidenceContext,agents]);
 const comparison=outcome?compareCompetitiveOutcome(outcome,agents,leaves):null;
 const toggleAgent=(agentId:string,checked:boolean)=>{
  const next=new Set((agentIds===null?categoryAgents.map(a=>a.id):agentIds));
  if(checked)next.add(agentId);else next.delete(agentId);
  setAgentIds([...next]);
 };
 return <div className="competitive">
  <div className="eyebrow">Competitive intelligence / Phase 3B</div>
  <h2 className="detail-heading">What agents have in common, and how they differ</h2>
  <p className="ci-intro">Start with the work you want an agent to do. See which products have a reviewed, named approach, what their approaches enable and which underlying capabilities are broadly documented.</p>
  {!verification&&<p className="notice" role="status">Checking accepted evidence before displaying comparisons…</p>}
  {(verification&&!verification.valid||error)&&<div className="notice" role="status">Competitive Intelligence is withheld because its evidence snapshot or reviewed references require revalidation. <a href="#capability">Browse the underlying Capability Atlas →</a></div>}
  {comparison&&projection&&<>
   <section className="ci-controls" aria-label="Comparison settings">
    <OutcomePicker findings={findings} taxonomy={taxonomy} value={comparison.outcome.id} onChange={setOutcomeId}/>
    <label className="ci-picker"><span>Agent category</span><select aria-label="Agent category" value={category} onChange={e=>{setCategory(e.target.value);setAgentIds(null)}}><option value="all">All categories</option>{catalog.categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
    <details className="ci-agent-picker">
     <summary>Choose products <span>{agents.length} of {categoryAgents.length} selected</span></summary>
     <div className="ci-actions"><button onClick={()=>setAgentIds(null)}>Select all in category</button><button onClick={()=>setAgentIds([])}>Clear</button></div>
     <fieldset><legend className="sr">Products in selected category</legend>{categoryAgents.map(a=><label key={a.id}><input type="checkbox" checked={agents.some(x=>x.id===a.id)} onChange={e=>toggleAgent(a.id,e.target.checked)}/>{a.name}</label>)}</fieldset>
    </details>
    <button className="ci-reset" onClick={()=>{setCategory('all');setAgentIds(null);setOutcomeId(DEFAULT_OUTCOME)}}>Reset comparison</button>
   </section>
   <section className="ci-outcome" aria-labelledby="ci-outcome-heading" data-ci-outcome={comparison.outcome.id}>
    <p className="ci-kicker">Selected outcome · {taxonomy.domains.find(d=>d.id===comparison.outcome.domainId)?.name}</p>
    <h3 id="ci-outcome-heading">{comparison.outcome.headline}</h3>
    {comparison.comparisonState==='shared'?<>
     <h4>Shared purpose in these named examples</h4><p className="ci-enabled">{comparison.examples.length===comparison.outcome.examples.length?comparison.outcome.enabledBehavior:"These selected examples address the same outcome through the distinct documented approaches below. They need not support every variant of the outcome."}</p>
     {comparison.examples.length===comparison.outcome.examples.length&&<><h4>Why it matters</h4><p>{comparison.outcome.significance}</p></>}
    </>:comparison.comparisonState==='single'?<p className="notice">One selected product has a reviewed named example for this outcome. See its documented mechanism below; a shared comparison is not established.</p>:<p className="notice">{agents.length?'No selected product is a reviewed named example of this particular outcome. Explore its underlying capability evidence below; this does not establish absence.':'No products selected. Choose at least one product to inspect its documented approach.'}</p>}
    {!!comparison.examples.length&&<><h4>How the selected products implement it</h4>
     {comparison.examples.length===comparison.outcome.examples.length&&comparison.comparisonState==='shared'&&<p>{comparison.outcome.contrast}</p>}
     <div className="ci-example-grid">{comparison.examples.map((example,i)=><ExampleCard key={example.agentId+':'+i} example={example} catalog={catalog} taxonomy={taxonomy}/>)}</div>
     <p className="ci-boundary"><b>{comparison.examples.length===comparison.outcome.examples.length?"Keep in mind:":"Full finding context (includes examples outside this selection):"}</b> {comparison.outcome.limitations} These are documented mechanisms, not proof of exclusive capabilities.</p>
    </>}
    {comparison.withoutNamedExample.length>0&&<details className="ci-evidence"><summary>Other selected products without a named reviewed mechanism <span>{comparison.withoutNamedExample.length}</span></summary>
     <p>{comparison.withoutNamedExample.map(a=>a.name).join(', ')}. They remain in the underlying prevalence denominator. Lack of a named example is not a capability assessment.</p>
    </details>}
    <details className="ci-evidence"><summary>Underlying capabilities for this outcome <span>Supporting context</span></summary>
     <p>These are the exact granular inputs to the reviewed comparison, not proof that every product with one input can accomplish the complete outcome. {CURRENT_PREVALENCE_LIMIT}</p>
     {comparison.leafPrevalence.map(leaf=><PrevalenceRow key={leaf.targetId} leaf={leaf} kind="outcome" catalog={catalog} taxonomy={taxonomy}/>)}
     <p className="small-note">Interpretation: {comparison.outcome.interpretation} · Reviewed {comparison.outcome.reviewedAt} · {comparison.outcome.reviewRef}</p>
     <a href={'#landscape/'+comparison.outcome.domainId}>Read the related reviewed Landscape finding →</a>
    </details>
   </section>
   <section className="ci-current" aria-labelledby="ci-current-heading">
    <h3 id="ci-current-heading">Which capabilities are widely documented today?</h3>
    <p>These frequently documented functions offer a starting point for comparing products. Counts are for the same granular definition in the selected cohort, including scope restrictions; alternate paths are counted only once per product.</p>
    {agents.length>0&&leaves.some(l=>l.released>0)?<div className="ci-top-grid">{leaves.filter(l=>l.released>0).slice(0,3).map(l=><article key={l.targetId} className="ci-top"><h4>{l.name}</h4><p>{l.description}</p><p className="ci-breadth">{l.released} of {l.population} selected products have a documented released path.</p></article>)}</div>:<p className="small-note">{agents.length?"No qualifying released paths were established for this selection. Preview and unresolved paths are shown in the inventory.":"Select products to see current breadth."}</p>}
    <p className="ci-boundary">{CURRENT_PREVALENCE_LIMIT} A product may have different plan, permission or deployment restrictions; no qualifying path is not evidence of absence.</p>
    <details className="ci-evidence ci-inventory"><summary>Explore current breadth across all 56 granular capabilities <span>12 domains</span></summary>
     {taxonomy.domains.map(d=><details key={d.id} data-ci-domain={d.id} className="ci-domain">
      <summary>{d.name}</summary>
      {leaves.filter(l=>l.domainId===d.id).map(l=><PrevalenceRow key={l.targetId} leaf={l} kind="inventory" catalog={catalog} taxonomy={taxonomy}/>)}
     </details>)}
    </details>
   </section>
   <section className="ci-trend"><h3>Are these becoming standard?</h3><p>{TREND_LIMIT} Review dated changes separately before concluding that a capability is spreading across products.</p><a href="#evolution">Explore Technology Evolution →</a></section>
  </>}
 </div>;
}
