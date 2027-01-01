// TL10/TL11: narrative outcome exploration over reviewed semantic findings.
// Facts, eligibility, and source URLs come from the shared exact-evidence projection.
import React,{useEffect,useMemo,useState} from 'react';
import type {Catalog} from './types';
import type {TaxonomyV2} from './capability-profile';
import type {AssessmentRecord,CoverageCell} from './capability-assessment-contract';
import type {EvidenceDetailContext} from './capability-evidence-detail';
import {modeLabel,evidenceLabel,lifecycleLabel,statusLabel} from './capability-atlas-view';
import {atlasHash,routeHash} from './atlas-routing';
import {buildLandscapeProjection,projectLandscapeFindings,verifyLandscapeRuntimeSnapshot} from './technology-landscape';
import type {LandscapeDataset,LandscapeProjection,ResolvedLandscapeFinding,ResolvedLandscapeExample,ResolvedLandscapeRef} from './technology-landscape';
import './technology-landscape.css';

type NavigationProps={taxonomy:TaxonomyV2;selectedDomain?:string;selectDomain:(id?:string)=>void};
type Props=NavigationProps&{
 catalog:Catalog;records:AssessmentRecord[];coverage:CoverageCell[];dataset:LandscapeDataset;
 evidenceContext:EvidenceDetailContext;
};
const shortCategory:Record<string,string>={managed:'Managed','self-hosted':'Self-hosted',emerging:'Emerging'};
const categoryName=(id:string,catalog:Catalog)=>shortCategory[id]??catalog.categories.find(c=>c.id===id)?.name??id;
const domainName=(id:string,taxonomy:TaxonomyV2)=>taxonomy.domains.find(d=>d.id===id)?.name??id;
const dateText=(v:string|null)=>v??'Not specified';
const linksFor=(example:ResolvedLandscapeExample)=>example.resolvedRefs;
const modeStatus=(r:ResolvedLandscapeRef)=>statusLabel[r.mode.status];

export function LandscapeSidebar({taxonomy,selectedDomain,selectDomain}:NavigationProps){
 return <div className="landscape-sidebar">
  <div className="aside-title"><span>TECHNOLOGY LANDSCAPE</span></div>
  <p className="small-note">Understand what agents let you do. Start with the comparison, then explore the underlying topics.</p>
  <button className={'sidebar-link '+(!selectedDomain?'active':'')} aria-current={!selectedDomain?'page':undefined} onClick={()=>selectDomain()}>All topics · Overview</button>
  <div className="group"><h2>Explore by domain</h2>{taxonomy.domains.map(domain=><button key={domain.id} className={'sidebar-link '+(selectedDomain===domain.id?'active':'')} aria-current={selectedDomain===domain.id?'page':undefined} onClick={()=>selectDomain(domain.id)}>{domain.name}</button>)}</div>
  <p className="small-note">Comparisons are documented, named examples. Coverage gaps are not evidence that a capability is absent.</p>
 </div>
}

