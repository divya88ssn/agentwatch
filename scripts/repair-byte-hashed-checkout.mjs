// Opt-in compatibility repair for an existing clean checkout after LF attributes land.
// Never resets, stages, rewrites arbitrary changes, or modifies CI artifacts.
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,lstatSync,realpathSync} from 'node:fs';
import {join,relative,sep} from 'node:path';
const git=(...args)=>execFileSync('git',args,{maxBuffer:32*1024*1024});
const info=(...args)=>git(...args).toString().trim();
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
try{
 const args=process.argv.slice(2),apply=args.length===1&&args[0]==='--apply';
 check(apply||args.length===0,'Usage: node scripts/repair-byte-hashed-checkout.mjs [--apply]');
 const root=realpathSync(info('rev-parse','--show-toplevel'));process.chdir(root);
 const head=info('rev-parse','HEAD'),indexEntries=git('ls-files','--stage','-z');
 check(!info('status','--porcelain','--untracked-files=no'),'Tracked changes present. Stop; preserve your edits. A side-by-side fresh clone is safer.');
 const paths=git('ls-files','-z','--','*.json','*.md','*.mjs','*.ts','*.tsx','*.py').toString().split('\0').filter(Boolean);
 const fixes=[];
 for(const path of paths){
  const file=join(root,path),rel=relative(root,realpathSync(file));
  check(rel===path.split('/').join(sep)&&lstatSync(file).isFile(),'Not an ordinary tracked file: '+path);
  const current=readFileSync(file),expected=git('show',head+':'+path);
  check(expected.equals(git('show',':'+path)),'Staged blob differs from HEAD: '+path);
  if(current.equals(expected))continue;
  // Byte-preserving check: only the CR immediately before LF may be removed.
  const normalized=Buffer.from(current.toString('latin1').replace(/\r\n/g,'\n'),'latin1');
  check(normalized.equals(expected),'Non-line-ending difference; no files changed: '+path);
  fixes.push({path,file,expected,current});
 }
 if(apply){
  // Check all bytes before any rewrite, including changes made after initial inspection.
  for(const x of fixes)check(readFileSync(x.file).equals(x.current),'File changed during inspection: '+x.path);
  check(info('rev-parse','HEAD')===head&&git('ls-files','--stage','-z').equals(indexEntries),'HEAD or staged entries changed during inspection');
  for(const x of fixes)writeFileSync(x.file,x.expected);
  // Git may retain stale stat sizes from the pre-attribute CRLF checkout.
  // Refresh only these already verified identical files; index blob IDs do not change.
  for(const x of fixes)check(readFileSync(x.file).equals(x.expected),'File changed before stat refresh: '+x.path);
  if(fixes.length)execFileSync('git',['checkout-index','--force','--index','-z','--stdin'],{input:Buffer.from(fixes.map(x=>x.path).join('\0')+'\0')});
  check(info('rev-parse','HEAD')===head&&git('ls-files','--stage','-z').equals(indexEntries),'HEAD or staged entries changed during stat refresh');
  for(const x of fixes)check(readFileSync(x.file).equals(x.expected),'File differs after stat refresh: '+x.path);
  check(!info('status','--porcelain','--untracked-files=no'),'Tracked status is not clean after repair; inspect before proceeding.');
 }
 console.log((apply?'Repaired ':'Would repair ')+fixes.length+' tracked CRLF file(s); no commits or user content changes.');
 if(!apply&&fixes.length)console.log('If this is your intended clean checkout, rerun with --apply.');
}catch(e){console.error(e.message);process.exitCode=1}
