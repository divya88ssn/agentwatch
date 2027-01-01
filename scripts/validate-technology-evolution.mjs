// Feature gate: validates accepted data and exact historical join before semantic
// snapshot verification; legitimate future refresh stales optional prose only.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import ts from 'typescript';
import {validateIntelligence} from './intelligence.mjs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url));
const parse=(path,reader=read)=>JSON.parse(reader(path));
const compiled=ts.transpileModule(read('src/technology-evolution.ts').toString('utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
export const evolution=await import('data:text/javascript;base64,'+Buffer.from(compiled).toString('base64'));
export const baseline='15909636d4f954f647f4c9d6f75ed5474c0fdfc7';
export function loadEvolutionContext(reader=read){
 const inputs=Object.fromEntries([['catalog','catalog'],['releases','releases'],['changes','changes'],['mappings','mappings'],['capabilities','capabilities']].map(([k,v])=>[k,parse('data/'+v+'.json',reader)]));
 // Even in app-check mode stale should never mask malformed historical inputs.
 validateIntelligence({...inputs,workflows:parse('data/workflows.json',reader)});
 const projection=evolution.buildEvolutionProjection(inputs),fingerprint=createHash('sha256').update(evolution.evolutionSnapshotText(inputs)).digest('hex');
 return {inputs,projection,fingerprint};
}
export function validateTechnologyEvolution(dataset,ctx,{candidate=false,appCheck=false}={}){
 const {projection,fingerprint}=ctx;
 evolution.assertEvolutionEditorialShape(dataset,candidate);
 if(dataset?.baselineCommit!==baseline)throw new Error('Evolution invalid review baseline');
 if(appCheck&&dataset.authorityFingerprint!==fingerprint){
  // Validate against the frozen snapshot separately in the unit suite; a real
  // legitimate refresh can continue to serve the app without stale prose.
  return {stale:true,warning:'Evolution authority changed; independently reviewed narrative withheld',releases:projection.releases.length,changes:projection.events.length};
 }
 const milestones=evolution.resolveEvolutionMilestones(dataset,projection,fingerprint,candidate);
 const result={stale:false,candidateOnly:candidate,reviewStatus:dataset.reviewStatus,baselineCommit:baseline,authorityFingerprint:fingerprint,
   releases:projection.releases.length,changes:projection.events.length,mappings:projection.events.reduce((n,e)=>n+e.direct.length+e.inferred.length,0),
   agents:projection.agentById.size,canonicalCapabilities:projection.capabilityById.size,milestones:milestones.length,
   milestoneAgents:new Set(milestones.map(m=>m.agentId)).size,milestoneCapabilities:new Set(milestones.map(m=>m.capabilityId)).size,
   directChanges:projection.events.filter(e=>e.direct.length).length,milestonePublished:candidate?0:milestones.length};
 if(result.agents!==21||result.canonicalCapabilities!==18||result.milestoneAgents<3||result.milestones<3)throw new Error('Evolution scope/coverage incomplete');
 return result;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 try{
  const args=process.argv.slice(2);if(args.length>1||args.length===1&&!['--app-check','--candidate'].includes(args[0]))throw new Error('Usage: node scripts/validate-technology-evolution.mjs [--app-check | --candidate]');
  const ctx=loadEvolutionContext(),dataset=parse('data/technology-evolution.json');
  console.log(JSON.stringify(validateTechnologyEvolution(dataset,ctx,{candidate:args[0]==='--candidate',appCheck:args[0]==='--app-check'}),null,2));
 }catch(e){console.error(e.message);process.exitCode=1;}
}