function ScopeEvidence({reference,taxonomy,projection}:{reference:ResolvedLandscapeRef;taxonomy:TaxonomyV2;projection:LandscapeProjection}){
 const {record,path,sourceLinks}=reference,scope=record.scope;
 const leaf=projection.leafById.get(record.targetId);
 const route=atlasHash({kind:'detail',agentId:record.agentId,targetKind:'v2-leaf',targetId:record.targetId,pathKey:path.key,mode:record.mode,from:'domains'});
 return <article className="landscape-reference" data-record-id={record.id} data-scoped-path={path.key}>
  <p className="landscape-micro">{leaf?domainName(leaf.domainId,taxonomy):'Granular capability'} · {leaf?.name??record.targetId}</p>
  <h5>{projection.agentById.get(record.agentId)?.name??record.agentId} · {record.pathTitle}</h5>
  <p>{record.pathSummary}</p>
  <div className="landscape-tags">
   <span className="landscape-chip">{modeLabel[record.mode]}</span><span className="landscape-chip">{lifecycleLabel[record.lifecycle]}</span>
   <span className="landscape-chip">{evidenceLabel[record.evidenceState]}</span><span className="landscape-chip">{modeStatus(reference)}</span>
  </div>
  <dl className="landscape-scope">
   {([['Product',scope.product],['Version',scope.version],['Plan',scope.plan],['Platform',scope.platform],['Geography',scope.geography],['Deployment',scope.deployment],['Scope filter',path.applicability==='not-filtered'?'Not filtered; requirements below apply':path.applicability.replaceAll('-',' ')],['Evidence freshness',path.freshness],['Evidence checked',record.checkedAt],['Path evidence check',path.lastEvidenceCheck]] as const).map(([name,value])=><div key={name}><dt>{name}</dt><dd>{dateText(value)}</dd></div>)}
  </dl>
  <p><b>Prerequisites:</b> {scope.prerequisites.length?scope.prerequisites.join('; '):'Not specified'}</p>
  <p><b>Permissions:</b> {scope.permissions.length?scope.permissions.join('; '):'Not specified'}</p>
  <p><b>Limitations:</b> {record.limitations.length?record.limitations.join('; '):'Not specified'}</p>
  <p className="small-note"><b>Record:</b> {record.id} · <b>Source review:</b> {record.reviewRef}</p>
  <ul className="landscape-source-list">
   {sourceLinks.map((link,i)=><li key={link.href+':'+i}><a href={link.href} target="_blank" rel="noopener noreferrer">{link.label} ↗</a><span>{link.href}</span></li>)}
  </ul>
  <a className="landscape-link" href={route}>Open exact Capability Atlas evidence →</a>
 </article>
}

function ExampleSummary({example,projection}:{example:ResolvedLandscapeExample;projection:LandscapeProjection}){
 const refs=linksFor(example);
 const name=projection.agentById.get(example.agentId)?.name??example.agentId;
 const preview=refs.some(r=>r.record.lifecycle==='beta-preview');
 const conditional=refs.some(r=>r.mode.status==='conditional'||r.record.evidenceState==='documented-conditional'||r.record.scope.prerequisites.length>0||r.record.scope.permissions.length>0);
 return <div className="landscape-example" data-agent-id={example.agentId}>
  <div className="landscape-example-name"><h5>{name}</h5>{preview&&<span className="landscape-chip landscape-preview">Includes preview</span>}</div>
  <p>{example.how}</p>
  <p className="landscape-limits"><b>{conditional?'Conditions & limits':'Limits'}:</b> {example.limitations}</p>
 </div>
}

function FindingCard({finding,catalog,taxonomy,projection,dataset,featured=false}:{finding:ResolvedLandscapeFinding;catalog:Catalog;taxonomy:TaxonomyV2;projection:LandscapeProjection;dataset:LandscapeDataset;featured?:boolean}){
 return <article className={'landscape-finding'+(featured?' landscape-featured':'')} data-finding-id={finding.id} aria-labelledby={'landscape-finding-'+finding.id}>
  <div className="landscape-finding-kicker"><span>{featured?'Featured comparison':'Outcome'}</span><span>{domainName(finding.domainId,taxonomy)}{finding.relatedDomainIds.length?' · '+finding.relatedDomainIds.map(d=>domainName(d,taxonomy)).join(', '):''}</span></div>
  <h3 id={'landscape-finding-'+finding.id}>{finding.headline}</h3>
  <p className="landscape-enabled">{finding.enabledBehavior}</p>
  <div className="landscape-why"><strong>Why it matters</strong><p>{finding.significance}</p></div>
  <h4 className="landscape-group-title">How the approaches differ</h4>
  <p className="landscape-contrast">{finding.contrast}</p>
  <div className="landscape-comparison">
   {catalog.categories.map(category=>{
    const examples=finding.examples.filter(e=>e.categoryId===category.id);
    return <section className={'landscape-category-example landscape-category-'+category.id} key={category.id} data-category-id={category.id} aria-label={categoryName(category.id,catalog)+' named examples'}>
     <h4>{categoryName(category.id,catalog)}</h4>
     {examples.length?examples.map((example,i)=><ExampleSummary key={example.agentId+':'+i} example={example} projection={projection}/>):<p className="landscape-gap">No comparable named example in this finding. That does not establish absence.</p>}
    </section>
   })}
  </div>
  <p className="landscape-boundary"><b>Keep in mind:</b> {finding.limitations}</p>
  <details className="landscape-disclosure landscape-evidence">
   <summary>Inspect evidence and provenance <span>{finding.examples.reduce((n,e)=>n+e.resolvedRefs.length,0)} exact references</span></summary>
   <div className="landscape-disclosure-content">
    <p className="small-note">{finding.interpretation==='direct-paraphrase'?'Direct paraphrase':'Bounded synthesis'} · Independent review {finding.reviewedAt} · {finding.reviewRef}</p>
    <p className="small-note landscape-snapshot">Reference baseline: <code>{dataset.baselineCommit}</code><br/>Composed evidence fingerprint: <code>{dataset.composedFingerprint}</code></p>
    {finding.examples.flatMap(e=>linksFor(e)).map((ref,i)=><ScopeEvidence key={ref.record.id+':'+i} reference={ref} taxonomy={taxonomy} projection={projection}/>)}
   </div>
  </details>
 </article>
}

