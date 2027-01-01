import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const json=n=>JSON.parse(read('data/'+n+'.json'));
const compile=(module,imports={})=>{
 let source=ts.transpileModule(read('src/'+module+'.ts'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
 for(const [key,value] of Object.entries(imports))source=source.replaceAll("'./"+key+"'",JSON.stringify(value)).replaceAll('"./'+key+'"',JSON.stringify(value));
 return 'data:text/javascript;base64,'+Buffer.from(source).toString('base64');
};
const contract=compile('capability-assessment-contract'),profile=compile('capability-profile'),assessment=compile('capability-assessment',{'capability-assessment-contract':contract,'capability-profile':profile}),detail=compile('capability-evidence-detail',{'capability-assessment':assessment});
const {parseRoute,routeHash,buildRouteContext}=await import(compile('atlas-routing',{'capability-assessment-contract':contract,'capability-assessment':assessment,'capability-evidence-detail':detail}));
const catalog=json('catalog'),legacy=json('capabilities'),taxonomy=json('capability-taxonomy-v2'),releases=json('releases'),workflows=json('workflows'),records=json('capability-assessments').records;
const ctx=buildRouteContext(catalog,legacy,taxonomy,releases,workflows,records);
test('Phase 3B routes round-trip with safe overview fallback and no arbitrary routes',()=>{
 for(const view of ['competitive','evolution']){
  assert.deepEqual(parseRoute(routeHash({view}),ctx),{view});
  for(const bad of ['unknown','https%3A%2F%2Fexternal.invalid','hermes/extra'])assert.deepEqual(parseRoute('#'+view+'/'+bad,ctx),{view});
 }
 assert.deepEqual(parseRoute('#competitive/%FF',ctx),{view:'agent'});
 assert.deepEqual(parseRoute('#evolution/%00',ctx),{view:'agent'});
 for(const d of taxonomy.domains) assert.deepEqual(parseRoute('#landscape/'+d.id,ctx),{view:'landscape',id:d.id});
 assert.deepEqual(parseRoute('#atlas-v2/compare',ctx),{view:'capability',atlas:{kind:'compare'}});
});
