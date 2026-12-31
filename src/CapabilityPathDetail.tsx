import React from 'react';
import type {EvidenceDetailContext,RecordEvidenceDetail,CapabilityPathEvidenceDetail} from './capability-evidence-detail';
import type {ScopeSelection} from './capability-assessment';
import type {AssessmentRecord,CoverageCell} from './capability-assessment-contract';
import {atlasHash,returnAtlasRoute,evidenceForRoute} from './atlas-routing';
import type {ControlLens} from './capability-controls-view';
import type {AtlasDetailRoute,AtlasRoute} from './atlas-routing';
import type {EvidenceAgePolicy} from './capability-atlas-view';
import {modeLabel,evidenceLabel,lifecycleLabel,statusLabel,agePolicyLabel} from './capability-atlas-view';

type Props={route:AtlasDetailRoute;context:EvidenceDetailContext;records:AssessmentRecord[];coverage:CoverageCell[];controlLens?:ControlLens;scope?:ScopeSelection;agePolicy?:EvidenceAgePolicy;onReturn?:(r:AtlasRoute)=>void};
function EvidenceRecord({detail}:{detail:RecordEvidenceDetail}){
 const {record:r}=detail;
 return <article className="atlas-v2-record"><h4>{r.pathTitle}</h4>
  <p>{r.pathSummary}</p><p>{r.evidenceNote}</p>
  <div className="atlas-v2-badges"><span className="atlas-v2-chip">Recorded mode: {modeLabel[r.mode]}</span><span className="atlas-v2-chip">{evidenceLabel[r.evidenceState]}</span><span className="atlas-v2-chip">{lifecycleLabel[r.lifecycle]}</span><span className="atlas-v2-chip">{r.assertion} assertion</span></div>
  <dl className="atlas-v2-scope"><div><dt>Source publication</dt><dd>{r.sourcePublishedAt??'Not specified'}</dd></div><div><dt>Observed event</dt><dd>{r.observedEventDate??'Not specified'}</dd></div><div><dt>Evidence checked</dt><dd>{r.checkedAt}</dd></div><div><dt>Provenance</dt><dd>{detail.qualification.replaceAll('-',' ')}</dd></div></dl>
  <p><b>Limitations:</b> {r.limitations.length?r.limitations.join('; '):'Not specified'}</p>
  <p className="small-note"><b>Review:</b> {r.reviewRef||'No review reference'}</p>
  {detail.resolution!=='resolved'?<p className="notice">Source evidence unresolved — no support asserted or clickable source link.</p>:detail.references.map((ref,i)=><p className="small-note" key={i}>{ref.state==='resolved'?<><a href={ref.link.href} target="_blank" rel="noopener noreferrer">Official source ↗</a>{ref.locator?' · '+ref.locator:''} · {ref.role==='legacy-context'?'Legacy context only':'Scoped documentary evidence'}</>:<>Source unavailable: {ref.reason}</>}</p>)}
 </article>
}
function PathDetail({path}:{path:CapabilityPathEvidenceDetail}){
 const scope=path.scope;
 return <section className="atlas-v2-theme atlas-path-detail" data-path={path.pathKey}><h3>Scoped implementation path</h3><p className="small-note">Path identity: {path.pathKey}</p>
  <div className="atlas-v2-badges"><span className="atlas-v2-chip">{statusLabel[path.freshness==='stale'?'unverified':path.status]}</span><span className="atlas-v2-chip">{path.freshness}</span><span className="atlas-v2-chip">{path.applicability.replaceAll('-',' ')}</span></div><p>{path.reason}</p><p className="small-note">Last evidence check {path.lastEvidenceCheck??'not established'}. Recorded evidence is not runtime verification.</p>
  <dl className="atlas-v2-scope">{([['Product',scope.product],['Version',scope.version],['Plan',scope.plan],['Platform',scope.platform],['Geography',scope.geography],['Deployment',scope.deployment]] as const).map(([name,value])=><div key={name}><dt>{name}</dt><dd>{value??'Not specified'}</dd></div>)}</dl>
  <p><b>Prerequisites:</b> {scope.prerequisites.length?scope.prerequisites.join('; '):'Not specified'}</p><p><b>Permissions:</b> {scope.permissions.length?scope.permissions.join('; '):'Not specified'}</p>
  {path.modes.map(mode=><section className={'atlas-v2-mode '+mode.mode} key={mode.mode}><h4>{modeLabel[mode.mode]}</h4><div className="atlas-v2-badges"><span className="atlas-v2-chip">{statusLabel[mode.freshness==='stale'?'unverified':mode.status]}</span><span className="atlas-v2-chip">{mode.freshness}</span></div>
    {mode.freshness==='stale'&&<p className="notice">Age-stale under the selected display policy. Original reviewed record and source retained; current support not established, not unsupported.</p>}<p className="small-note">Mode evidence checked {mode.lastEvidenceCheck??'not established'} · {mode.documentedCurrent?'Documented released path in this scope (not runtime-tested)':'Current released support not established by this path'}</p>
    {mode.reason&&<p className="notice">{mode.reason}</p>}{mode.records.map(r=><EvidenceRecord key={r.record.id} detail={r}/>)}
  </section>)}
  {!path.modes.length&&<p className="notice">No qualified mode — unverified, not unsupported.</p>}
  {([['Planned metadata — not released',path.plannedMetadata],['Historical evidence — not current',path.historicalEvidence],['Unqualified metadata — no support asserted',path.unqualifiedMetadata]] as const).map(([title,items])=>items.length>0&&<section className="atlas-v2-path-history" key={title}><h4>{title}</h4>{items.map(r=><EvidenceRecord key={r.record.id} detail={r}/>)}</section>)}
 </section>
}
export function CapabilityPathDetail({route,context,records,coverage,controlLens,scope,agePolicy,onReturn}:Props){
 const model=evidenceForRoute(context,records,coverage,route,scope,agePolicy);
 const probe=route.controlProbeId?controlLens?.probes.find(p=>p.id===route.controlProbeId&&p.action===route.controlAction&&p.targetKind===route.targetKind&&p.targetId===route.targetId):undefined;
 const back=returnAtlasRoute(route);const returnName=route.from==='compare'?'comparison':route.from==='domains'?'domain browser':route.from==='controls'?'controllability':'agent profile';
 const returnLink=<a className="back atlas-v2-detail-back" href={atlasHash(back)} onClick={e=>{if(onReturn&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&e.button===0){e.preventDefault();onReturn(back)}}}>← Back to {returnName}</a>;
 return <div className="atlas-v2 atlas-v2-detail">
  {returnLink}<div className="eyebrow">SCOPED CAPABILITY EVIDENCE / {route.targetKind}</div>
  <h2 id="atlas-detail-heading" tabIndex={-1} className="detail-heading">{model.state==='resolved'?model.agentName+' · '+(probe?probe.action+': ':'')+model.target.name:'Capability detail unavailable'}</h2>
  <p className="small-note atlas-v2-age-status" role="status">{agePolicyLabel(agePolicy)}</p>{model.state==='unresolved'?<p className="notice">{model.reason} Return to a valid profile, domain or comparison.</p>:<>
   {probe&&<section className="notice" aria-label="Exact control probe"><b>Control action: {probe.action} · {probe.id}</b><p>{probe.definition}</p><p><b>Required evidence:</b> {probe.evidenceRequired}</p><p><b>Exclusions:</b> {probe.exclusions}</p><p>{probe.rationale}</p></section>}<p className="positioning">{model.target.description}</p>{model.target.exclusions.length>0&&<p className="small-note">Excludes: {model.target.exclusions.join('; ')}</p>}
   <p className="small-note">Exact target: {route.targetKind} / {route.targetId} · agent {route.agentId}{route.mode?' · mode '+modeLabel[route.mode]:''}</p>
   <section className="notice"><b>Research coverage: </b>{model.coverage?model.coverage.status.replaceAll('-',' '):'Outside frozen research scope — unassessed'}{model.coverage?.checkedAt?' · Checked '+model.coverage.checkedAt:''}
    {model.coverage?.reviewRef?' · Independently reviewed disposition':model.coverage?' · No independent review recorded':''}
    {model.coverage?.lastSuccessAt?<p>Last successful completed check: {model.coverage.lastSuccessAt}</p>:<p>No completed successful check recorded.</p>}
    {model.unverifiedReason&&<p>{model.unverifiedReason}</p>}{model.coverage?.limitations.length?<p>Research limitations: {model.coverage.limitations.join('; ')}</p>:null}{model.coverage?.nextAction&&<><p>Research follow-up recorded at check: {model.coverage.nextAction}</p>{model.coverage.reviewRef&&<p className="small-note">Original check wording is retained. The disposition was subsequently independently reviewed; a recorded review step may already be complete, while unresolved research gaps remain.</p>}</>}
   </section>
   {!model.paths.length&&<p className="empty">No independently reviewed scoped path established. Unknown is not unsupported.</p>}{model.paths.map(p=><PathDetail key={p.key} path={p}/>)}
   <section className="atlas-v2-theme"><h3>Related historical context</h3><p className="small-note">Release mappings and legacy documentation are context only, not evidence of this scoped path or derived leaf support.</p>
    {!model.relatedLegacyHistory.length&&!model.relatedLegacyDocuments.length&&<p className="empty">No related legacy records.</p>}
    {model.relatedLegacyHistory.map((h,i)=><article className="atlas-v2-record" key={h.change.id+':'+i}><strong>{h.release.title} · {h.release.date}</strong><p>{h.change.title} — {h.change.summary}</p><p className="small-note">{h.label} · {h.relationship} · {h.release.status}</p><a href={'#agent/'+encodeURIComponent(h.release.agentId)+'/release/'+encodeURIComponent(h.release.id)}>Open historical release →</a>{h.href&&<> · <a href={h.href} target="_blank" rel="noopener noreferrer">Official source ↗</a></>}</article>)}
    {model.relatedLegacyDocuments.map((d,i)=><article className="atlas-v2-record" key={d.observation.id+':'+i}><strong>{d.observation.title}</strong><p>{d.observation.summary}</p><p className="small-note">{d.label} · {d.relationship} · Checked {d.observation.checkedAt}</p>{d.href&&<a href={d.href} target="_blank" rel="noopener noreferrer">Official source ↗</a>}</article>)}
   </section>
  </>}{returnLink}
 </div>
}