function DomainCoverage({domainId,projection,catalog}:{domainId:string;projection:LandscapeProjection;catalog:Catalog}){
 const rows=projection.rows.filter(row=>row.domainId===domainId);
 return <details className="landscape-disclosure landscape-domain-coverage">
  <summary>Review agent coverage and gaps <span>All three categories</span></summary>
  <div className="landscape-disclosure-content">
   <p className="small-note">Research status, not a capability score. Reviewed cells may still lack material evidence. Released/preview paths are documented possibilities, not live execution tests or a claim of support for every scope.</p>
   {catalog.categories.map(c=><section key={c.id} data-coverage-category={c.id} className="landscape-coverage-category">
    <h5>{categoryName(c.id,catalog)}</h5>
    <ul>{rows.filter(r=>r.categoryId===c.id).map(r=><li key={r.agentId} data-agent-domain={r.agentId+':'+r.domainId} className="landscape-coverage-row">
      <a href={routeHash({view:'capability',atlas:{kind:'agents',agentId:r.agentId}})}>{projection.agentById.get(r.agentId)?.name??r.agentId} →</a>
      <span>{r.reviewed}/{r.total} leaf cells reviewed · {r.currentOrPreview} qualified released/preview · {r.noMaterial} no material</span>
    </li>)}</ul>
   </section>)}
  </div>
 </details>
}

function LandscapeTakeaways({findings,taxonomy,selectDomain}:{findings:ResolvedLandscapeFinding[];taxonomy:TaxonomyV2;selectDomain:(id?:string)=>void}){
 const distinct:ResolvedLandscapeFinding[]=[];
 for(const f of findings){
  if(!distinct.some(x=>x.domainId===f.domainId)&&new Set(f.examples.map(e=>e.categoryId)).size>1) distinct.push(f);
  if(distinct.length===4)break;
 }
 if(!distinct.length)return null;
 return <section className="landscape-takeaways" aria-label="Landscape takeaways">
  <h3>Landscape takeaways</h3>
  <div className="landscape-takeaway-grid">{distinct.map(f=><article key={f.id} data-takeaway-id={f.id} className="landscape-takeaway">
   <p className="landscape-micro">{domainName(f.domainId,taxonomy)}</p>
   <h4>{f.headline}</h4><p>{f.contrast}</p>
   <button className="text-button" onClick={()=>selectDomain(f.domainId)}>Explore the examples →</button>
  </article>)}</div>
 </section>
}

function CategoryContext({catalog,findings}:{catalog:Catalog;findings:ResolvedLandscapeFinding[]}){
 return <section aria-label="Agent categories" className="landscape-category-context">
  {catalog.categories.map(c=>{
   const contributing=new Set(findings.flatMap(f=>f.examples.filter(e=>e.categoryId===c.id).map(e=>e.agentId)));
   return <article className={'landscape-context-tile landscape-category-'+c.id} key={c.id} data-landscape-category={c.id}>
    <h3>{categoryName(c.id,catalog)}</h3><p>{c.description}</p>
    <details className="landscape-roster"><summary>Agents in this category</summary><ul>{catalog.agents.filter(a=>a.categoryId===c.id).map(a=><li key={a.id}><a href={routeHash({view:'agent',id:a.id})}>{a.name} →</a>{contributing.has(a.id)?null:<small>Not a named finding example</small>}</li>)}</ul></details>
   </article>
  })}
 </section>
}

