// C308: distinct canonical IDs only, not path counts or an exclusive ranking.
// C306's typed profile projection is the sole input: it excludes facet, granular
// and control records, and provides scope/status/freshness for each mode.
import { IMPLEMENTATION_MODES } from './capability-assessment-contract';
import type { ImplementationMode } from './capability-assessment-contract';
import type { projectCanonicalProfiles } from './capability-assessment';
type Profile = ReturnType<typeof projectCanonicalProfiles> extends Map<string,infer P> ? P : never;
type Row = Profile['groups'][number]['rows'][number];
type Bucket='released'|'conditional'|'preview'|'planned'|'withdrawn'|'unknown';
const buckets:Bucket[]=['released','conditional','preview','planned','withdrawn','unknown'];
type Members = Record<Bucket,Record<ImplementationMode,string[]>>;
const empty=()=>Object.fromEntries(buckets.map(k=>[k,Object.fromEntries(IMPLEMENTATION_MODES.map(m=>[m,[]]))])) as unknown as Members;
function summarize(rows:readonly Row[],visible?:ReadonlySet<string>) {
 const members=empty();
 const shown=rows.filter(r=>!visible||visible.has(r.targetId));
 const add=(b:Bucket,m:ImplementationMode,id:string)=>{if(!members[b][m].includes(id))members[b][m].push(id);};
 for(const row of shown){
  // A row may have multiple active modes, and unresolved subpaths as well.
  let present=false,unresolved=false;
  for(const path of row.result.paths){
   const applicable=['not-filtered','matched'].includes(path.applicability);
   if(!applicable||path.status==='conflicting'||path.status==='unverified'||path.freshness!=='recorded'||path.modes.includes('unverified'))unresolved=true;
   for(const detail of path.modeDetails){
    if(!applicable||path.status==='conflicting'||path.status==='unverified'||detail.freshness!=='recorded'||detail.status==='unverified'||detail.status==='conflicting'){unresolved=true;continue;}
    // Distinguish negative withdrawal history from present unsupported.
    const bucket:Bucket=detail.status==='withdrawn'?'withdrawn':detail.status==='planned'?'planned':detail.status==='preview'?'preview':detail.status==='conditional'?'conditional':'released';
    add(bucket,detail.mode,row.targetId);
    if(bucket==='released'||bucket==='conditional'||bucket==='preview')present=true;
   }
   // A planned alternate of the same mode as an active claim is absent from
   // C306 modeDetails. Retain only separately qualified plans, never relabel
   // the current detail as planned. The raw future record remains in drilldown.
   if(applicable&&path.history.some(r=>r.lifecycle==='removed-withdrawn'))for(const history of path.history.filter(r=>r.lifecycle==='removed-withdrawn'))add('withdrawn',history.mode,row.targetId);
  }
  if(!present||unresolved||row.result.unverifiedReason!==null)add('unknown','unverified',row.targetId);
 }
 // CURRENT is a union of released/conditional/preview, with qualification
 // visible separately; neither planned nor withdrawn count as current.
 const current=Object.fromEntries(IMPLEMENTATION_MODES.map(mode=>[mode,shown.filter(row=>['released','conditional','preview','unknown'].some(b=>members[b as Bucket][mode].includes(row.targetId))).map(row=>row.targetId)])) as Record<ImplementationMode,string[]>;
 const count=(values:Record<ImplementationMode,string[]>)=>Object.fromEntries(IMPLEMENTATION_MODES.map(m=>[m,values[m].length])) as Record<ImplementationMode,number>;
 return {fullDenominator:rows.length,visibleDenominator:shown.length,nonexclusive:true as const,members,counts:Object.fromEntries(buckets.map(b=>[b,count(members[b])])),currentMembers:current,currentCounts:count(current)};
}
export function summarizeCanonicalProfileModes(profile:Profile,visible?:ReadonlySet<string>){
 return {agentId:profile.agentId,...summarize(profile.groups.flatMap(g=>g.rows),visible),themes:profile.groups.map(g=>({theme:g.theme,...summarize(g.rows,visible)}))};
}
