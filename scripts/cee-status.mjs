// Accepted CEE work-key reporting only; never replace historical Phase 3 status.
// A planned but unattempted key is not blocked/reviewed, and a material evidence
// disposition is not a product-support, release, or runtime-testing assertion.
import {loadExpansionContext,validateAcceptedExpansion} from './validate-capability-evidence-expansion.mjs';

const context=loadExpansionContext();
const {summary}=validateAcceptedExpansion(context);
const byWave=Object.entries(context.manifest.waves).map(([waveId,w])=>{
 const accepted=context.overlay.waves.find(candidate=>candidate.waveId===waveId);
 const d=accepted?.packets.flatMap(p=>p.dispositions)??[];
 const attempted=d.filter(x=>x.outcome!=='not-attempted').length;
 // Validation already binds every attempted accepted disposition to independent review.
 return {waveId,accepted:Boolean(accepted),planned:w.count,acceptedDispositions:d.length,
  attempted,accessed:d.filter(x=>x.accessed).length,reviewed:attempted,
  material:d.filter(x=>x.assessmentIds.length).length,blocked:d.filter(x=>x.outcome==='unavailable').length,
  plannedNotAttempted:w.count-attempted,
  outcomes:Object.fromEntries(Object.keys(summary.outcomes).map(s=>[s,d.filter(x=>x.outcome===s).length]))};
});
const report={...summary,byWave};
if(process.argv.includes('--json'))console.log(JSON.stringify(report,null,2));
else{
 console.log('CEE evidence expansion — accepted overlay only');
 console.log('Research disposition counts do not establish capability support or runtime behavior.');
 console.log(`Planned ${report.planned}; attempted ${report.attempted}; accessed ${report.accessed}; independently reviewed ${report.reviewed}; material ${report.material}; blocked ${report.blocked}; planned not attempted ${report.plannedNotAttempted}.`);
 console.log(`Accepted waves: ${report.waves}; accepted dispositions: ${report.acceptedDispositions}.`);
 for(const w of byWave)console.log(`${w.waveId}: ${w.accepted?'accepted':'not accepted'} — planned ${w.planned}, attempted ${w.attempted}, accessed ${w.accessed}, reviewed ${w.reviewed}, material ${w.material}, blocked ${w.blocked}, planned not attempted ${w.plannedNotAttempted}`);
}
