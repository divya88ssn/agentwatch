// Read-only pre-stage check: reviewed packet/adjudication blobs and pending proposal.
// Does not create an accepted receipt or change consumer data.
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {validateStageCandidate,fingerprint} from './validate-capability-evidence-expansion.mjs';
import {stagePath} from './cee-publication-provenance.mjs';
const [waveId,...extra]=process.argv.slice(2);
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
try{
 check(['pilot','depth','high-breadth','remaining-breadth'].includes(waveId)&&!extra.length,'usage: node scripts/validate-cee-stage.mjs <wave>');
 const q=JSON.parse(readFileSync(stagePath(waveId)));
 check(q.waveId===waveId&&/^[0-9a-f]{40}$/.test(q.reviewedHead)&&/^[0-9a-f]{40}$/.test(q.reviewedTree),'wrong stage identity');
 const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:16*1024*1024}).trim(),lanes=['managed','self-hosted','emerging'],aliases=waveId==='pilot'?['dots','hermes','poke']:lanes;
 check(git('rev-parse',q.reviewedHead+'^{tree}')===q.reviewedTree,'reviewed tree mismatch');
 git('merge-base','--is-ancestor',q.reviewedHead,'HEAD');
 const read=path=>{const reviewed=JSON.parse(git('show',q.reviewedHead+':'+path));check(fingerprint(reviewed)===fingerprint(JSON.parse(readFileSync(path))),'reviewed input drift: '+path);return reviewed};
 const packets=lanes.map(lane=>read('data/backfill/capability-evidence-expansion/'+waveId+'-candidate/'+lane+'.json'));
 const reviews=aliases.map(alias=>({...read('docs/engineering/phase3-capability-atlas/evidence-expansion/'+waveId+'/reviews/'+alias+'-adjudication.json'),reviewedHead:q.reviewedHead,reviewedTree:q.reviewedTree}));
 console.log(JSON.stringify(validateStageCandidate(q,{waveId,packets},reviews),null,2));
}catch(e){console.error(e.message);process.exitCode=1}
