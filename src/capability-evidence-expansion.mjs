// CEE accepted-only projection. Build-time validator verifies structural local review
// and publication receipt bindings; candidates never enter this module's input.
export const expansionKey = value => JSON.stringify([value.agentId,value.targetKind,value.targetId]);
export function composeEvidenceExpansion(assessments,coverage,overlay) {
  if (!overlay?.waves?.length) return {assessments,coverage};
  const records=[...assessments.records], cells=[...coverage.cells];
  const byKey=new Map(cells.filter(c=>!c.controlProbeId&&c.targetKind==='v2-leaf').map(c=>[expansionKey(c),c]));
  for(const wave of overlay.waves) for(const packet of wave.packets) {
    records.push(...packet.records);
    for(const d of packet.dispositions) {
      if(d.outcome==='not-attempted')continue;
      const key=expansionKey(d), previous=byKey.get(key);
      const checks=d.sourceChecks.map(({sourceId,url,status,checkedAt,note})=>({sourceId,url,status,checkedAt,note}));
      const cell={agentId:d.agentId,targetKind:d.targetKind,targetId:d.targetId,status:d.outcome,
        checkedAt:d.attemptedAt,lastSuccessAt:d.lastSuccessAt, sourceChecks:[...(previous?.sourceChecks??[]),...checks],
        searchScope:d.searchScope,limitations:d.limitations,nextAction:d.nextAction,
        assessmentIds:[...new Set([...(previous?.assessmentIds??[]),...d.assessmentIds])].sort(),reviewRef:d.reviewRef};
      if(previous)cells[cells.indexOf(previous)]=cell;else cells.push(cell);
      byKey.set(key,cell);
    }
  }
  // Source order is fixed by validated wave and lane order, no control/canonical merge.
  return {assessments:{...assessments,records},coverage:{...coverage,cells}};
}
