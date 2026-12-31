import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,readFileSync,rmSync,copyFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
test('existing Windows-style clean CRLF checkout repair is opt-in, exact, and refuses substantive edits',()=>{
 const repo=mkdtempSync(join(tmpdir(),'byte-hash-repair-'));
 try{
  const run=(cmd,args)=>execFileSync(cmd,args,{cwd:repo,stdio:['ignore','pipe','pipe'],encoding:'utf8'}),git=(...args)=>run('git',args).trim();
  git('init','-b','main');git('config','user.name','fixture');git('config','user.email','fixture@example.invalid');git('config','core.autocrlf','true');
  writeFileSync(join(repo,'a.json'),'{\r\n  "a": 1\r\n}\r\n');
  writeFileSync(join(repo,'b.json'),'{\r\n  "b": 1\r\n}\r\n');
  git('add','.');git('commit','-m','fixture CRLF worktree / LF blobs');
  writeFileSync(join(repo,'.gitattributes'),'*.json text eol=lf\n');git('add','.gitattributes');git('commit','-m','fixture attributes');
  copyFileSync(new URL('../scripts/repair-byte-hashed-checkout.mjs',import.meta.url),join(repo,'repair.mjs'));
  const head=git('rev-parse','HEAD'),index=git('ls-files','--stage'),a=join(repo,'a.json'),b=join(repo,'b.json'),aRaw=readFileSync(a),bRaw=readFileSync(b);
  assert.match(run(process.execPath,['repair.mjs']),/Would repair 2/);assert.deepEqual(readFileSync(a),aRaw);
  writeFileSync(b,'{"changed":true}\n');assert.throws(()=>run(process.execPath,['repair.mjs','--apply']),/Tracked changes present/);assert.deepEqual(readFileSync(a),aRaw);
  writeFileSync(b,bRaw);git('add','b.json'); // checked same content, no staged data change
  assert.match(run(process.execPath,['repair.mjs','--apply']),/Repaired 2/);
  assert.equal(readFileSync(a,'utf8'),git('show','HEAD:a.json')+'\n');
  assert.equal(readFileSync(b,'utf8'),git('show','HEAD:b.json')+'\n');
  assert.equal(git('rev-parse','HEAD'),head);assert.equal(git('ls-files','--stage'),index);assert.equal(git('status','--porcelain','--untracked-files=no'),'');
  assert.match(run(process.execPath,['repair.mjs','--apply']),/Repaired 0/);
 }finally{rmSync(repo,{recursive:true,force:true})}
});
