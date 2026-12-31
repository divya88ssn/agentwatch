import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {validateAssessments,loadAssessmentContext,registeredPage,urlKey,timestamp} from './validate-capability-assessments.mjs';
import {validateFrozenTaxonomy} from './validate-capability-taxonomy-v2.mjs';

const root=new URL('../',import.meta.url);
const bytes=path=>readFileSync(new URL(path,root));
const json=path=>JSON.parse(bytes(path));
const check=(condition,message)=>{if(!condition)throw new Error(message);};
const hash=b=>createHash('sha256').update(b).digest('hex');
const freezePath='docs/engineering/phase3-capability-atlas/contracts/c309-coverage-freeze-v1.json';
const freezeHash='98e585ba01c0ce6fc702d17e288dd518b29ee49cc0da4f83c5d0ebe501b560e1';
const defs=json('docs/engineering/phase3-capability-atlas/contracts/c304-v1.schema.json').$defs;
const own=(o,k)=>Object.hasOwn(o,k);
const unique=xs=>new Set(xs).size===xs.length;
const text=v=>typeof v==='string'&&v.trim()===v&&v.length>0&&v.length<=8192&&!/[\x00-\x1f\x7f]/.test(v);
const stable=v=>JSON.stringify(v,(_k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).sort(([a],[b])=>a<b?-1:a>b?1:0)):x);
const equal=(a,b)=>stable(a)===stable(b);
const targetKey=r=>JSON.stringify([r.agentId,r.targetKind,r.targetId,r.controlProbeId??null,r.controlAction??null]);
const dimension=r=>r.controlProbeId?'controls':r.targetKind==='legacy'?'canonical':'granular';
const targetList=m=>[...m.canonicalTargets,...m.granularTargets,...m.controlTargets];
const material=r=>r.assertion!=='unknown';
// Provider-wide discovery indexes may be checked, but cannot alone qualify a material claim.
const providerIndexes=new Set(['muse-news','spark-news','siri-newsroom','instinct-blog']);
const normalizedScope=s=>[...['product','version','plan','platform','geography','deployment'].map(k=>s[k]===null?null:s[k].trim().normalize('NFC')),...['prerequisites','permissions'].map(k=>[...new Set(s[k].map(x=>x.trim().normalize('NFC')))].sort())];
const comparablePath=r=>JSON.stringify([targetKey(r),r.pathKey,normalizedScope(r.scope)]);
const positiveWithdrawal=r=>r.lifecycle==='removed-withdrawn'&&r.assertion==='positive';
// Mirror C306 effective supersession: only an applicable non-planned reviewed
// observation can supersede the earlier comparable assertion. A roadmap date
// passing is not evidence of release. Positive withdrawal remains history.
function conflictingClaims(records,asOf){
 const horizon=timestamp(asOf,'coverage snapshot');
 const matching=records.filter(r=>timestamp(r.checkedAt,r.id)<=horizon);
 const byId=new Map(matching.map(r=>[r.id,r])),superseded=new Set();
 for(const r of matching){
  if(!material(r)||r.lifecycle==='planned'||r.observedEventDate!==null&&timestamp(r.observedEventDate,r.id)>horizon)continue;
  for(const id of r.supersedes??[]){
   const old=byId.get(id);
   if(old&&comparablePath(old)===comparablePath(r)&&timestamp(old.checkedAt,old.id)<=timestamp(r.checkedAt,r.id))superseded.add(id);
  }
 }
 const groups=new Map();
 for(const r of matching.filter(r=>material(r)&&!superseded.has(r.id)&&r.lifecycle!=='planned'&&!positiveWithdrawal(r))){
  const key=comparablePath(r),group=groups.get(key)??new Set();
  group.add(JSON.stringify([r.mode,r.assertion,r.lifecycle]));groups.set(key,group);
 }
 // C306 treats unresolved positive withdrawal as unknown unless the same
 // exact scope has an explicit negative; do not create conflict from history.
 for(const r of matching.filter(r=>positiveWithdrawal(r)&&!superseded.has(r.id))){
  const key=comparablePath(r);
  const hasNegative=matching.some(x=>material(x)&&x.assertion==='negative'&&x.lifecycle!=='planned'&&!superseded.has(x.id)&&comparablePath(x)===key);
  if(!hasNegative)groups.delete(key);
 }
 return [...groups.values()].some(group=>group.size>1);
}

