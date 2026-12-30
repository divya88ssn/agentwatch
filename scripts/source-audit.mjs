const latest=(entries)=>[...entries].sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id))[0]??null;
const record=e=>e?{id:e.id,date:e.date,status:e.status}:null;
export function inventory(catalog, releases, changes, market) {
  const analysis = new Map(changes.releaseAnalyses.map(a=>[a.releaseId,a]));
  const rows=catalog.agents.flatMap(agent=>agent.sources.map(source=>{
    const entries=releases.entries.filter(e=>e.sourceId===source.id);
    const selected=entries.map(e=>analysis.get(e.id)).filter(Boolean);
    const current=market.agents.find(a=>a.agentId===agent.id)?.observations.filter(o=>o.sourceUrl===source.url)??[];
    const prior=releases.coverage[source.id]??{};
    return {sourceId:source.id,agentId:agent.id,agent:agent.name,categoryId:agent.categoryId,method:source.method,sourceUrl:source.url,
      published:{releaseCount:entries.length,latestDatedRecord:record(latest(entries)),latestReleasedRecord:record(latest(entries.filter(e=>e.status==='released'))),
        analyzedCount:selected.length,latestAnalysisCheck:selected.map(a=>a.checkedAt).sort().at(-1)??null,
        exactUrlCurrentObservationCount:current.length,latestObservationCheck:current.map(a=>a.checkedAt).sort().at(-1)??null},
      prior:{checkedAt:prior.checkedAt??null,lastSuccessAt:prior.lastSuccessAt??null,status:prior.status??'unknown',detail:prior.detail??'No recorded release coverage'}};
  }));
  if(new Set(rows.map(x=>x.sourceId)).size!==rows.length) throw Error('duplicate source IDs');
  return rows;
}
const dateTime=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x.slice(0,10);
const validDate=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const dateOrTime=x=>validDate(x)||dateTime(x);
const text=x=>typeof x==='string'&&x.trim().length>0;
const easternDate=at=>{
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(at)).map(x=>[x.type,x.value]));
 return parts.year+'-'+parts.month+'-'+parts.day;
};
function weeklyWindow(audit){
 const mode=audit.runType??'scheduled-window';
 const day=new Date(audit.date+'T00:00:00Z');
 if(day.getUTCDay()!==1)throw Error('weekly audit key must be Eastern Monday');
 const next=new Date(day.getTime()+7*86400000).toISOString().slice(0,10);
 const start=easternDate(audit.startedAt),finish=easternDate(audit.finishedAt);
 if(start<audit.date||start>=next||finish<start||finish>=next)throw Error('weekly audit interval outside keyed Eastern week');
 if(!['scheduled-window','recovery'].includes(mode))throw Error('invalid weekly run type');
 if(mode==='scheduled-window'&&(start!==audit.date||audit.recoveryReason!==undefined))throw Error('scheduled-window must start on keyed Eastern Monday; use explicit recovery for delayed attempt');
 if(mode==='recovery'&&!text(audit.recoveryReason))throw Error('recovery requires reason and same Eastern week');
 if((audit.delayedFinishReason!==undefined&&!text(audit.delayedFinishReason))||(finish!==start&&!text(audit.delayedFinishReason)))throw Error('cross-day finish needs explicit reason');
 return {runType:mode,recoveryReason:mode==='recovery'?audit.recoveryReason:null,delayedFinishReason:audit.delayedFinishReason??null};
}

