// CEE two-phase proof: static receipt checks plus a mandatory local Git/object check.
// Git checks prove versioned content and local history, not remote CI execution or identity.
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {timestamp} from './validate-capability-assessments.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const assert=(ok,msg)=>{if(!ok)throw Error('CEE publication: '+msg)};
const hex=(v,n)=>typeof v==='string'&&new RegExp('^[0-9a-f]{'+n+'}$').test(v);
const text=v=>typeof v==='string'&&v.trim()===v&&v.length>0;
const date=v=>{assert(typeof v==='string'&&v.includes('T'),'invalid actual timestamp');return timestamp(v,'CEE actual timestamp')};
const fields=(obj,keys)=>assert(obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k)),'unexpected or missing proof fields');
const canon=v=>Array.isArray(v)?v.map(canon):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canon(v[k])])):v;
const sha=b=>createHash('sha256').update(b).digest('hex');
const fp=v=>sha(JSON.stringify(canon(v)));
const same=(a,b)=>fp(a)===fp(b);
const overlayPath='data/capability-evidence-expansion.json',registryPath='data/backfill/capability-evidence-expansion/accepted-receipts.json';
export const stagePath=wave=>'data/backfill/capability-evidence-expansion/publication-stage/'+wave+'.json';
export const ciResultPath=wave=>'data/backfill/capability-evidence-expansion/publication-ci/'+wave+'.json';
export const ciPath=wave=>'data/backfill/capability-evidence-expansion/publication-ci/'+wave+'.txt';
export function validateStageProposal(q,{wave,reviews,parent,priorRegistry,composed,manifestSha256,asOf=Date.now()}){
 fields(q,['schemaVersion','stageApproved','owner','ownerDecisionRef','approvedAt','waveId','manifestSha256','parentOverlaySha256','priorReceiptsSha256','packetSha256s','reviewSha256s','reviewedHead','reviewedTree','composedSha256']);
 assert(q.schemaVersion===2&&q.stageApproved===true&&q.waveId===wave.waveId&&q.manifestSha256===manifestSha256&&q.parentOverlaySha256===fp(parent)&&q.priorReceiptsSha256===fp(priorRegistry)&&same(q.packetSha256s,wave.packets.map(fp))&&same(q.reviewSha256s,reviews.map(fp))&&q.composedSha256===fp(composed),'owner stage authorization binding mismatch');
 for(const ref of ['owner','ownerDecisionRef'])assert(text(q[ref]),'missing stage owner reference '+ref);
 for(const k of ['reviewedHead','reviewedTree'])assert(hex(q[k],40),'invalid reviewed Git identity');
 assert(reviews.every(r=>r.reviewedHead===q.reviewedHead&&r.reviewedTree===q.reviewedTree&&date(r.reviewedAt)<=date(q.approvedAt)),'owner stage decision predates/mismatches exact reviewed tree');
 assert(date(q.approvedAt)<=asOf,'future stage approval');
 return true;
}
export function validatePublicationProof(p,context){
 const {asOf=Date.now()}=context;
 fields(p,['proposal','stageProof','activation']);
 const q=p.proposal,s=p.stageProof,a=p.activation;
 validateStageProposal(q,context);
 fields(s,['proposalSha256','stagedMerge','stagedTree','stageBase','stageHead','mergedAt','ciCommand','ciExitCode','ciStartedAt','ciCompletedAt','ciLogSha256','ciRef']);
 fields(a,['approved','activationOwner','activationDecisionRef','approvedAt','stageProofSha256']);

 for(const ref of ['ciRef','activationOwner','activationDecisionRef'])assert(text(s[ref]??a[ref]),'missing activation/CI reference '+ref);
 for(const k of ['stagedMerge','stagedTree','stageBase','stageHead'])assert(hex(s[k],40),'invalid staged Git identity');
 assert(new Set([q.reviewedHead,s.stagedMerge,s.stageBase,s.stageHead]).size===4||q.reviewedHead===s.stageBase&&new Set([s.stagedMerge,s.stageBase,s.stageHead]).size===3,'self-referential staged merge');
 assert(s.proposalSha256===fp(q)&&s.ciCommand==='npm run ci'&&s.ciExitCode===0&&s.ciRef===ciPath(q.waveId)&&hex(s.ciLogSha256,64),'stage/CI binding or failure');
 const times=[q.approvedAt,s.mergedAt,s.ciStartedAt,s.ciCompletedAt,a.approvedAt].map(date);
 assert(times.every((t,i)=>i===0||times[i-1]<=t)&&times.at(-1)<=asOf,'proof chronology or future date');
 assert(a.approved===true&&a.activationOwner===q.owner&&a.activationDecisionRef!==q.ownerDecisionRef&&a.stageProofSha256===fp(s),'activation approval missing or not bound to exact stage proof');
 return true;
}
export const ciHeader=s=>'CEE STAGE CI '+s.stagedMerge+' '+s.stagedTree+' '+s.ciStartedAt+' '+s.ciCommand+'\n';
export const ciFooter=s=>'\nCEE STAGE CI RESULT '+s.stagedMerge+' '+s.ciExitCode+' '+s.ciCompletedAt+'\n';
export function verifyPublicationGit(p,{reviews,repo=root,mainRef='refs/remotes/origin/main'}={}){
 const q=p.proposal,s=p.stageProof;
 const git=(...args)=>execFileSync('git',['-C',repo,...args],{encoding:'utf8',maxBuffer:16*1024*1024}).trim();
 const bytes=(ref,path)=>execFileSync('git',['-C',repo,'show',ref+':'+path],{maxBuffer:16*1024*1024});
 const json=(ref,path)=>JSON.parse(bytes(ref,path));
 const eq=(a,b,msg)=>assert(same(a,b),msg);
 // Stage must already be on fetched authoritative main's first-parent chain.
 assert(git('rev-list','--first-parent',mainRef).split(/\r?\n/).includes(s.stagedMerge),'stage merge not on main first-parent history');
 try{git('merge-base','--is-ancestor',s.stagedMerge,'HEAD')}catch{throw Error('CEE publication: activation HEAD does not descend from staged merge')}
 assert(git('show','-s','--format=%T',s.stagedMerge)===s.stagedTree,'stage tree mismatch');
 assert(git('show','-s','--format=%P',s.stagedMerge)===s.stageBase+' '+s.stageHead,'stage parents mismatch');
 assert(git('rev-parse',s.stageHead+'^{tree}')===s.stagedTree,'stage merge differs from exact staged head tree');
 assert(Date.parse(git('show','-s','--format=%cI',s.stagedMerge))===date(s.mergedAt),'stage merge timestamp mismatch');
 assert(git('rev-parse',q.reviewedHead+'^{tree}')===q.reviewedTree,'reviewed tree mismatch');
 git('merge-base','--is-ancestor',q.reviewedHead,s.stageBase);
 const lanes=['managed','self-hosted','emerging'],aliases=q.waveId==='pilot'?['dots','hermes','poke']:lanes;
 for(let i=0;i<lanes.length;i++){
  const packetPath='data/backfill/capability-evidence-expansion/'+q.waveId+'-candidate/'+lanes[i]+'.json';
  assert(fp(json(q.reviewedHead,packetPath))===q.packetSha256s[i]&&fp(json(s.stagedMerge,packetPath))===q.packetSha256s[i],'reviewed packet blob mismatch '+lanes[i]);
  const reviewPath='docs/engineering/phase3-capability-atlas/evidence-expansion/'+q.waveId+'/reviews/'+aliases[i]+'-adjudication.json';
  const {reviewedHead,reviewedTree,...adjudication}=reviews[i];
  eq(json(q.reviewedHead,reviewPath),adjudication,'reviewed adjudication blob mismatch '+lanes[i]);
  eq(json(s.stagedMerge,reviewPath),adjudication,'staged adjudication blob mismatch '+lanes[i]);
 }
 const proposalPath=stagePath(q.waveId);
 eq(json(s.stagedMerge,proposalPath),q,'staged proposal differs from receipt');
 // Proposal must be introduced by the stage merge, not replayed.
 git('merge-base','--is-ancestor',s.stageBase,s.stageHead);
 assert(date(q.approvedAt)<=Date.parse(git('show','-s','--format=%cI',s.stageHead))&&Date.parse(git('show','-s','--format=%cI',s.stageHead))<=date(s.mergedAt),'stage commit chronology mismatch');
 assert(git('diff','--name-status',s.stageBase,s.stagedMerge)==='A\t'+proposalPath,'proposal not introduced by stage merge');
 for(const [path,hash] of [[overlayPath,q.parentOverlaySha256],[registryPath,q.priorReceiptsSha256]]){
  assert(sha(bytes(s.stageBase,path))===sha(bytes(s.stagedMerge,path)),'staging modified accepted file '+path);
  assert(fp(json(s.stagedMerge,path))===hash,'staged accepted parent mismatch '+path);
 }
 // CI evidence retained with activation PR, outside the stage commit.
 const log=readFileSync(join(repo,ciPath(q.waveId)));
 assert(log.length>0&&sha(log)===s.ciLogSha256,'actual stage CI log missing or altered');
 assert(log.toString().startsWith(ciHeader(s))&&log.toString().endsWith(ciFooter(s)),'CI log does not identify exact stage command/result');
 eq(JSON.parse(readFileSync(join(repo,ciResultPath(q.waveId)))),s,'CI run result metadata differs from receipt');
 for(const path of [ciPath(q.waveId),ciResultPath(q.waveId)]){
  assert(git('diff','--name-status',s.stagedMerge,'HEAD','--',path)==='A\t'+path,'CI artifact must be introduced after staging: '+path);
  assert(sha(bytes('HEAD',path))===sha(readFileSync(join(repo,path))),'CI artifact differs from committed candidate: '+path);
 }
 return {waveId:q.waveId,stagedMerge:s.stagedMerge,stagedTree:s.stagedTree,ciLogSha256:s.ciLogSha256};
}
