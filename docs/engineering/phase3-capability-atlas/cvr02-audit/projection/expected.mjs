import fs from 'node:fs';
import ts from './repo/node_modules/typescript/lib/typescript.js';
const json=n=>JSON.parse(fs.readFileSync('repo/data/'+n+'.json','utf8'));
const compile=(m,imports={})=>{let s=ts.transpileModule(fs.readFileSync('repo/src/'+m+'.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;for(const [k,v] of Object.entries(imports))s=s.replaceAll("'./"+k+"'",JSON.stringify(v)).replaceAll('"./'+k+'"',JSON.stringify(v));return 'data:text/javascript;base64,'+Buffer.from(s).toString('base64')};
const contract=compile('capability-assessment-contract'),profile=compile('capability-profile'),assessment=compile('capability-assessment',{'capability-assessment-contract':contract,'capability-profile':profile}),detail=compile('capability-evidence-detail',{'capability-assessment':assessment});
const {defaultAtlasFilters:f,domainTargets,summarizeDomainCell,evaluateAtlasCell}=await import(compile('capability-atlas-view',{'capability-assessment-contract':contract,'capability-assessment':assessment,'capability-evidence-detail':detail}));
const catalog=json('catalog'),legacy=json('capabilities'),taxonomy=json('capability-taxonomy-v2'),records=json('capability-assessments').records,coverage=json('capability-assessment-coverage').cells;
const context={catalog,legacy,taxonomy,releases:json('releases'),changes:json('changes'),mappings:json('mappings'),market:json('market-coverage')};
const modes={native:'Native',configurable:'Configurable','integration-dependent':'Integration-dependent','custom-build-required':'Custom-build required',unsupported:'Explicitly unsupported',unverified:'Unverified'};
const groups=domainTargets(taxonomy),cells=[],diff=[];
for(const a of catalog.agents)for(const g of groups)for(const t of g.targets){
 const rr=records.filter(r=>r.agentId===a.id&&r.targetKind===t.targetKind&&r.targetId===t.targetId&&!r.controlProbeId), cc=coverage.filter(c=>c.agentId===a.id&&c.targetKind===t.targetKind&&c.targetId===t.targetId&&!c.controlProbeId);
 if(rr.length>1||cc.length>1)throw new Error('unexpected multiplicity');
 const raw=rr.map(r=>({mode:r.mode,label:modes[r.mode]+' · '+(r.lifecycle==='beta-preview'?'Preview':r.lifecycle==='released'&&r.evidenceState==='documented-direct'?'Documented':'Conditional')}));
 if(rr.length===0||cc[0]?.status!=='documented')raw.push({mode:'unverified',label:'Unverified'});
 const marks=summarizeDomainCell(records,coverage,a.id,t,f,context);
 const sorted=x=>x.map(m=>m.mode+':'+m.label).sort();
 const id=[g.id,t.targetId,a.id].join('/');
 if(JSON.stringify(sorted(raw))!==JSON.stringify(sorted(marks)))diff.push({id,raw,marks});
 cells.push({id,domain:g.id,target:t.targetId,agent:a.id,kind:t.targetKind,coverage:cc[0]?.status??'outside',raw,marks,recordIds:rr.map(r=>r.id),coverageLabel:evaluateAtlasCell(records,coverage,a.id,t,f).coverageLabel});
}
fs.writeFileSync('expected.json',JSON.stringify({agents:catalog.agents.map(a=>({id:a.id,name:a.name,category:a.categoryId})),groups:groups.map(g=>({id:g.id,targets:g.targets.map(t=>t.targetId)})),cells,diff},null,1));console.log(cells.length,'raw selector discrepancies',diff.length,JSON.stringify(diff.slice(0,4)));