// Interpret only the constructs used by the frozen C304 coverage schema. This
// does not replace semantic checks or independent review of source wording.
function shape(v,s,p){
 if(s.$ref)return shape(v,defs[s.$ref.split('/').at(-1)],p);
 if(s.anyOf){check(s.anyOf.some(x=>{try{shape(v,x,p);return true;}catch{return false;}}),'Invalid '+p);return;}
 if(own(s,'const'))check(v===s.const,'Invalid '+p);
 if(s.type==='object'){
  check(v!==null&&typeof v==='object'&&!Array.isArray(v),'Invalid '+p);
  for(const k of s.required??[])check(own(v,k),'Missing '+p+'.'+k);
  for(const k of Object.keys(v)){check(own(s.properties,k),'Unknown field '+p+'.'+k);shape(v[k],s.properties[k],p+'.'+k);}
  for(const [k,required] of Object.entries(s.dependentRequired??{}))if(own(v,k))for(const dep of required)check(own(v,dep),'Missing paired '+p+'.'+dep);
 }else if(s.type==='array'){
  check(Array.isArray(v)&&v.length<=(p==='coverage.cells'?1029:256),'Invalid/excessive '+p);
  v.forEach((item,i)=>shape(item,s.items,p+'['+i+']'));
 }else if(s.type==='string'){
  check(text(v),'Invalid text '+p);
  if(s.enum)check(s.enum.includes(v),'Invalid enum '+p);
  if(s.pattern)check(new RegExp(s.pattern).test(v),'Invalid shape '+p);
 }else if(s.type==='integer'){
  check(Number.isSafeInteger(v)&&v>=(s.minimum??0),'Invalid integer '+p);
 }else if(s.type==='null')check(v===null,'Invalid '+p);
}

