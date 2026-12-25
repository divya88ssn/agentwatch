import {mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {options,readJson,writeJson} from './data.mjs';
import {loadIntelligence,applyIntelligence} from './intelligence.mjs';

async function main(){
  const args=options(process.argv.slice(2),['--batch','--releases','--changes','--mappings']);
  if(!args['--batch'])throw Error('Supply --batch PATH');
  const previous=await loadIntelligence({releases:args['--releases'],changes:args['--changes'],mappings:args['--mappings']});
  const batch=await readJson(args['--batch']),result=applyIntelligence(previous,batch);
  await mkdir('.evidence',{recursive:true});
  // Write a single candidate artifact atomically, avoiding mismatched paired updates.
  await writeJson('.evidence/intelligence.candidate.json',{schemaVersion:1,changes:result.changes,mappings:result.mappings});
  console.log(result.accepted.length+' release analyses accepted; '+result.preserved.length+' prior analyses preserved. Candidate .evidence/intelligence.candidate.json; no commit or publication made.');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(e=>{console.error(e.message);process.exitCode=1});
