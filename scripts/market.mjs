import {readJson,writeJson,validate,indexCatalog,checkCoverage,isDate,versionKey} from './data.mjs';
import {validateIntelligence,loadIntelligence} from './intelligence.mjs';
import {mkdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';

export const lanes={
 'managed-a':['dots','duet','muse','spark'],
 'managed-b':['grok-bot','perplexity','manus-cue','siri'],
 emerging:['instinct','poke','alien','fo','town','lindy','tomo'],
 'oss-a':['openclaw','hermes'],
 'oss-b':['nod','khoj','open-interpreter','nanoclaw']
};
const ok=(x,msg)=>{if(!x)throw Error(msg)};
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
const arr=(x,label)=>{ok(Array.isArray(x),label+' must be an array');return x};
const shape=(x,fields,label)=>{ok(obj(x)&&Object.keys(x).length===fields.length&&fields.every(k=>Object.hasOwn(x,k)),label+' invalid fields')};
const txt=(x,label)=>ok(typeof x==='string'&&x.trim(),label+' needs text');
const date=(x,limit,label)=>ok(isDate(x)&&x<=limit,label+' invalid check date');
const url=x=>{txt(x,'URL');const u=new URL(x);ok(u.protocol==='https:'&&!u.username&&!u.password&&!u.port,'Public HTTPS URL required: '+x);return u};
const canonical=x=>Array.isArray(x)?x.map(canonical):obj(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
const equal=(x,y)=>JSON.stringify(canonical(x))===JSON.stringify(canonical(y));
const unique=(rows,key,label)=>{const map=new Map();for(const row of arr(rows,label)){const k=key(row);txt(k,label+' key');ok(!map.has(k),label+' duplicate '+k);map.set(k,row)}return map};
const add=(map,key,val,label)=>{if(map.has(key)){ok(equal(map.get(key),val),label+' conflict: '+key);return}map.set(key,val)};
const stepKey=(w,s)=>w+'|'+s;
const mappingKey=m=>m.changeId+'|'+m.capabilityId;
const checkKey=s=>s.url+'|'+s.checkedAt+'|'+s.status;
const ordered=(map)=>[...map.values()].sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
const expectedSteps={
 'career-scout':['discover-live-roles','match-deduplicate','deliver-report'],
 'market-watch':['collect-official-changes','classify-retain-history','publish-report'],
 'research-monitoring':['access-authorized-repo','identify-material-diffs','report-decision-evidence'],
 'coding-delegation':['scope-delegate','test-independent-review','human-merge-gate'],
 'knowledge-curation':['collect-attributable-sources','classify-connect','persist-archive']
};
export function validateSteps(steps,workflows){
 shape(steps,['schemaVersion','steps'],'Workflow steps');ok(steps.schemaVersion===1,'Steps schema');
 const ids=unique(steps.steps,s=>stepKey(s.workflowId,s.id),'Workflow steps');
 for(const s of ids.values()){
  shape(s,['workflowId','id','label','criterion'],'Workflow step');
  ok(workflows.workflows.some(w=>w.id===s.workflowId)&&expectedSteps[s.workflowId]?.includes(s.id),'Unknown workflow step');
  txt(s.label,'Step label');txt(s.criterion,'Step acceptance criterion');
 }
 const count=Object.entries(expectedSteps).reduce((n,[w,ss])=>n+ss.length,0);
 ok(ids.size===count,'Missing workflow steps');return ids;
}
export function validateMarket(data,{requireAll=true}={}){
 const {catalog,capabilities,workflows,steps,market}=data;
 const {agents}=indexCatalog(catalog);const caps=new Set(capabilities.capabilities.map(c=>c.id));const ws=validateSteps(steps,workflows);
 shape(market,['schemaVersion','assessedAt','agents'],'Market coverage');ok(market.schemaVersion===1&&isDate(market.assessedAt),'Invalid market schema/date');
 const rows=unique(market.agents,r=>r.agentId,'Market coverage');
 if(requireAll)ok(rows.size===agents.size,'Market coverage must include every listed agent');
 const globalIds=new Set();
 for(const r of rows.values()){
  shape(r,['agentId','identityStatus','coverageStatus','checkedAt','summary','limitations','sourceChecks','observations','workflowEvidence'],'Agent coverage');
  const agent=agents.get(r.agentId);ok(agent,'Unknown market agent '+r.agentId);
  ok(['verified','ambiguous','unresolved'].includes(r.identityStatus),'Invalid identity status');
  ok(['partial','no-public-evidence','unavailable'].includes(r.coverageStatus),'Invalid coverage status');
  txt(r.summary,'Coverage summary');txt(r.limitations,'Coverage limitations');date(r.checkedAt,market.assessedAt,'Coverage');
  const checks=unique(r.sourceChecks,checkKey,'Source checks');
  for(const s of checks.values()){
   shape(s,['url','status','checkedAt','note'],'Source check');url(s.url);txt(s.note,'Source note');date(s.checkedAt,r.checkedAt,'Source');
   ok(['verified','unavailable','irrelevant'].includes(s.status),'Invalid source check status');
   if(s.status==='verified')ok(agent.sources.some(x=>url(x.url).origin===url(s.url).origin),'Verified source outside registered origin: '+s.url);
  }
  if(r.identityStatus==='verified')ok([...checks.values()].some(s=>s.status==='verified'),'Verified agent requires verified source check');
  const evidence=(e,fields)=>{
   shape(e,fields,'Market evidence');txt(e.id,'Evidence ID');ok(!globalIds.has(e.id),'Duplicate evidence ID '+e.id);globalIds.add(e.id);
   txt(e.summary,'Evidence summary');txt(e.evidenceNote,'Evidence note');date(e.checkedAt,r.checkedAt,'Evidence');url(e.sourceUrl);
   ok(['documented','conditional'].includes(e.availability),'Invalid availability');
   ok(checks.has(checkKey({url:e.sourceUrl,checkedAt:e.checkedAt,status:'verified'})),'Evidence requires exact verified source check and date: '+e.sourceUrl);
   ok(agent.sources.some(x=>url(x.url).origin===url(e.sourceUrl).origin),'Evidence outside official registered origin');
   ok(r.identityStatus==='verified','Market evidence requires verified identity');
  };
  for(const e of arr(r.observations,'Observations')){
   evidence(e,['id','capabilityId','sourceUrl','title','summary','evidenceNote','availability','checkedAt']);txt(e.title,'Evidence title');ok(caps.has(e.capabilityId),'Unknown capability '+e.capabilityId);
  }
  for(const e of arr(r.workflowEvidence,'Workflow evidence')){
   evidence(e,['id','workflowId','stepId','sourceUrl','summary','evidenceNote','availability','checkedAt']);ok(ws.has(stepKey(e.workflowId,e.stepId)),'Unknown workflow step '+e.workflowId+'/'+e.stepId);
  }
 }
 return rows;
}
function refreshEvidence(records,e,label){
 const prior=records.get(e.id);
 if(!prior){records.set(e.id,e);return;}
 const {checkedAt:oldDate,...oldFacts}=prior;
 const {checkedAt:newDate,...newFacts}=e;
 ok(newDate>=oldDate,label+' recheck date regressed: '+e.id);
 ok(equal(oldFacts,newFacts),label+' semantic conflict; separate reviewed correction required: '+e.id);
 records.set(e.id,e);
}
function mergeMarketRow(previous,next){
 if(!previous)return next;
 ok(next.checkedAt>=previous.checkedAt,'Out-of-order coverage '+next.agentId);
 const checks=unique(previous.sourceChecks,checkKey,'Prior checks');
 for(const s of next.sourceChecks)add(checks,checkKey(s),s,'Source check');
 const obs=unique(previous.observations,e=>e.id,'Prior observations'), wf=unique(previous.workflowEvidence,e=>e.id,'Prior workflow evidence');
 for(const e of next.observations)refreshEvidence(obs,e,'Observation');
 for(const e of next.workflowEvidence)refreshEvidence(wf,e,'Workflow evidence');
 // Retain verified history for temporary failure; latest outcome remains explicit.
 if(previous.identityStatus==='verified'&&next.identityStatus!=='verified'&&(obs.size||wf.size))throw Error('Identity change needs reviewed correction: '+next.agentId);
 return {...next,sourceChecks:ordered(checks),observations:ordered(obs),workflowEvidence:ordered(wf)};
}
export function integrateMarket(previous,batches,{requireAll=true}={}){
 validateIntelligence(previous);validateSteps(previous.steps,previous.workflows);
 if(previous.market)validateMarket(previous,{requireAll:false});
 const next=structuredClone(previous);
 const agents=new Map(next.catalog.agents.map(a=>[a.id,a]));
 const releases=unique(next.releases.entries,e=>e.id,'Prior releases');
 const versions=unique(next.releases.entries.filter(e=>versionKey(e)),versionKey,'Prior release versions');
 const analyses=unique(next.changes.releaseAnalyses,a=>a.releaseId,'Prior analyses');
 const changes=unique(next.changes.changes,c=>c.id,'Prior changes');
 const mappings=unique(next.mappings.mappings,mappingKey,'Prior mappings');
 const market=unique(next.market?.agents??[],r=>r.agentId,'Prior market coverage');
 const seen=new Set(),covered=new Set();let assessedAt=next.market?.assessedAt??'0000-01-01';
 for(const b of structuredClone(batches).sort((a,b)=>a.lane.localeCompare(b.lane))){
  shape(b,['schemaVersion','lane','agentIds','sources','coverage','entries','releaseAnalyses','changes','mappings','marketCoverage'],'Lane batch');
  ok(b.schemaVersion===1&&lanes[b.lane]&&!seen.has(b.lane),'Unknown or duplicate lane '+b.lane);seen.add(b.lane);
  const ids=new Set(arr(b.agentIds,'Lane agents'));
  ok(ids.size===b.agentIds.length&&ids.size===lanes[b.lane].length&&lanes[b.lane].every(id=>ids.has(id)),'Lane scope mismatch '+b.lane);
  const inScope=id=>ok(ids.has(id)&&agents.has(id),'Out-of-lane agent '+id);
  for(const id of ids){inScope(id);ok(!covered.has(id),'Overlapping lane scope '+id);covered.add(id)}
  const laneRows=unique(b.marketCoverage,r=>r.agentId,'Lane coverage');ok(laneRows.size===ids.size,'Incomplete lane coverage');
  for(const row of laneRows.values()){inScope(row.agentId);ok(isDate(row.checkedAt),'Invalid lane date');assessedAt=[assessedAt,row.checkedAt].sort().at(-1)}
  for(const s of arr(b.sources,'Added sources')){
   shape(s,['agentId','source'],'Source addition');inScope(s.agentId);const a=agents.get(s.agentId);
   const prior=a.sources.find(x=>x.id===s.source.id);
   if(prior)ok(equal(prior,s.source),'Source identity conflict '+s.source.id);
   else{ok(laneRows.get(s.agentId).sourceChecks.some(c=>c.status==='verified'&&url(c.url).origin===url(s.source.url).origin),'New source must be verified');a.sources.push(s.source)}
  }
  const {sources}=indexCatalog(next.catalog);
  checkCoverage(b.coverage,sources);
  for(const [id,c] of Object.entries(b.coverage)){
   inScope(sources.get(id).agentId);
   const old=next.releases.coverage[id];
   ok(!old||c.checkedAt>=old.checkedAt,'Out-of-order source coverage: '+id);
   const priorSuccess=old?.lastSuccessAt??(old?.status==='checked'?old.checkedAt:undefined);
   const lastSuccessAt=c.status==='checked'?c.checkedAt:priorSuccess;
   if(c.lastSuccessAt!==undefined)ok(c.lastSuccessAt===lastSuccessAt,'Source lastSuccessAt must equal actual successful check, or preserve prior success on partial/failed/pending: '+id);
   const {lastSuccessAt:_incomingSuccess,...attempt}=c;
   next.releases.coverage[id]={...attempt,...(lastSuccessAt?{lastSuccessAt}:{})};
  }
  for(const e of unique(b.entries,e=>e.id,'Lane entries').values()){
   inScope(e.agentId);ok(laneRows.get(e.agentId).identityStatus==='verified','New release requires verified identity: '+e.agentId);add(releases,e.id,e,'Release');const k=versionKey(e);if(k)add(versions,k,e,'Release version');
  }
  // Existing analyses/logs are immutable in this path; use separate reviewed correction if needed.
  for(const a of unique(b.releaseAnalyses,a=>a.releaseId,'Lane analyses').values()){
   inScope(releases.get(a.releaseId)?.agentId);if(a.status!=='unavailable')ok(laneRows.get(releases.get(a.releaseId).agentId).identityStatus==='verified','Analysis requires verified identity');add(analyses,a.releaseId,a,'Release analysis');
  }
  for(const c of unique(b.changes,c=>c.id,'Lane changes').values()){
   inScope(releases.get(c.releaseId)?.agentId);add(changes,c.id,c,'Change');
  }
  for(const m of unique(b.mappings,mappingKey,'Lane mappings').values()){
   inScope(releases.get(changes.get(m.changeId)?.releaseId)?.agentId);add(mappings,mappingKey(m),m,'Mapping');
  }
  validateMarket({...next,market:{schemaVersion:1,assessedAt,agents:[...laneRows.values()]}},{requireAll:false});
  for(const row of laneRows.values())market.set(row.agentId,mergeMarketRow(market.get(row.agentId),row));
 }
 next.releases.entries=[...releases.values()].sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id));
 next.changes.releaseAnalyses=[...analyses.values()].sort((a,b)=>a.releaseId.localeCompare(b.releaseId));
 next.changes.changes=[...changes.values()].sort((a,b)=>a.id.localeCompare(b.id));
 next.mappings.mappings=[...mappings.values()].sort((a,b)=>mappingKey(a).localeCompare(mappingKey(b)));
 next.market={schemaVersion:1,assessedAt,agents:[...market.values()].sort((a,b)=>a.agentId.localeCompare(b.agentId))};
 validateIntelligence(next);validateMarket(next,{requireAll});return next;
}
export async function loadMarket(){
 const base=await loadIntelligence();base.steps=await readJson('data/workflow-steps.json');
 try{base.market=await readJson('data/market-coverage.json')}catch(e){if(e.code!=='ENOENT')throw e}
 return base;
}
async function cli(){
 const args=process.argv.slice(2);const prev=await loadMarket();
 if(args[0]==='validate'){
  ok(args.length===1,'Unexpected validate args');ok(prev.market,'Published market coverage missing');validateMarket(prev);console.log('Validated market coverage: '+prev.market.agents.length+' agents.');return;
 }
 ok(args[0]==='integrate','Use market.mjs integrate [lane names] or validate');
 const names=args.slice(1);const chosen=names.length?names:Object.keys(lanes);
 const result=integrateMarket(prev,await Promise.all(chosen.map(l=>{ok(lanes[l],'Unknown lane '+l);return readJson('data/backfill/'+l+'.json')})));
 const dir=resolve('.evidence/market-candidate');await mkdir(dir,{recursive:true});
 for(const [name,value] of Object.entries({catalog:result.catalog,releases:result.releases,changes:result.changes,mappings:result.mappings,'market-coverage':result.market}))await writeJson(join(dir,name+'.json'),value);
 console.log('Validated candidate: '+result.market.agents.length+' agents; '+result.releases.entries.length+' releases; '+result.changes.releaseAnalyses.length+' analyses; '+result.changes.changes.length+' changes; '+result.mappings.mappings.length+' mappings. Written only to .evidence/market-candidate.');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)cli().catch(e=>{console.error(e.message);process.exitCode=1});
