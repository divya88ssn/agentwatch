// TL04: offline validation of the editorial dataset against the accepted Phase 3A
// evidence snapshot. Author candidate checking is explicitly separate from strict CI.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import ts from 'typescript';
import {validate as validateCatalogAndReleaseData} from './data.mjs';
import {loadExpansionContext,verifyAcceptedExpansion,fingerprint} from './validate-capability-evidence-expansion.mjs';

const root=new URL('../',import.meta.url);
const read=path=>readFileSync(new URL(path,root));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
// Five authoritative source/identity inputs, not the editorial file or contextual
// legacy release history. Keep byte identity independently of composition hash.
const pins=Object.freeze({
  'data/catalog.json':'8b6c779f6a4a0ab38ae149cbf74ab76fe44303b1eb78816eef3c48bc4f79941b',
  'data/capability-taxonomy-v2.json':'e29fa28a60cdc93f45f2dd095f3110e2ee717357556ad0c056e949c25436cd56',
  'data/capability-assessments.json':'98ab174b8508e8e47a3c36e6131d44c897df6f0d71c76dcc25ae76f6e4728f20',
  'data/capability-assessment-coverage.json':'e8de1aed9c57a894e955dcc0abfe85de01012942f73cadfb416dfe63719c708a',
  'data/capability-evidence-expansion.json':'72430030fea1a71cd1fab316cc4369ac1b911e2c0200b7804075d989b5ab6c9a'
});
export class LandscapeSnapshotStale extends Error {}
export function verifyLandscapeInputPins(readInput=read){
  const result={};for(const [path,expected] of Object.entries(pins)){
    const actual=sha(readInput(path));
    if(actual!==expected)throw new LandscapeSnapshotStale('Landscape authoritative input changed: '+path+'; narrative requires scoped review');
    result[path]=actual;
  }return result;
}
// Same isolated TS ESM compile strategy as capability assessment/atlas tests;
// no temporary generated runtime files, no imports from untrusted vendor text.
const compile=(module,imports={})=>{
  let source=ts.transpileModule(read('src/'+module+'.ts').toString('utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
  for(const [key,value] of Object.entries(imports))source=source.replaceAll("'./"+key+"'",JSON.stringify(value)).replaceAll('"./'+key+'"',JSON.stringify(value));
  return 'data:text/javascript;base64,'+Buffer.from(source).toString('base64');
};
const contract=compile('capability-assessment-contract'),profile=compile('capability-profile');
const selector=compile('capability-assessment',{'capability-assessment-contract':contract,'capability-profile':profile});
const detail=compile('capability-evidence-detail',{'capability-assessment':selector});
export const landscape=await import(compile('technology-landscape',{'capability-assessment':selector,'capability-evidence-detail':detail}));

export function verifyLandscapeAuthorities(inputs){
  validateCatalogAndReleaseData(inputs.context.catalog,inputs.context.releases);
  return verifyAcceptedExpansion(inputs);
}
export function loadLandscapeContext(){
  // A byte difference is not itself a legitimate refresh. Run the ordinary
  // authoritative data and accepted evidence gates first, even for standalone
  // --app-check, so malformed/unaccepted inputs are never swallowed as staleness.
  const inputs=loadExpansionContext();
  const {assessments,coverage}=verifyLandscapeAuthorities(inputs);
  const inputHashes=verifyLandscapeInputPins();
  const composedFingerprint=fingerprint({assessments,coverage});
  if(composedFingerprint!==landscape.LANDSCAPE_COMPOSED_FINGERPRINT)throw new LandscapeSnapshotStale('Landscape composed snapshot changed; narrative requires scoped review');
  const context=inputs.context;
  const runtimeFingerprint=fingerprint({catalog:context.catalog,taxonomy:context.taxonomy,records:assessments.records,coverage:coverage.cells});
  if(runtimeFingerprint!==landscape.LANDSCAPE_RUNTIME_FINGERPRINT)throw new Error('Landscape pinned runtime fingerprint does not match accepted authoritative inputs');
  const projection=landscape.buildLandscapeProjection(context.catalog,context.taxonomy,assessments.records,coverage.cells,context);
  const summary=projection.summary;
  // Match the real prior accepted audit's denominators; never silently substitute
  // a pilot/partial roster, historical axes, or multiple paths for leaf counts.
  const audit=JSON.parse(read('docs/engineering/phase3-capability-atlas/evidence-expansion/final-acceptance/qa/actual-cumulative.json'));
  if(audit.composedFingerprint!==composedFingerprint||summary.total!==1176||summary.reviewed!==1176||summary.agentDomainRows!==252||
    summary.material!==audit.all.material||summary.noMaterial!==summary.total-summary.material||
    summary.currentOrPreview!==audit.all.documentaryReleasedOrPreview||summary.canonicalCoverage!==audit.canonical||
    summary.controlCoverage!==audit.controls||summary.facetOutsideScope!==audit.genericFacetsOutsideScope)throw new Error('Landscape coverage/inventory differs from accepted documentary audit');
  return {inputHashes,composedFingerprint,runtimeFingerprint,projection,context,assessments,coverage};
}
export function validateTechnologyLandscape(dataset,inputs,{candidate=false}={}){
  const result=landscape.projectLandscapeFindings(dataset,inputs.projection,inputs.context,{allowPending:candidate,composedFingerprint:inputs.composedFingerprint});
  if(result.error)throw new Error(result.error);
  if(result.rejected.length)throw new Error('Landscape finding rejected: '+result.rejected.map(v=>v.id+': '+v.reason).join('; '));
  // Categories/domains with evidence gaps are accounted for in the projection
  // and UI; zero findings cannot be silently validated as a complete view.
  const findings=result.findings;
  const refs=findings.flatMap(f=>f.examples.flatMap(e=>e.resolvedRefs));
  return {candidateOnly:candidate,publishedFindingCount:candidate?0:findings.length,findings:findings.length,examples:findings.reduce((n,f)=>n+f.examples.length,0),
    referencedRecords:new Set(refs.map(r=>r.record.id)).size,domainsRepresented:[...new Set(findings.flatMap(f=>[f.domainId,...f.relatedDomainIds]))].sort(),
    categoriesRepresented:[...new Set(findings.flatMap(f=>f.examples.map(e=>e.categoryId)))].sort(),
    composedFingerprint:inputs.composedFingerprint,runtimeFingerprint:inputs.runtimeFingerprint,coverage:inputs.projection.summary,
    staleOrInvalidFindings:0,scope:'Documentary evidence and editorial structural checks only; independent semantic review remains required.'};
}

// The ordinary dev/build path does not block unrelated source refreshes when
// this frozen editorial snapshot becomes stale. Strict feature validation is
// still mandatory before accepting new Landscape findings.
export function checkLandscapeForApp(dataset,load=loadLandscapeContext){
  let ctx;
  try{ctx=load();}catch(error){
    if(error instanceof LandscapeSnapshotStale)return {stale:true,runtimeVerificationRequired:true,warning:error.message};
    throw error;
  }
  return {stale:false,...validateTechnologyLandscape(dataset,ctx)};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  try{
    const args=process.argv.slice(2);
    const appCheck=args.length===1&&args[0]==='--app-check';
    if(args.length!==0&&!appCheck&&!(args.length===2&&args[0]==='--candidate'))throw new Error('Usage: node scripts/validate-technology-landscape.mjs [--app-check | --candidate path]');
    const candidate=args.length===2;
    const dataset=JSON.parse(candidate?readFileSync(resolve(args[1]),'utf8'):read('data/technology-landscape.json'));
    const result=appCheck?checkLandscapeForApp(dataset):validateTechnologyLandscape(dataset,loadLandscapeContext(),{candidate});
    if(result.stale)console.warn(result.warning+'; ordinary app remains available; runtime guard verifies parsed inputs and withholds a changed narrative snapshot.');
    console.log(JSON.stringify(result,null,2));
  }catch(error){console.error(error.message);process.exitCode=1;}
}
