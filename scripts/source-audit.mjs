export function inventory(catalog, releases, changes, market) {
  const analysis = new Map(changes.releaseAnalyses.map(a=>[a.releaseId,a]));
  const rows=catalog.agents.flatMap(agent=>agent.sources.map(source=>{
    const entries=releases.entries.filter(e=>e.sourceId===source.id);
    const selected=entries.map(e=>analysis.get(e.id)).filter(Boolean);
    const current=market.agents.find(a=>a.agentId===agent.id)?.observations.filter(o=>o.sourceUrl===source.url)??[];
    const prior=releases.coverage[source.id]??{};
    return {sourceId:source.id,agentId:agent.id,agent:agent.name,categoryId:agent.categoryId,method:source.method,sourceUrl:source.url,
      published:{releaseCount:entries.length,latestDatedRelease:entries.map(e=>e.date).sort().at(-1)??null,
        analyzedCount:selected.length,latestAnalysisCheck:selected.map(a=>a.checkedAt).sort().at(-1)??null,
        exactUrlCurrentObservationCount:current.length,latestObservationCheck:current.map(a=>a.checkedAt).sort().at(-1)??null},
      prior:{checkedAt:prior.checkedAt??null,lastSuccessAt:prior.lastSuccessAt??null,status:prior.status??'unknown',detail:prior.detail??'No recorded release coverage'}};
  }));
  if(new Set(rows.map(x=>x.sourceId)).size!==rows.length) throw Error('duplicate source IDs');
  return rows;
}
const dateTime=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/.test(x)&&Number.isFinite(Date.parse(x));
const validDate=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const dateOrTime=x=>validDate(x)||dateTime(x);
const text=x=>typeof x==='string'&&x.trim().length>0;
const url=x=>{try{const u=new URL(x);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password}catch{return false}};
const acceptedStatuses=['checked','partial','failed','not-attempted'];
const outcomes=['material-change','no-material-change','undetermined'];
export function buildReport({catalog,releases,changes,market,baseSha,audit,previousReport,baseline=false}){
  if(!/^[0-9a-f]{40}$/.test(baseSha))throw Error('exact accepted SHA required');
  const inv=inventory(catalog,releases,changes,market);
  const priorRows=new Map((previousReport?.rows??[]).map(r=>[r.sourceId,r]));
  for(const s of inv){const p=priorRows.get(s.sourceId);if(p?.sourceUrl===s.sourceUrl&&dateOrTime(p.lastSuccessAt)&&(!s.prior.lastSuccessAt||Date.parse(p.lastSuccessAt)>Date.parse(s.prior.lastSuccessAt)))s.prior.lastSuccessAt=p.lastSuccessAt;}
  if(!baseline&&!['not-created','pending-review','review-blocked'].includes(audit?.candidateStatus))throw Error('candidate state required');
  let date=baseline?market.assessedAt:audit?.date;
  if(!validDate(date))throw Error('invalid report date');
  if(!baseline&&(!dateTime(audit.startedAt)||!dateTime(audit.finishedAt)||Date.parse(audit.startedAt)>Date.parse(audit.finishedAt)))throw Error('run interval required');
  const input=baseline?[]:audit.rows;
  if(!Array.isArray(input)||(!baseline&&input.length!==inv.length))throw Error('one row per registered source required');
  const byId=new Map(input.map(r=>[r.sourceId,r]));
  if(byId.size!==input.length||[...byId.keys()].some(id=>!inv.some(r=>r.sourceId===id)))throw Error('duplicate or unknown source');
  const rows=inv.map(source=>{
    let r=baseline?{attemptedAt:null,lastSuccessAt:source.prior.lastSuccessAt,status:'not-attempted',outcome:'undetermined',coverage:'Historical snapshot only: '+source.prior.status+'. '+source.prior.detail,evidenceUrls:[source.sourceUrl],materialChanges:[],nextAction:'Recheck registered official source in weekly run.'}:byId.get(source.sourceId);
    if(!r||!acceptedStatuses.includes(r.status)||!outcomes.includes(r.outcome)||!text(r.coverage)||!text(r.nextAction)||!Array.isArray(r.materialChanges)||!r.materialChanges.every(text)||!Array.isArray(r.evidenceUrls)||!r.evidenceUrls.every(url))throw Error('invalid audit row '+source.sourceId);
    if(r.status==='not-attempted'?r.attemptedAt!==null:!dateTime(r.attemptedAt))throw Error('invalid attempt timestamp '+source.sourceId);
    if(!baseline&&r.attemptedAt&&(Date.parse(r.attemptedAt)<Date.parse(audit.startedAt)||Date.parse(r.attemptedAt)>Date.parse(audit.finishedAt)))throw Error('attempt outside interval '+source.sourceId);
    if(r.lastSuccessAt!==null&&!dateOrTime(r.lastSuccessAt))throw Error('invalid success time '+source.sourceId);
    if(r.status==='checked'&&(!r.lastSuccessAt||r.lastSuccessAt!==r.attemptedAt||!r.evidenceUrls.length))throw Error('checked needs current success and evidence '+source.sourceId);
    if(['failed','not-attempted'].includes(r.status)&&r.lastSuccessAt!==source.prior.lastSuccessAt)throw Error('failed/skipped attempt cannot advance last success '+source.sourceId);
    if(r.status!=='checked'&&r.outcome==='no-material-change')throw Error('incomplete check cannot claim no change '+source.sourceId);
    if(r.outcome==='material-change'&&(!r.materialChanges.length||!r.evidenceUrls.length||!['checked','partial'].includes(r.status)))throw Error('material change needs evidence '+source.sourceId);
    if(r.outcome!=='material-change'&&r.materialChanges.length)throw Error('unexpected material changes '+source.sourceId);
    if(r.status==='partial'&&r.lastSuccessAt!==source.prior.lastSuccessAt&&r.lastSuccessAt!==r.attemptedAt)throw Error('partial success time invalid '+source.sourceId);
    return {...source,attemptedAt:r.attemptedAt,lastSuccessAt:r.lastSuccessAt,status:r.status,outcome:r.outcome,coverage:r.coverage,evidenceUrls:r.evidenceUrls,materialChanges:r.materialChanges,nextAction:r.nextAction};
  });
  return {schemaVersion:1,date,kind:baseline?'historical-baseline':'weekly-audit',baseSha,startedAt:baseline?null:audit.startedAt,finishedAt:baseline?null:audit.finishedAt,
    publishedSnapshot:{releaseLastRun:releases.lastRun,marketAssessedAt:market.assessedAt,releaseCount:releases.entries.length,analysisCount:changes.releaseAnalyses.length,changeCount:changes.changes.length},
    candidateStatus:baseline?'not-created':audit.candidateStatus??'not-created',rows};
}
const esc=x=>String(x??'unknown').replaceAll('|','\\|').replace(/[\r\n]+/g,' ').replace(/[<>]/g,'');
export function renderReport(r){
  const rows=r.rows; const counted=k=>rows.filter(x=>x.status===k).length;
  let lines=['# Official source audit — '+r.date,'','Kind: '+r.kind,'','Accepted input commit: `'+r.baseSha+'`','',
  'Run: '+(r.startedAt??'not run (historical baseline)')+' → '+(r.finishedAt??'not run'),'',
  'Inventory: '+new Set(rows.map(x=>x.agentId)).size+' agents, '+rows.length+' sources ('+rows.filter(x=>x.method==='github').length+' GitHub; '+rows.filter(x=>x.method==='research').length+' research). Checked '+counted('checked')+', partial '+counted('partial')+', failed '+counted('failed')+', not attempted '+counted('not-attempted')+'.',
  '', 'Accepted snapshot: '+r.publishedSnapshot.releaseCount+' dated records, '+r.publishedSnapshot.analysisCount+' analyzed entries (may be partial), '+r.publishedSnapshot.changeCount+' changes. Release snapshot run '+r.publishedSnapshot.releaseLastRun+'; market assessment '+r.publishedSnapshot.marketAssessedAt+'.',
  '', 'Candidate: '+esc(r.candidateStatus)+'. Nothing here publishes releases or capability claims. Unknown or failed source state does not imply no change.',
  '', 'Release fields below are accepted data counts/date. Capability fields show analyzed release count, latest analysis check, and **exact registered URL** current observations/check; alternate sourced documentation may not be included. These are evidence freshness, not proven availability or workflow success.',
  '', '| Agent / source | Method | Attempt / last success | Audit / outcome | Accepted releases / latest date | Accepted capability evidence | Coverage, evidence and next action |','|---|---|---|---|---|---|---|'];
  for(const x of rows)lines.push('| '+[esc(x.agent)+' / ['+esc(x.sourceId)+']('+x.sourceUrl+')',x.method,esc(x.attemptedAt)+' / '+esc(x.lastSuccessAt),x.status+' / '+x.outcome,x.published.releaseCount+' / '+esc(x.published.latestDatedRelease),x.published.analyzedCount+' analyses / '+esc(x.published.latestAnalysisCheck)+'; '+x.published.exactUrlCurrentObservationCount+' docs / '+esc(x.published.latestObservationCheck),esc(x.coverage)+'; '+x.evidenceUrls.map((u,i)=>'[evidence '+(i+1)+']('+u+')').join(', ')+'; '+esc(x.materialChanges.join('; ')||'No asserted change')+'; Next: '+esc(x.nextAction)].join(' | ')+' |');
  return lines.join('\n')+'\n';
}
