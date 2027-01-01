// Offline strict feature validation with the existing accepted snapshot gate.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import ts from 'typescript';
import {landscape,loadLandscapeContext,LandscapeSnapshotStale,validateTechnologyLandscape} from './validate-technology-landscape.mjs';
const root=new URL('../',import.meta.url), read=path=>readFileSync(new URL(path,root),'utf8');
const compile=(name,imports={},ext='ts')=>{
 let source=ts.transpileModule(read('src/'+name+'.'+ext).replace(/^import '.+\.css';\n/gm,''),{fileName:name+'.'+ext,compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022,...(ext==='tsx'?{jsx:ts.JsxEmit.React}:{})}}).outputText;
 for(const [k,v] of Object.entries(imports))source=source.replaceAll("'./"+k+"'",JSON.stringify(v)).replaceAll('"./'+k+'"',JSON.stringify(v));
 source=source.replaceAll("'react'",JSON.stringify(import.meta.resolve('react'))).replaceAll('"react"',JSON.stringify(import.meta.resolve('react')));
 return 'data:text/javascript;base64,'+Buffer.from(source).toString('base64');
};
const contract=compile('capability-assessment-contract'),profile=compile('capability-profile');
const assessment=compile('capability-assessment',{'capability-assessment-contract':contract,'capability-profile':profile});
const detail=compile('capability-evidence-detail',{'capability-assessment':assessment});
const landscapeModule=compile('technology-landscape',{'capability-assessment':assessment,'capability-evidence-detail':detail});
const competitiveModule=compile('competitive-intelligence',{'technology-landscape':landscapeModule});
const view=compile('capability-atlas-view',{'capability-assessment-contract':contract,'capability-assessment':assessment,'capability-evidence-detail':detail});
const routing=compile('atlas-routing',{'capability-assessment-contract':contract,'capability-assessment':assessment,'capability-evidence-detail':detail});
export const competitive=await import(competitiveModule);
export const ui=await import(compile('CompetitiveIntelligence',{'atlas-routing':routing,'capability-atlas-view':view,'technology-landscape':landscapeModule,'competitive-intelligence':competitiveModule},'tsx'));
export const routeTools=await import(routing);
export const assessmentTools=await import(assessment);
export const readCompetitiveLandscape=()=>JSON.parse(read('data/technology-landscape.json'));

export function validateCompetitiveIntelligence(dataset,inputs){
 const reviewed=validateTechnologyLandscape(dataset,inputs);
 if(reviewed.findings!==24||reviewed.domainsRepresented.length!==12||reviewed.categoriesRepresented.length!==3)throw Error('Competitive comparison needs all 24 accepted findings across 12 domains');
 const all=competitive.selectCompetitiveAgents(inputs.context.catalog,{categoryId:'all',agentIds:null});
 const leaves=competitive.buildCompetitivePrevalence(inputs.projection,inputs.context,all);
 if(all.length!==21||leaves.length!==56||new Set(leaves.map(r=>r.targetId)).size!==56)throw Error('Invalid competitive census roster/taxonomy');
 for(const l of leaves){
  if(l.products.length!==21||new Set(l.products.map(p=>p.agent.id)).size!==21||l.population!==21||l.released+l.previewOnly+l.notEstablished!==21)throw Error('Leaf count or product partition mismatch: '+l.targetId);
  for(const p of l.products){
   if(p.paths.some(r=>r.record.agentId!==p.agent.id||r.record.targetId!==l.targetId||!r.sourceLinks.length||!['released','beta-preview'].includes(r.record.lifecycle)))throw Error('Invalid scoped evidence: '+l.targetId);
   const released=p.paths.some(r=>r.record.lifecycle==='released');
   const preview=p.paths.some(r=>r.record.lifecycle==='beta-preview');
   if(p.state!==(released?'released':preview?'preview-only':'not-established'))throw Error('Availability bucket mismatch: '+l.targetId);
  }
 }
 const totals={released:leaves.reduce((s,l)=>s+l.released,0),previewOnly:leaves.reduce((s,l)=>s+l.previewOnly,0),notEstablished:leaves.reduce((s,l)=>s+l.notEstablished,0)};
 if(totals.released+totals.previewOnly!==inputs.projection.summary.currentOrPreview||Object.values(totals).reduce((a,b)=>a+b,0)!==1176)throw Error('Competitive current census differs from accepted projection');
 const findings=landscape.projectLandscapeFindings(dataset,inputs.projection,inputs.context).findings;
 for(const f of findings){
  const compared=competitive.compareCompetitiveOutcome(f,all,leaves);
  if(compared.examples.length!==f.examples.length||new Set([...compared.examples.map(e=>e.agentId),...compared.withoutNamedExample.map(a=>a.id)]).size!==21||!compared.leafPrevalence.length)throw Error('Outcome selection/reconciliation mismatch: '+f.id);
 }
 return {feature:'competitive-intelligence',agents:all.length,leaves:leaves.length,agentLeafCells:1176,findings:findings.length,domains:reviewed.domainsRepresented.length,totals,trend:'not-established-from-current-granular-snapshot',scope:'Documentary prevalence and existing independently reviewed named examples; not market share, adoption, or temporal trend.'};
}

export function competitiveAppCheck(dataset,load=loadLandscapeContext){
 try{return {stale:false,...validateCompetitiveIntelligence(dataset,load())};}catch(e){if(e instanceof LandscapeSnapshotStale)return {stale:true,warning:e.message};throw e;}
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 try{
  const args=process.argv.slice(2);
  if(args.length&&!(args.length===1&&args[0]==='--app-check'))throw Error('Usage: node scripts/validate-competitive-intelligence.mjs [--app-check]');
  const dataset=readCompetitiveLandscape();
  const result=args.length?competitiveAppCheck(dataset):validateCompetitiveIntelligence(dataset,loadLandscapeContext());
  if(result.stale)console.warn(result.warning+'; optional competitive narrative withheld; app remains available.');
  console.log(JSON.stringify(result,null,2));
 }catch(error){console.error(error.message);process.exitCode=1}
}
