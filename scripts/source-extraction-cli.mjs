import {readFile,writeFile} from 'node:fs/promises';
import {extractDraft,compactCandidate,evaluateGold} from './source-extraction.mjs';
const json=async p=>JSON.parse(await readFile(p,'utf8'));
const [catalog,taxonomy,releases,gold]=await Promise.all([json('data/catalog.json'),json('data/capabilities.json'),json('data/releases.json'),json('docs/engineering/source-refresh/gold-sample.json')]);
const ids=[...new Set(gold.samples.map(s=>s.sourceId))],records=[];
for(const id of ids.filter(id=>!id.endsWith('-github'))){
 const d=await json('.evidence/source-body-'+id+'.json');if(d.current.status!=='failed')records.push(...d.current.items)
}
if(ids.some(id=>id.endsWith('-github'))){
 const e=await json('.evidence/release-evidence.json');
 for(const r of e.records.filter(r=>r.status==='retrieved')){
  const entry=releases.entries.find(x=>x.id===r.releaseId);
  if(!entry||entry.sourceId===undefined)continue;
  records.push({sourceId:entry.sourceId,identity:r.releaseId,url:r.sourceUrl,date:r.date,status:r.releaseStatus,body:r.body});
 }
}
const compact=[],drafts=[];
for(const item of gold.samples){
 const r=records.find(x=>x.sourceId===item.sourceId&&x.identity===item.identity);if(!r)continue;
 const d=extractDraft(r,catalog,taxonomy);drafts.push(d.draft);compact.push(compactCandidate(r,d))
}
const report=evaluateGold(gold.samples,compact);
await writeFile('.evidence/source-extraction-drafts.json',JSON.stringify({drafts,compact,report},null,2)+'\n',{mode:0o600});
console.log(JSON.stringify(report,null,2));
if(report.discrepancies.length||report.unsupported||report.missing)process.exitCode=1;
