// C313 uses frozen C308 definitions and C306 exact typed control context.
// No generic capability or neighboring probe is a substitute for action evidence.
import type {CapabilityTargetKind} from './capability-profile';
import type {AssessmentRecord,CoverageCell,ControlAction,ImplementationMode} from './capability-assessment-contract';
import {IMPLEMENTATION_MODES} from './capability-assessment-contract';
import {selectCapabilityAssessment,projectCanonicalProfiles} from './capability-assessment';
import {presentAssessment,atlasSelectionOptions} from './capability-atlas-view';
import type {AtlasFilters,AtlasCell} from './capability-atlas-view';
import {summarizeCanonicalProfileModes} from './capability-mode-distribution';
export type ControlProbe={id:string;groupId:string;targetKind:CapabilityTargetKind;targetId:string;action:ControlAction;definition:string;evidenceRequired:string;exclusions:string;rationale:string};
export type ControlLens={schemaVersion:1;groups:{id:string;name:string}[];probes:ControlProbe[]};
export const orderedControlGroups=(lens:ControlLens)=>lens.groups.map(g=>({...g,probes:lens.probes.filter(p=>p.groupId===g.id)}));
export function visibleControlProbes(lens:ControlLens,group:string,action:string){
 return orderedControlGroups(lens).filter(g=>group==='all'||g.id===group).flatMap(g=>g.probes.filter(p=>action==='all'||p.action===action));
}
export function controlCell(records:AssessmentRecord[],coverage:CoverageCell[],agentId:string,probe:ControlProbe,filters:AtlasFilters):AtlasCell {
 const query={agentId,targetKind:probe.targetKind,targetId:probe.targetId,controlProbeId:probe.id,controlAction:probe.action};
 return presentAssessment(selectCapabilityAssessment(records,coverage,query,atlasSelectionOptions(filters)),filters);
}
type Profile=ReturnType<typeof projectCanonicalProfiles> extends Map<string,infer P>?P:never;
/** Project only the visible, per-mode C306 record IDs used by C311 display.
 * C308 owns the actual distinct-ID and lifecycle bucket aggregation. */
export function profileModeDistribution(profile:Profile,filters:AtlasFilters,theme:string){
 const visible=new Set<string>();
 const groups=profile.groups.map(group=>({...group,rows:group.rows.map(row=>{
  const display=presentAssessment(row.result,filters);
  if((theme==='all'||theme===group.theme.id)&&display.hasMatch)visible.add(row.targetId);
  const actual=display.groups.flatMap(group=>group.items.map(item=>({...item,groupMode:group.mode})));
  const paths=row.result.paths.flatMap(path=>{
   const matches=actual.filter(item=>item.path.key===path.key);
   if(!matches.length)return [];
   const recordIds=new Set(matches.flatMap(m=>m.records.map(r=>r.id)));
   const modeDetails=path.modeDetails.flatMap(detail=>{
    const related=matches.filter(m=>m.detail?.mode===detail.mode);
    const ids=detail.recordIds.filter(id=>related.some(m=>m.records.some(r=>r.id===id)));
    return ids.length?[{...detail,recordIds:ids}]:[];
   });
   return [{...path,active:path.active.filter(r=>recordIds.has(r.id)),history:path.history.filter(r=>recordIds.has(r.id)),planned:path.planned.filter(r=>recordIds.has(r.id)),modeDetails,
    modes:IMPLEMENTATION_MODES.filter(mode=>matches.some(m=>m.groupMode===mode)) as ImplementationMode[]}];
  });
  const unresolved=display.groups.find(g=>g.mode==='unverified');
  return {...row,result:{...row.result,paths,unverifiedReason:unresolved?.placeholder??(unresolved?.items.length?'Unresolved visible path.':null)}};
 })}));
 const full=summarizeCanonicalProfileModes(profile);
 const filtered=summarizeCanonicalProfileModes({...profile,groups},visible);
 return {full,filtered,visible};
}
