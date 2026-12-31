// Manual, no promotion: capture CI evidence only after an actual staged main merge.
import {execFileSync,spawnSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync,existsSync,realpathSync} from 'node:fs';
import {resolve,relative,join,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {fingerprint} from './validate-capability-evidence-expansion.mjs';
import {stagePath,ciPath,ciHeader,ciFooter} from './cee-publication-provenance.mjs';
const [wave,dir,...extra]=process.argv.slice(2),git=(...a)=>execFileSync('git',a,{encoding:'utf8'}).trim();
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
try{
 check(['pilot','depth','high-breadth','remaining-breadth'].includes(wave)&&dir&&!extra.length,'usage: node scripts/capture-cee-stage-ci.mjs <wave> <new-output-directory-outside-repo>');
 const repo=realpathSync(git('rev-parse','--show-toplevel')),out=resolve(dir),outside=p=>{const r=relative(repo,p);return r==='..'||r.startsWith('..'+sep)};
 check(!existsSync(out)&&outside(out)&&outside(realpathSync(resolve(out,'..'))),'output directory must be new and outside repo');
 check(!git('status','--porcelain'),'stage tree must be clean');
 const stagedMerge=git('rev-parse','HEAD'),stagedTree=git('rev-parse','HEAD^{tree}'),parents=git('show','-s','--format=%P',stagedMerge).split(' ');
 check(stagedMerge===git('rev-parse','refs/remotes/origin/main')&&parents.length===2,'HEAD must be actual fetched staged main merge');
 const [stageBase,stageHead]=parents,mergedAt=new Date(git('show','-s','--format=%cI',stagedMerge)).toISOString(),q=JSON.parse(readFileSync(join(repo,stagePath(wave))));
 check(q.waveId===wave&&q.stageApproved===true&&git('diff','--name-status',stageBase,stagedMerge)==='A\t'+stagePath(wave)&&git('rev-parse',stageHead+'^{tree}')===stagedTree,'not an exact proposal-only stage merge');
 execFileSync(process.execPath,['scripts/validate-cee-stage.mjs',wave],{cwd:repo,stdio:'inherit'});
 const s={proposalSha256:fingerprint(q),stagedMerge,stagedTree,stageBase,stageHead,mergedAt,ciCommand:'npm run ci',ciExitCode:null,ciStartedAt:new Date().toISOString(),ciCompletedAt:null,ciLogSha256:null,ciRef:ciPath(wave)};
 const command=process.platform==='win32'?['cmd.exe',['/d','/s','/c','npm run ci']]:['npm',['run','ci']];
 const run=spawnSync(command[0],command[1],{cwd:repo,encoding:'utf8',maxBuffer:32*1024*1024});
 s.ciExitCode=run.status??-1;s.ciCompletedAt=new Date().toISOString();
 const log=ciHeader(s)+(run.stdout??'')+(run.stderr??'')+ciFooter(s);s.ciLogSha256=createHash('sha256').update(log).digest('hex');
 check(git('rev-parse','HEAD')===stagedMerge&&!git('status','--porcelain'),'stage checkout changed during capture; proof discarded');
 mkdirSync(out);writeFileSync(join(out,wave+'.txt'),log);writeFileSync(join(out,wave+'.json'),JSON.stringify(s,null,2)+'\n');
 console.log('Stage CI capture only; no accepted data changed',s);if(s.ciExitCode!==0)process.exitCode=1;
}catch(e){console.error(e.message);process.exitCode=1}
