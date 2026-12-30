import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {extractDraft,compactCandidate,evaluateGold} from './source-extraction.mjs';
const json=async p=>JSON.parse(await readFile(p,'utf8'));
const [catalog,taxonomy,gold,calibration]=await Promise.all([json('data/catalog.json'),json('data/capabilities.json'),json('docs/engineering/source-refresh/holdout-sample.json'),json('docs/engineering/source-refresh/gold-sample.json')]);
const digest=createHash('sha256').update(await readFile('scripts/source-extraction.mjs')).digest('hex');
if(digest!==gold.extractorSha256)throw Error('Frozen extractor changed; new holdout required');
const prior=new Set(calibration.samples.map(s=>s.sourceId+'|'+s.identity));
const records=[];
for(const id of new Set(gold.samples.map(s=>s.sourceId))){const d=await json('.evidence/source-body-'+id+'.json');if(d.current.status!=='failed')records.push(...d.current.items)}
const compact=[],drafts=[];
for(const s of gold.samples){if(prior.has(s.sourceId+'|'+s.identity))throw Error('Calibration overlap');const r=records.find(x=>x.sourceId===s.sourceId&&x.identity===s.identity);if(!r)continue;const d=extractDraft(r,catalog,taxonomy);drafts.push(d.draft);compact.push(compactCandidate(r,d))}
const report=evaluateGold(gold.samples,compact);
await writeFile('.evidence/source-holdout-drafts.json',JSON.stringify({compact,drafts,report},null,2)+'\n',{mode:0o600});
console.log(JSON.stringify(report,null,2));
if(report.discrepancies.length||report.unsupported||report.missing)process.exitCode=1;