export function loadCoverageFreeze(){
 const b=bytes(freezePath);
 check(hash(b)===freezeHash,'Frozen coverage contract drift; independent versioned review required');
 validateFrozenTaxonomy(bytes('data/capability-taxonomy-v2.json'),bytes('data/capabilities.json'));
 const f=JSON.parse(b);
 check(hash(bytes('data/capability-taxonomy-v2.json'))===f.manifest.taxonomyHash&&hash(bytes('data/controllability-lens.json'))===f.manifest.controlsHash,'Frozen taxonomy/control manifest hash mismatch');
 return f;
}
export const coverageModes=['full','pilot','managed','self-hosted','emerging'];
export function coverageAgentIds(mode='full'){
 const freeze=loadCoverageFreeze();
 check(coverageModes.includes(mode),'Unknown coverage mode '+mode);
 return [...(mode==='full'?freeze.manifest.agentIds:mode==='pilot'?freeze.pilot:freeze.categories[mode])];
}
function verifyContext(f,context){
 const m=f.manifest;
 check(equal(context.catalog.agents.map(a=>a.id),m.agentIds),'Frozen catalog roster/order drift');
 check(equal(context.legacy.capabilities.map(c=>({targetKind:'legacy',targetId:c.id})),m.canonicalTargets),'Frozen canonical target drift');
 check(context.taxonomy.schemaVersion===m.taxonomyVersion&&context.lens.schemaVersion===m.controlsVersion,'Frozen contract version drift');
 check(m.granularTargets.every(t=>context.taxonomy.leaves.some(l=>l.id===t.targetId)),'Frozen granular target drift');
 check(equal(context.lens.probes.map(p=>({targetKind:p.targetKind,targetId:p.targetId,controlProbeId:p.id,controlAction:p.action})),m.controlTargets),'Frozen control target drift');
 check(equal(context.catalog.categories.map(c=>c.id),Object.keys(f.categories)),'Frozen category roster drift');
 for(const [category,ids] of Object.entries(f.categories))check(equal(context.catalog.agents.filter(a=>a.categoryId===category).map(a=>a.id),ids),'Frozen category membership drift '+category);
 for(const a of context.catalog.agents){
  const scoped=f.sources[a.id];
  check(scoped.every(s=>a.sources.some(current=>current.id===s.id&&current.url===s.url)),'Frozen source identity changed '+a.id);
 }
}
export function validateCoverage(dataset,assessments,mode='full',context=loadAssessmentContext(),previous=null){
 const f=loadCoverageFreeze(), m=f.manifest, agents=coverageAgentIds(mode);
 verifyContext(f,context);
 shape(dataset,defs.coverageDataset,'coverage');
 check(equal(dataset.planned,f.planned),'Frozen coverage denominator drift');
 check(dataset.manifest!==null,'Missing frozen coverage manifest');
 const {reviewRef,reviewStatus,...immutable}=dataset.manifest;
 check(equal(immutable,m),'Frozen coverage manifest drift; versioned independent review required');
 check(reviewStatus==='reviewed'?text(reviewRef):reviewRef===null,'Invalid manifest review disposition');
 const frozenAt=timestamp(m.frozenAt,'manifest frozenAt');
 validateAssessments(assessments,context);
 const assigned=new Set(agents);
 const expected=new Set(agents.flatMap(agentId=>targetList(m).map(t=>targetKey({agentId,...t}))));
 const roster=new Map(context.catalog.agents.map(a=>[a.id,a]));
 const records=new Map(assessments.records.map(r=>[r.id,r]));
 const releases=context.releases.entries;
 const counts={canonical:0,granular:0,controls:0}, states={canonical:{},granular:{},controls:{}}, reviewed={canonical:0,granular:0,controls:0};
 const reviewedDispositions={canonical:0,granular:0,controls:0}, currentMaterialCells={canonical:0,granular:0,controls:0}, freshAssertions={positive:0,negative:0};
 const linked=new Set(), seen=new Set(), prior=new Map((previous?.cells??[]).map(c=>[targetKey(c),c]));
 for(const c of dataset.cells){
  const key=targetKey(c), label=c.agentId+'/'+c.targetKind+'/'+c.targetId;
  const guard=(ok,message)=>check(ok,message+' '+label);
  guard(expected.has(key),'Unexpected agent/typed target/probe/action');
  guard(!seen.has(key),'Duplicate target cell; pilot reuse must be deduplicated');seen.add(key);
  const d=dimension(c);counts[d]++;states[d][c.status]=(states[d][c.status]??0)+1;
  guard(unique(c.assessmentIds)&&unique(c.limitations),'Duplicate assessment ID or limitation');
  const checked=timestamp(c.checkedAt,label+' checkedAt'), success=timestamp(c.lastSuccessAt,label+' lastSuccessAt');
  guard(success===null||(checked!==null&&success>=frozenAt&&success<=checked),'Invalid last-success chronology');
  const old=prior.get(key);
  if(old){
   guard(old.assessmentIds.every(id=>c.assessmentIds.includes(id)),'Previous assessment linkage removed');
   guard(old.checkedAt===null||(checked!==null&&timestamp(old.checkedAt,label)<=checked),'Coverage check history overwritten');
  }
  if(c.status==='not-attempted'){
   guard(checked===null&&success===null&&c.searchScope===null&&c.sourceChecks.length===0&&c.assessmentIds.length===0&&c.reviewRef===null&&c.limitations.length>0&&c.nextAction!==null,'Not-attempted cannot claim checked/reviewed/evidence; reason and next action required');
   continue;
  }
  guard(reviewStatus==='reviewed','Attempted research requires reviewed frozen manifest');
  guard(checked!==null&&checked>=frozenAt&&text(c.searchScope)&&text(c.reviewRef)&&c.sourceChecks.length>0,'Attempted cell requires actual check date, scope, source outcomes and review');
  const checks=new Map(),dates=[];
  for(const s of c.sourceChecks){
   const source=roster.get(c.agentId).sources.find(x=>x.id===s.sourceId);
   guard(source&&f.sources[c.agentId].some(x=>x.id===source.id&&x.url===source.url),'Unknown, cross-agent or unapproved source identity');
   const page=urlKey(s.url), sk=JSON.stringify([s.sourceId,page]);
   guard(!checks.has(sk),'Duplicate source check');
   guard(registeredPage(s,source)||releases.some(r=>r.agentId===c.agentId&&r.sourceId===s.sourceId&&urlKey(r.url)===page),'Unregistered source check URL');
   const date=timestamp(s.checkedAt,label+' source check date');
   guard(date>=frozenAt&&date<=checked,'Source check outside frozen attempt chronology');
   checks.set(sk,{...s,date});dates.push(date);
  }
  guard(Math.max(...dates)===checked,'Cell checkedAt must equal latest actual source check');
  const earliest=Math.min(...dates);
  const complete=c.sourceChecks.every(s=>s.status==='checked');
  const inaccessible=c.sourceChecks.every(s=>s.status==='unavailable');
  const refs=c.assessmentIds.map(id=>{
   const r=records.get(id);
   guard(r&&targetKey(r)===key,'Unknown or cross-agent/typed target/probe/action assessment');
   guard(!linked.has(id),'Assessment double counted');linked.add(id);
   guard(timestamp(r.checkedAt,label+' assessment checkedAt')<=checked,'Assessment postdates cell check');
   // Preserve historical evidence, but it does not establish a fresh reviewed claim.
   if(timestamp(r.checkedAt,label)>=earliest&&material(r)){
    const located=r.evidenceRefs.filter(ref=>ref.locator&&!ref.changeId&&!ref.observationId&&(
     !providerIndexes.has(ref.sourceId)||(
      ref.kind==='official-release'&&ref.releaseId&&releases.some(rel=>rel.id===ref.releaseId&&rel.agentId===r.agentId&&rel.sourceId===ref.sourceId&&urlKey(rel.url)===urlKey(ref.url))&&
      urlKey(f.sources[r.agentId].find(s=>s.id===ref.sourceId).url)!==urlKey(ref.url)
     )
    ));
    guard(located.length>0,'Provider index alone cannot qualify current material assessment');
    guard(r.evidenceRefs.every(ref=>{
     const s=checks.get(JSON.stringify([ref.sourceId,urlKey(ref.url)]));
     return s&&s.status!=='unavailable'&&s.date<=timestamp(r.checkedAt,label);
    }),'Current material assessment requires matching actual checked source/URL');
   }
   return r;
  });
  const fresh=refs.filter(r=>material(r)&&timestamp(r.checkedAt,label)>=earliest);
  const documentary=fresh.filter(r=>['documented-direct','documented-conditional'].includes(r.evidenceState));
  const comparableConflict=conflictingClaims(refs,c.checkedAt);
  if(c.status==='unavailable'){
   guard(inaccessible&&fresh.length===0,'Unavailable cannot imply successful check or new material assessment');
   guard(c.limitations.length>0&&text(c.nextAction),'Unavailable requires blocker and next action');
  }else if(c.status==='partial'){
   guard(!inaccessible&&c.limitations.length>0&&text(c.nextAction),'Partial requires actual accessible/partial check plus limitation and next action');
  }else{
   guard(complete&&success===checked,'Completed review requires fully checked sources and actual last success');
   if(c.status==='checked-no-qualifying-evidence')guard(fresh.length===0&&c.limitations.length>0&&text(c.nextAction),'No qualifying evidence cannot assert current material support/unsupported');
   if(c.status==='documented')guard(!comparableConflict,'Comparable contradictory evidence must be labeled conflicting');
   if(c.status==='documented')guard(documentary.length>=1,'Documented requires actual reviewed documentary evidence');
   if(c.status==='conflicting')guard(comparableConflict&&c.limitations.length>0&&text(c.nextAction),'Conflicting requires distinct comparable documentary claims and unresolved reason');
  }
  if(c.status==='partial'||c.status==='unavailable'){
   guard(success===null||success<earliest,'Partial/unavailable check cannot create a new success');
   if(old)guard(c.lastSuccessAt===old.lastSuccessAt,'Prior verified success must be preserved on incomplete check');
  }
  reviewedDispositions[d]++;
  if(c.status!=='unavailable')reviewed[d]++;
  if(fresh.length)currentMaterialCells[d]++;
  for(const r of fresh)freshAssertions[r.assertion]++;
 }
 check(seen.size===expected.size,'Missing assigned frozen target cells ('+seen.size+'/'+expected.size+')');
 for(const r of records.values()){
  check(assigned.has(r.agentId),'Assessment outside assigned subset '+r.id);
  const allowedSources=f.sources[r.agentId];
  check(r.evidenceRefs.every(ref=>allowedSources.some(s=>s.id===ref.sourceId)),'Assessment source outside frozen scope '+r.id);
  // Outside-baseline assertions can have separately reviewed source evidence,
  // but cannot be linked into, or counted toward, the frozen denominators.
  if(expected.has(targetKey(r)))check(linked.has(r.id),'Unlinked in-scope assessment '+r.id);
 }
 const expectedCounts={canonical:agents.length*m.canonicalTargets.length,granular:agents.length*m.granularTargets.length,controls:agents.length*m.controlTargets.length};
 check(equal(counts,expectedCounts),'Assigned denominator mismatch');
 return {mode,fullBaseline:mode==='full',agentIds:agents,manifestReviewStatus:reviewStatus,expected:expectedCounts,counts,reviewed,reviewedDispositions,currentMaterialCells,freshAssertions,states,fullDenominators:{canonical:f.planned.canonical,granular:f.planned.granular,controls:f.planned.controlsMinimum}};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  const args=process.argv.slice(2),opt={mode:'full',coverage:null,assessments:null};
  while(args.length){
   const flag=args.shift(),key=flag?.slice(2);
   check(['--mode','--coverage','--assessments'].includes(flag)&&args.length&& !args[0].startsWith('--'),'Usage: node scripts/validate-capability-coverage.mjs [--mode full|pilot|managed|self-hosted|emerging] [--coverage path --assessments path]');
   opt[key]=args.shift();
  }
  check(opt.mode==='full'||(opt.coverage&&opt.assessments),'Subset validation requires explicit candidate coverage and assessment paths');
  const read=(path,fallback)=>path?JSON.parse(readFileSync(path,'utf8')):json(fallback);
  console.log(JSON.stringify(validateCoverage(read(opt.coverage,'data/capability-assessment-coverage.json'),read(opt.assessments,'data/capability-assessments.json'),opt.mode),null,2));
 }catch(error){console.error(error.message);process.exitCode=1;}
}
