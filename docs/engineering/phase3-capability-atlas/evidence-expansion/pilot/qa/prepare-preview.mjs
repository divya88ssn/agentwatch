// Local-only CEE-03 QA; production accepted overlay/receipts are untouched.
import fs from 'node:fs';
import {validateExpansionCandidate,loadExpansionContext,fingerprint} from './scripts/validate-capability-evidence-expansion.mjs';
import {composeEvidenceExpansion,expansionKey as key} from './src/capability-evidence-expansion.mjs';
const paths=process.argv.slice(2);if(paths.length!==3)throw Error('three explicit candidate packets required');
const inputs=loadExpansionContext(),packets=paths.map(p=>JSON.parse(fs.readFileSync(p,'utf8'))),checks=packets.map(p=>validateExpansionCandidate(p,inputs));
if(packets.map(p=>p.laneId).join(',')!=='managed,self-hosted,emerging')throw Error('lane order');
const overlay={...inputs.overlay,waves:[{waveId:'pilot',packets}]},proposed=composeEvidenceExpansion(inputs.assessments,inputs.coverage,overlay),ds=packets.flatMap(p=>p.dispositions),ks=new Set(ds.map(key));
if(ks.size!==27||ds.length!==27)throw Error('wrong cohort');
const baselineRecords=inputs.assessments.records,baselineCells=inputs.coverage.cells,after=proposed.coverage.cells;
if(JSON.stringify(proposed.assessments.records.slice(0,baselineRecords.length))!==JSON.stringify(baselineRecords))throw Error('baseline records changed');
for(const old of baselineCells){const n=after.find(c=>key(c)===key(old)&&c.controlProbeId===old.controlProbeId&&c.controlAction===old.controlAction);if(!ks.has(key(old))||old.controlProbeId){if(JSON.stringify(old)!==JSON.stringify(n))throw Error('unexpected coverage change '+key(old));}}
const changed=ds.map(d=>({key:key(d),outcome:d.outcome,accessed:d.accessed,prior:baselineCells.find(c=>key(c)===key(d)&&!c.controlProbeId)?.status??'outside',priorIds:baselineCells.find(c=>key(c)===key(d)&&!c.controlProbeId)?.assessmentIds??[],newIds:d.assessmentIds,composed:after.find(c=>key(c)===key(d)&&!c.controlProbeId)}));
fs.writeFileSync('preview-candidate.json',JSON.stringify(overlay));fs.writeFileSync('preview-assessments.json',JSON.stringify(proposed.assessments));fs.writeFileSync('preview-coverage.json',JSON.stringify(proposed.coverage));
fs.writeFileSync('preview-summary.json',JSON.stringify({classification:'candidate-only, not published',checks,composedSha256:fingerprint(proposed),baselineRecords:baselineRecords.length,composedRecords:proposed.assessments.records.length,baselineCells:baselineCells.length,composedCells:after.length,changed},null,2)+'\n');
const main='src/main.tsx',s=fs.readFileSync(main,'utf8');if(!s.includes('../data/capability-evidence-expansion.json'))throw Error('preview already changed');fs.writeFileSync(main,s.replace('../data/capability-evidence-expansion.json','../preview-candidate.json').replace('<header className="mast">','<div role="status" style={{background:"#ffdb7d",color:"#211900",padding:"0.5rem",fontWeight:700}}>CEE pilot QA ONLY — candidate evidence, NOT published or accepted</div><header className="mast">'));