type SnapshotVerification={valid:boolean;reason:string|null};
export function TechnologyLandscape(props:Props){
 const {catalog,taxonomy,records,coverage}=props;
 const input=useMemo(()=>({catalog,taxonomy,records,coverage}),[catalog,taxonomy,records,coverage]);
 const [verified,setVerified]=useState<{input:typeof input;value:SnapshotVerification}|null>(null);
 useEffect(()=>{
  let live=true;
  verifyLandscapeRuntimeSnapshot(input.catalog,input.taxonomy,input.records,input.coverage).then(value=>{
   if(live)setVerified({input,value});
  }).catch(()=>{
   if(live)setVerified({input,value:{valid:false,reason:'Snapshot verification could not be completed; narrative findings require revalidation.'}});
  });
  return ()=>{live=false};
 },[input]);
 // A short verification placeholder may have constrained the initial scroll.
 // Once the narrative is present, align the main panel again only if focus
 // remains there; don't interrupt a user who has already navigated elsewhere.
 useEffect(()=>{
  if(verified?.input!==input)return;
  const main=document.getElementById('detail');
  if(!main||document.activeElement!==main)return;
  const frame=requestAnimationFrame(()=>{if(document.activeElement===main)main.scrollIntoView({block:'start',behavior:'auto'})});
  return ()=>cancelAnimationFrame(frame);
 },[input,verified]);
 // Identity guard avoids one-frame display of stale results when source inputs change.
 return <TechnologyLandscapeView {...props} snapshotVerification={verified?.input===input?verified.value:null}/>;
}

