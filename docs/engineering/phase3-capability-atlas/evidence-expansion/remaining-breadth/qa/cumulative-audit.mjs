import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {loadExpansionContext,fingerprint,verifyAcceptedExpansion} from '../../../../../../scripts/validate-capability-evidence-expansion.mjs';
import {composeEvidenceExpansion,expansionKey as key} from '../../../../../../src/capability-evidence-expansion.mjs';
const c=loadExpansionContext(),args=process.argv.slice(2);
const root=fileURLToPath(new URL('../../../../../../',import.meta.url));
// A committed activation candidate can validate stage proofs without being on main.
// Caller must fetch the canonical remote before using the actual-main label.
const ref=(r)=>execFileSync('git',['rev-parse',r],{cwd:root,encoding:'utf8'}).trim();
const classification=args.length?'candidate-only':ref('HEAD')===ref('refs/remotes/origin/main')?'actual accepted main':'validated committed candidate — not actual main';
const overlay=args.length?{...c.overlay,waves:[...c.overlay.waves,{waveId:'remaining-breadth',packets:args.map(p=>JSON.parse(fs.readFileSync(p,'utf8')))}]}:c.overlay;
if(!args.length)verifyAcceptedExpansion(c);
const check=(x,msg)=>{if(!x)throw Error(msg)};
const out=composeEvidenceExpansion(c.assessments,c.coverage,overlay),m=c.manifest;
check(overlay.waves.length===4,'not all four waves');
const allWork=Object.values(m.waves).flatMap(x=>x.keys),ds=overlay.waves.flatMap(w=>w.packets.flatMap(p=>p.dispositions)),workKeys=new Set(allWork.map(key)),actualKeys=new Set(ds.map(key));
check(allWork.length===1109&&ds.length===1109&&workKeys.size===1109&&actualKeys.size===1109&&[...workKeys].every(k=>actualKeys.has(k)),'work key discrepancy');
const allLeaf=Object.keys(m.scope.agents).flatMap(agentId=>Object.keys(m.scope.leaves).map(targetId=>({agentId,targetKind:'v2-leaf',targetId}))),allLeafKeys=new Set(allLeaf.map(key));
check(allLeaf.length===1176&&allLeafKeys.size===1176,'full roster discrepancy');
const cv=out.coverage.cells.filter(v=>v.targetKind==='v2-leaf'&&!v.controlProbeId),cvMap=new Map(cv.map(v=>[key(v),v]));check(cv.length===1176&&cvMap.size===1176&&[...allLeafKeys].every(k=>cvMap.has(k)),'missing final leaf');
const uninvolved=allLeaf.filter(v=>!workKeys.has(key(v))),beforeMap=new Map(c.coverage.cells.filter(v=>v.targetKind==='v2-leaf'&&!v.controlProbeId).map(v=>[key(v),v]));check(uninvolved.length===67&&uninvolved.every(v=>fingerprint(cvMap.get(key(v)))===fingerprint(beforeMap.get(key(v)))&&beforeMap.get(key(v)).status==='documented'),'original excluded baseline changed');
check(fingerprint(c.assessments.records)===fingerprint(out.assessments.records.slice(0,c.assessments.records.length)),'original records changed');
const nonLeaf=v=>v.targetKind!=='v2-leaf'||v.controlProbeId;check(fingerprint(c.coverage.cells.filter(nonLeaf))===fingerprint(out.coverage.cells.filter(nonLeaf)),'canonical/control historical coverage changed');
const rr=out.assessments.records.filter(r=>r.targetKind==='v2-leaf'&&!r.controlProbeId);const recBy=new Map();for(const r of rr){const k=key(r);recBy.set(k,[...(recBy.get(k)||[]),r]);}
const count=(xs,f)=>Object.fromEntries([...new Set(xs.map(f))].sort().map(k=>[k,xs.filter(v=>f(v)===k).length]));
const stats=vs=>{const keys=vs.map(key),records=keys.flatMap(k=>recBy.get(k)||[]),positive=records.filter(r=>r.assertion==='positive'),material=keys.filter(k=>(recBy.get(k)||[]).some(r=>r.assertion==='positive'||r.assertion==='negative')),currentOrPreview=keys.filter(k=>(recBy.get(k)||[]).some(r=>r.assertion==='positive'&&['released','beta-preview'].includes(r.lifecycle))),plannedOnly=material.filter(k=>(recBy.get(k)||[]).some(r=>r.lifecycle==='planned')&&!currentOrPreview.includes(k));return {planned:vs.length,reviewed:keys.filter(k=>cvMap.has(k)&&cvMap.get(k).status!=='not-attempted').length,material:material.length,documentaryReleasedOrPreview:currentOrPreview.length,plannedOnly:plannedOnly.length,unknownNoMaterial:keys.length-material.length,dispositions:count(keys.map(k=>cvMap.get(k)),v=>v.status),modesOfPositivePaths:count(positive,r=>r.mode),lifecycles:count(positive,r=>r.lifecycle)}};
const waveStats=overlay.waves.map(w=>{const ds=w.packets.flatMap(p=>p.dispositions),r=w.packets.flatMap(p=>p.records);return {waveId:w.waveId,planned:ds.length,attempted:ds.filter(x=>x.outcome!=='not-attempted').length,accessed:ds.filter(x=>x.accessed).length,reviewed:ds.filter(x=>x.outcome!=='not-attempted'&&x.reviewRef).length,newMaterial:new Set(r.map(key)).size,newPaths:r.length,blocked:ds.filter(x=>x.outcome==='unavailable').length,outcomes:count(ds,d=>d.outcome),sourceChecks:ds.reduce((n,d)=>n+d.sourceChecks.length,0)}});
const audit={classification,composedFingerprint:fingerprint(out),workKeys:ds.length,originalNonWorkDocumented:67,depthKeys:allWork.filter(w=>w.cohort==='depth').length,breadthKeys:allWork.filter(w=>w.cohort==='breadth').length,records:out.assessments.records.length,coverageCells:out.coverage.cells.length,canonical:378,controls:147,genericFacetsOutsideScope:21,all:stats(allLeaf),byAgent:Object.fromEntries(Object.keys(m.scope.agents).map(a=>[a,stats(allLeaf.filter(v=>v.agentId===a))])),byDomain:Object.fromEntries([...new Set(Object.values(m.scope.leaves))].map(d=>[d,stats(allLeaf.filter(v=>m.scope.leaves[v.targetId]===d))])),waves:waveStats};
console.log(JSON.stringify(audit,null,2));