const url=x=>{try{const u=new URL(x);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password}catch{return false}};
const acceptedStatuses=['checked','partial','failed','not-attempted'];
const outcomes=['material-change','no-material-change','undetermined'];
export function buildReport({catalog,releases,changes,market,baseSha,audit,previousReport,baseline=false,rehearsal=false}){
  if(baseline&&rehearsal)throw Error('baseline and rehearsal are mutually exclusive');
  if(!/^[0-9a-f]{40}$/.test(baseSha))throw Error('exact accepted SHA required');
  const inv=inventory(catalog,releases,changes,market);
  const priorRows=new Map((previousReport?.rows??[]).map(r=>[r.sourceId,r]));
  
  if(!baseline&&!['not-created','pending-review','review-blocked'].includes(audit?.candidateStatus))throw Error('candidate state required');
  let date=baseline?market.assessedAt:audit?.date;
  if(!validDate(date))throw Error('invalid report date');
  if(!baseline&&(!dateTime(audit.startedAt)||!dateTime(audit.finishedAt)||Date.parse(audit.startedAt)>Date.parse(audit.finishedAt)))throw Error('run interval required');
  const window=baseline?null:rehearsal?{runType:'development-rehearsal',recoveryReason:null,delayedFinishReason:null}:weeklyWindow(audit);
  if(previousReport){
    if(!['historical-baseline','weekly-audit'].includes(previousReport.kind))throw Error('rehearsal or unknown report cannot serve as weekly predecessor');
    const historyBaseline=previousReport.kind==='historical-baseline';
    if(baseline||!validDate(previousReport.date)||previousReport.date>=date||(!historyBaseline&&(!dateTime(previousReport.finishedAt)||Date.parse(previousReport.finishedAt)>Date.parse(audit.startedAt))))throw Error('previous audit must precede this run');
    const priorCutoff=historyBaseline?Date.parse(previousReport.date)+86400000-1:Date.parse(previousReport.finishedAt);
    for(const s of inv){const p=priorRows.get(s.sourceId);if(p?.sourceUrl!==s.sourceUrl)continue;
      if(p.lastSuccessAt!==null&&(!dateOrTime(p.lastSuccessAt)||Date.parse(p.lastSuccessAt)>priorCutoff))throw Error('invalid previous success time '+s.sourceId);
      if(p.attemptedAt!==null&&(!dateTime(p.attemptedAt)||Date.parse(p.attemptedAt)>priorCutoff))throw Error('invalid previous check time '+s.sourceId);
      if(dateOrTime(p.lastSuccessAt)&&(!s.prior.lastSuccessAt||Date.parse(p.lastSuccessAt)>Date.parse(s.prior.lastSuccessAt)))s.prior.lastSuccessAt=p.lastSuccessAt;
      if(dateTime(p.attemptedAt)&&(!s.prior.checkedAt||Date.parse(p.attemptedAt)>Date.parse(s.prior.checkedAt))){s.prior.checkedAt=p.attemptedAt;s.prior.status=p.status;s.prior.detail=p.coverage;}
    }
  }
  let candidate=null;
  if(!baseline&&audit.candidate!==undefined&&audit.candidate!==null){
    const c=audit.candidate;
    const allowed=['ref','sha','prUrl','releaseDelta','analysisDelta','changeDelta','mappingDelta','observationDelta'];
    if(audit.candidateStatus==='not-created'||Object.keys(c).some(k=>!allowed.includes(k))||
       (c.sha!=null&&!/^[0-9a-f]{40}$/.test(c.sha))||(c.ref!=null&&!text(c.ref))||
       (c.prUrl!=null&&!url(c.prUrl))||allowed.slice(3).some(k=>c[k]!=null&&!Number.isSafeInteger(c[k])))
       throw Error('invalid candidate reference or delta');
    candidate=Object.fromEntries(allowed.map(k=>[k,c[k]??null]));
  }
  const input=baseline?[]:audit.rows;
  if(!Array.isArray(input)||(!baseline&&input.length!==inv.length))throw Error('one row per registered source required');
  const byId=new Map(input.map(r=>[r.sourceId,r]));
  if(byId.size!==input.length||[...byId.keys()].some(id=>!inv.some(r=>r.sourceId===id)))throw Error('duplicate or unknown source');
  const rows=inv.map(source=>{
    let r=baseline?{attemptedAt:null,lastSuccessAt:source.prior.lastSuccessAt,status:'not-attempted',outcome:'undetermined',coverage:'Historical snapshot only: '+source.prior.status+'. '+source.prior.detail,evidenceUrls:[source.sourceUrl],materialChanges:[],nextAction:'Recheck registered official source in weekly run.'}:byId.get(source.sourceId);
    if(!r||!acceptedStatuses.includes(r.status)||!outcomes.includes(r.outcome)||!text(r.coverage)||!text(r.nextAction)||!Array.isArray(r.materialChanges)||!r.materialChanges.every(text)||!Array.isArray(r.evidenceUrls)||!r.evidenceUrls.every(url))throw Error('invalid audit row '+source.sourceId);
    if(r.status==='not-attempted'?r.attemptedAt!==null:!dateTime(r.attemptedAt))throw Error('invalid attempt timestamp '+source.sourceId);
    if(!baseline&&r.attemptedAt&&(Date.parse(r.attemptedAt)<Date.parse(audit.startedAt)||Date.parse(r.attemptedAt)>Date.parse(audit.finishedAt)))throw Error('attempt outside interval '+source.sourceId);
    if(r.lastSuccessAt!==null&&(!dateOrTime(r.lastSuccessAt)||(!baseline&&Date.parse(r.lastSuccessAt)>Date.parse(r.attemptedAt??audit.finishedAt))))throw Error('invalid success time '+source.sourceId);
    if(source.prior.lastSuccessAt&&(!r.lastSuccessAt||Date.parse(r.lastSuccessAt)<Date.parse(source.prior.lastSuccessAt)))throw Error('cannot regress known last success '+source.sourceId);
    if(r.status==='checked'&&(!r.lastSuccessAt||r.lastSuccessAt!==r.attemptedAt||!r.evidenceUrls.length))throw Error('checked needs current success and evidence '+source.sourceId);
    if(['failed','not-attempted'].includes(r.status)&&r.lastSuccessAt!==source.prior.lastSuccessAt)throw Error('failed/skipped attempt cannot advance last success '+source.sourceId);
    if(r.status!=='checked'&&r.outcome==='no-material-change')throw Error('incomplete check cannot claim no change '+source.sourceId);
    if(r.outcome==='material-change'&&(!r.materialChanges.length||!r.evidenceUrls.length||!['checked','partial'].includes(r.status)))throw Error('material change needs evidence '+source.sourceId);
    if(r.outcome!=='material-change'&&r.materialChanges.length)throw Error('unexpected material changes '+source.sourceId);
    if(r.status==='partial'&&r.lastSuccessAt!==source.prior.lastSuccessAt&&r.lastSuccessAt!==r.attemptedAt)throw Error('partial success time invalid '+source.sourceId);
    return {...source,attemptedAt:r.attemptedAt,lastSuccessAt:r.lastSuccessAt,status:r.status,outcome:r.outcome,coverage:r.coverage,evidenceUrls:r.evidenceUrls,materialChanges:r.materialChanges,nextAction:r.nextAction};
  });
  const agentSummary=catalog.agents.map(agent=>{
    const sources=rows.filter(r=>r.agentId===agent.id), entries=releases.entries.filter(e=>e.agentId===agent.id), ids=new Set(entries.map(e=>e.id));
    const analyses=changes.releaseAnalyses.filter(a=>ids.has(a.releaseId)), obs=market.agents.find(a=>a.agentId===agent.id)?.observations??[];
    return {agentId:agent.id,agent:agent.name,categoryId:agent.categoryId,sourceCount:sources.length,
      attempted:sources.filter(r=>r.status!=='not-attempted').length,complete:sources.filter(r=>r.status==='checked').length,partial:sources.filter(r=>r.status==='partial').length,failed:sources.filter(r=>r.status==='failed').length,notAttempted:sources.filter(r=>r.status==='not-attempted').length,
      priorLatestCheck:sources.map(r=>r.prior.checkedAt).filter(Boolean).sort().at(-1)??null,
      priorSourceStatusCounts:Object.fromEntries([...new Set(sources.map(r=>r.prior.status))].sort().map(s=>[s,sources.filter(r=>r.prior.status===s).length])),
      latestDatedRecord:record(latest(entries)),latestReleasedRecord:record(latest(entries.filter(e=>e.status==='released'))),releaseCount:entries.length,
      analysisCount:analyses.length,partialAnalysisCount:analyses.filter(a=>a.status==='partial').length,latestAnalysisCheck:analyses.map(a=>a.checkedAt).sort().at(-1)??null,
      currentObservationCount:obs.length,latestObservationCheck:obs.map(o=>o.checkedAt).sort().at(-1)??null};
  });
  return {schemaVersion:1,date,kind:baseline?'historical-baseline':rehearsal?'development-rehearsal':'weekly-audit',baseSha,startedAt:baseline?null:audit.startedAt,finishedAt:baseline?null:audit.finishedAt,
    ...(window?{runWindow:window}:{}),
    publishedSnapshot:{releaseLastRun:releases.lastRun,marketAssessedAt:market.assessedAt,releaseCount:releases.entries.length,analysisCount:changes.releaseAnalyses.length,changeCount:changes.changes.length},
    candidateStatus:baseline?'not-created':audit.candidateStatus??'not-created',candidate,agentSummary,rows};
}
const esc=x=>String(x??'unknown').replaceAll('|','\\|').replace(/[\r\n]+/g,' ').replace(/[<>]/g,'');
const linkUrl=x=>encodeURI(x).replaceAll('(','%28').replaceAll(')','%29');
const labelRecord=x=>x?x.date+' ('+x.status+')':'unknown';
export function renderReport(r){
  const rows=r.rows; const counted=k=>rows.filter(x=>x.status===k).length;
  let lines=['# Official source audit — '+r.date,'','Kind: '+r.kind,'','Accepted input commit: `'+r.baseSha+'`','',
  ...(r.kind==='development-rehearsal'?['**Development rehearsal only.** This report combines explicitly scoped evidence; it is not a scheduled weekly audit or proof of recurring execution.','']:[]),
  ...(r.kind==='weekly-audit'?['Run type: '+(r.runWindow?.runType??'unknown')+'; independently verify actual scheduler execution (a valid calendar window alone is not proof).'+(r.runWindow?.recoveryReason?' Recovery: '+esc(r.runWindow.recoveryReason):'')+(r.runWindow?.delayedFinishReason?' Delayed finish: '+esc(r.runWindow.delayedFinishReason):''),'']:[]),
  'Run: '+(r.startedAt??'not run (historical baseline)')+' → '+(r.finishedAt??'not run'),'',
  'Inventory: '+new Set(rows.map(x=>x.agentId)).size+' agents, '+rows.length+' sources ('+rows.filter(x=>x.method==='github').length+' GitHub; '+rows.filter(x=>x.method==='research').length+' research). Checked '+counted('checked')+', partial '+counted('partial')+', failed '+counted('failed')+', not attempted '+counted('not-attempted')+'.',
  '', 'Accepted snapshot: '+r.publishedSnapshot.releaseCount+' dated records, '+r.publishedSnapshot.analysisCount+' analyzed entries (may be partial), '+r.publishedSnapshot.changeCount+' changes. Release snapshot run '+r.publishedSnapshot.releaseLastRun+'; market assessment '+r.publishedSnapshot.marketAssessedAt+'.',
  '', 'Candidate: '+esc(r.candidateStatus)+'. '+(r.candidate?('Ref '+esc(r.candidate.ref??r.candidate.sha)+'; SHA '+esc(r.candidate.sha)+'; PR '+(r.candidate.prUrl?'[candidate]('+linkUrl(r.candidate.prUrl)+')':'unknown')+'; deltas (release / analysis / change / mapping / observation): '+['releaseDelta','analysisDelta','changeDelta','mappingDelta','observationDelta'].map(k=>esc(r.candidate[k])).join(' / ')):'Candidate reference and deltas: '+(r.candidateStatus==='not-created'?'not created':'unknown')+'.')+' Nothing here publishes releases or capability claims. Unknown or failed source state does not imply no change.',
  '', '## Agent-level status (actual registered-source attempts; accepted evidence counts)', '',
  '| Agent | Sources / attempted / complete / partial / failed / skipped | Prior latest check and statuses | Accepted dated records / latest any-status / latest released | Accepted analyses (partial) / latest check | Accepted current observations / latest check |','|---|---|---|---|---|---|',
  ...r.agentSummary.map(a=>'| '+[esc(a.agent),[a.sourceCount,a.attempted,a.complete,a.partial,a.failed,a.notAttempted].join(' / '),esc(a.priorLatestCheck)+'; '+Object.entries(a.priorSourceStatusCounts).map(([k,v])=>esc(k)+': '+v).join(', '),a.releaseCount+' / '+labelRecord(a.latestDatedRecord)+' / '+labelRecord(a.latestReleasedRecord),a.analysisCount+' ('+a.partialAnalysisCount+') / '+esc(a.latestAnalysisCheck),a.currentObservationCount+' / '+esc(a.latestObservationCheck)].join(' | ')+' |'),
  '', '## Source-level ledger','', 'Release fields below are accepted data counts/date. Capability fields show analyzed release count, latest analysis check, and **exact registered URL** current observations/check; alternate sourced documentation may not be included. These are evidence freshness, not proven availability or workflow success.',
  '', '| Agent / source | Method | Prior check / status | Attempt / last success | Audit / outcome | Accepted dated records / latest any-status / latest released | Accepted capability evidence | Coverage, evidence and next action |','|---|---|---|---|---|---|---|---|'];
  for(const x of rows)lines.push('| '+[esc(x.agent)+' / ['+esc(x.sourceId)+']('+linkUrl(x.sourceUrl)+')',x.method,esc(x.prior.checkedAt)+' / '+esc(x.prior.status),esc(x.attemptedAt)+' / '+esc(x.lastSuccessAt),x.status+' / '+x.outcome,x.published.releaseCount+' / '+labelRecord(x.published.latestDatedRecord)+' / '+labelRecord(x.published.latestReleasedRecord),x.published.analyzedCount+' analyses / '+esc(x.published.latestAnalysisCheck)+'; '+x.published.exactUrlCurrentObservationCount+' docs / '+esc(x.published.latestObservationCheck),esc(x.coverage)+'; '+x.evidenceUrls.map((u,i)=>'[evidence '+(i+1)+']('+linkUrl(u)+')').join(', ')+'; '+esc(x.materialChanges.join('; ')||'No asserted change')+'; Next: '+esc(x.nextAction)].join(' | ')+' |');
  return lines.join('\n')+'\n';
}
