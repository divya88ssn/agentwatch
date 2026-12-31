import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import ts from 'typescript';
const root=new URL('..',import.meta.url);
const contract=await import('data:text/javascript;base64,'+Buffer.from(ts.transpileModule(readFileSync(new URL('src/capability-assessment-contract.ts',root),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText).toString('base64'));
const json=p=>JSON.parse(readFileSync(new URL(p,root),'utf8'));
const defs=json('docs/engineering/phase3-capability-atlas/contracts/c304-v1.schema.json').$defs;
test('C304 fixture type checks independent axes, null dates, scoped mode and control pair',()=>{
 execFileSync(process.execPath,[fileURLToPath(new URL('node_modules/typescript/bin/tsc',root)),'--strict','--noEmit','--skipLibCheck','--target','ES2022','--moduleResolution','bundler','--module','esnext',fileURLToPath(new URL('tests/fixtures/c304-synthetic.ts',root))],{cwd:fileURLToPath(root)});
});
test('C304 type and machine-readable shape enum contracts stay aligned',()=>{
 const a=defs.assessmentRecord.properties;
 assert.deepEqual(a.mode.enum,contract.IMPLEMENTATION_MODES);
 assert.deepEqual(a.evidenceState.enum,contract.EVIDENCE_STATES);
 assert.deepEqual(a.lifecycle.enum,contract.LIFECYCLES);
 assert.deepEqual(a.assertion.enum,contract.ASSERTIONS);
 assert.deepEqual(a.targetKind.enum,contract.TARGET_KINDS);
 assert.deepEqual(a.controlAction.enum,contract.CONTROL_ACTIONS);
 assert.deepEqual(defs.evidenceRef.properties.kind.enum,contract.EVIDENCE_KINDS);
 assert.deepEqual(defs.coverageCell.properties.status.enum,contract.COVERAGE_STATES);
 assert.deepEqual(defs.sourceCheck.properties.status.enum,contract.SOURCE_CHECK_STATES);
 assert.deepEqual(defs.assessmentRecord.dependentRequired,{controlProbeId:['controlAction'],controlAction:['controlProbeId']});
 assert.deepEqual(defs.coverageCell.dependentRequired,defs.assessmentRecord.dependentRequired);
 for(const key of ['version','plan','platform','geography','deployment']) assert.ok(defs.scope.properties[key].anyOf.some(x=>x.type==='null'));
 assert.ok(defs.coverageManifest.required.includes('exclusionReason'));
 assert.deepEqual(defs.coverageManifest.properties.exclusionReason.anyOf,[{type:'string',minLength:1},{type:'null'}]);
 for(const key of ['sourcePublishedAt','observedEventDate']) assert.ok(a[key].anyOf.some(x=>x.type==='null'));
});
test('C304 initial documentary datasets distinguish research plan and no reviewed cells, not support',()=>{
 const a=json('data/capability-assessments.json'),c=json('data/capability-assessment-coverage.json');
 assert.equal(a.schemaVersion,contract.ASSESSMENT_SCHEMA_VERSION);
 assert.equal(c.schemaVersion,contract.ASSESSMENT_SCHEMA_VERSION);
 assert.deepEqual(c.planned,{canonical:378,granular:504,controlsMinimum:147});
 // C309 owns frozen manifest and C310+ own reviewed records; do not pin the future corpus empty.
 if(c.manifest===null){assert.deepEqual(c.cells,[]);assert.deepEqual(a.records,[]);}
});
test('C304 frozen exact shape, type contract, and synthetic fixture hashes',()=>{
 const freeze=json('docs/engineering/phase3-capability-atlas/contracts/c304-freeze.json');
 assert.equal(freeze.schemaVersion,1);
 for(const [file,expected] of Object.entries(freeze.sha256)) assert.equal(createHash('sha256').update(readFileSync(new URL(file,root))).digest('hex'),expected);
});
