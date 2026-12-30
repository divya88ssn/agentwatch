import {readFile,writeFile} from 'node:fs/promises';
import {buildAnalystDraft} from './source-analyst-drafts.mjs';
const json=async p=>JSON.parse(await readFile(p,'utf8'));
const [catalog,taxonomy,sample]=await Promise.all([json('data/catalog.json'),json('data/capabilities.json'),json('docs/engineering/source-refresh/analyst-draft-proposals.json')]);
const records=[];
for(const id of new Set(sample.proposals.map(s=>s.sourceId))){const d=await json('.evidence/source-body-'+id+'.json');if(d.current.status!=='failed')records.push(...d.current.items)}
const drafts=sample.proposals.map(p=>{const r=records.find(x=>x.sourceId===p.sourceId&&x.identity===p.identity);if(!r)throw Error('Missing exact local evidence: '+p.identity);return buildAnalystDraft(p,r,catalog,taxonomy)});
await writeFile('.evidence/source-analyst-drafts.json',JSON.stringify({drafts},null,2)+'\n',{mode:0o600});
console.log(drafts.length+' source-grounded analyst drafts structurally validated; all pending independent review and blocked from publication.');