// Presentation receives a verified/withheld state from the runtime hash check.
// This separation also supports deterministic SSR tests of both outcomes.
export function TechnologyLandscapeView({catalog,taxonomy,records,coverage,dataset,evidenceContext,selectedDomain,selectDomain,snapshotVerification}:Props&{snapshotVerification:SnapshotVerification|null}){
 const result=useMemo(()=>{
  try {
   if(!snapshotVerification)return {projection:null,findings:[] as ResolvedLandscapeFinding[],rejected:[],error:null};
   if(!snapshotVerification.valid)return {projection:null,findings:[] as ResolvedLandscapeFinding[],rejected:[],error:snapshotVerification.reason??'The evidence snapshot changed; narrative findings are withheld pending revalidation.'};
   const projection=buildLandscapeProjection(catalog,taxonomy,records,coverage,evidenceContext);
   return {projection,...projectLandscapeFindings(dataset,projection,evidenceContext)};
  } catch {
   return {projection:null,findings:[] as ResolvedLandscapeFinding[],rejected:[],error:'The accepted evidence projection is unavailable. Narrative findings are withheld until it can be reviewed.'};
  }
 },[catalog,taxonomy,records,coverage,dataset,evidenceContext,snapshotVerification]);
 const {projection,findings,rejected,error}=result;
 const featured=!selectedDomain?findings[0]:undefined;
 const domains=selectedDomain?[...taxonomy.domains.filter(d=>d.id===selectedDomain),...taxonomy.domains.filter(d=>d.id!==selectedDomain)]:taxonomy.domains;
 return <div className="landscape">
  <div className="eyebrow">Technology landscape / Phase 3B</div>
  <h2 className="detail-heading">What different agents make possible</h2>
  <p className="landscape-intro">Compare ways of working across managed, self-hosted and emerging agents, using reviewed documentary examples rather than support scores.</p>
  {!selectedDomain&&<LandscapeTakeaways findings={findings} taxonomy={taxonomy} selectDomain={selectDomain}/>}
  {!snapshotVerification&&<p className="notice" role="status">Checking the accepted evidence snapshot before showing reviewed narrative findings…</p>}
  {error&&<p className="notice" role="status">{error} <a href="#capability">Open the Capability Atlas for underlying evidence →</a></p>}
  {rejected.length>0&&<p className="notice" role="status">Some narrative findings are withheld because their reviewed evidence could not be resolved. They require revalidation; this does not establish unsupported capabilities.</p>}
  {projection&&<>
   {featured&&<FindingCard finding={featured} catalog={catalog} taxonomy={taxonomy} dataset={dataset} projection={projection} featured/>}
   {!findings.length&&!error&&<p className="notice">No reviewed narrative findings are available at this snapshot. Explore research coverage below; it is not evidence of absence.</p>}
   <div className="landscape-topic-heading"><div><h3>Explore the work, not just the capabilities</h3><p>Open a topic for named examples, what they enable and the evidence behind them.</p></div>{selectedDomain&&<button className="back" onClick={()=>selectDomain()}>← All topics</button>}</div>
   <div className="landscape-domains">{domains.map(domain=>{
    const domainFindings=findings.filter(f=>f.domainId===domain.id);
    const visibleFindings=domainFindings.filter(f=>f.id!==featured?.id);
    const relatedFindings=findings.filter(f=>f.domainId!==domain.id&&f.relatedDomainIds.includes(domain.id));
    const hasComparison=domainFindings.some(f=>new Set(f.examples.map(e=>e.categoryId)).size>1);
    const state=error?'Narrative withheld pending review':domainFindings.length?(hasComparison?'Named comparative findings':'Named examples; cross-category contrast not established'):relatedFindings.length?'Related findings; no standalone comparison':'Insufficient reviewed synthesis for a comparison';
    return <details key={domain.id} open={selectedDomain===domain.id?true:undefined} className="landscape-domain" data-landscape-domain={domain.id} data-finding-state={domainFindings.length?'findings':'gap'}>
     <summary><span><strong>{domain.name}</strong><small>{domainFindings[0]?.headline??(relatedFindings.length?'Related examples are available.':state)}</small></span><span className="landscape-domain-state">{state}</span></summary>
     <div className="landscape-domain-content">
      {!hasComparison&&<p className="landscape-domain-gap">{error?'The reviewed narrative for this domain is unavailable until the evidence snapshot is revalidated.':'No standalone cross-category comparison is established in this domain.'} This does not imply unsupported capability or lack of user value.</p>}
      {featured?.domainId===domain.id&&<p className="small-note">The featured comparison is shown above.</p>}
      {visibleFindings.map(f=><FindingCard key={f.id} finding={f} catalog={catalog} taxonomy={taxonomy} dataset={dataset} projection={projection}/>)}
      {relatedFindings.length>0&&<div className="landscape-related"><b>Related outcomes in other domains:</b>{relatedFindings.map(f=><button className="text-button" key={f.id} onClick={()=>selectDomain(f.domainId)}>{f.headline} →</button>)}</div>}
      <DomainCoverage domainId={domain.id} projection={projection} catalog={catalog}/>
     </div>
    </details>
   })}</div>
   <section className="landscape-category-section"><h3>Who is in the landscape?</h3><CategoryContext catalog={catalog} findings={findings}/><p className="landscape-context-note">These are market classifications. Individual products may differ; named examples do not establish category-wide defaults or exclusive capabilities.</p></section>
   <details className="landscape-disclosure landscape-inventory"><summary>Evidence inventory & scope <span>Supporting detail</span></summary><div className="landscape-disclosure-content">
    <p>All {catalog.agents.length} roster agents and {taxonomy.domains.length} granular domains are represented. The denominator is {projection.summary.total} agent–leaf cells across {projection.summary.agentDomainRows} agent–domain combinations.</p>
    <p>{projection.summary.reviewed} reviewed dispositions · {projection.summary.material} with material documentary evidence · {projection.summary.currentOrPreview} qualifying current/preview · {projection.summary.noMaterial} without material evidence.</p>
    <p className="small-note">Material, reviewed and qualifying are not synonymous. The canonical profile, control probes and model-provider facet remain separate. No runtime testing, adoption, performance or commercialization claims are made.</p>
    <p className="small-note landscape-snapshot">Reference baseline: <code>{dataset.baselineCommit}</code><br/>Fingerprint: <code>{dataset.composedFingerprint}</code></p>
   </div></details>
  </>}
 </div>
}
