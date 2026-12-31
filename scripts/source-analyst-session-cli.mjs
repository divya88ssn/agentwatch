import {mkdir,lstat,readFile,writeFile} from 'node:fs/promises';
import {resolve,relative,basename} from 'node:path';
import {makePacket,lockSubmission,freezeGold,evaluateSession,frozenRuleComparison} from './source-analyst-session.mjs';
const json=async p=>JSON.parse(await readFile(p,'utf8'));
const evidence=p=>{
 if(typeof p!=='string')throw Error('Provide an ignored .evidence file path');
 const abs=resolve(p),rel=relative(resolve('.evidence'),abs);
 if(!rel||rel!==basename(rel)||rel.startsWith('..')||!rel.endsWith('.json'))throw Error('Only ignored .evidence JSON paths are allowed');
 return abs;
};
const [command,...rest]=process.argv.slice(2);
const valid={packet:['--records','--session','--baseline','--out'],submit:['--packet','--proposal','--out'],gold:['--packet','--labels','--out'],evaluate:['--packet','--submission','--gold','--review','--out'],baseline:['--packet','--gold','--out']};
if(!valid[command]||rest.length%2||rest.length!==valid[command].length*2)throw Error('Usage: source-analyst-session-cli.mjs packet|submit|gold|evaluate|baseline --key value ...');
const a={};for(let i=0;i<rest.length;i+=2){if(!valid[command].includes(rest[i])||Object.hasOwn(a,rest[i]))throw Error('Unknown/duplicate argument');a[rest[i]]=rest[i+1]}
const [catalog,taxonomy]=await Promise.all([json('data/catalog.json'),json('data/capabilities.json')]);
await mkdir('.evidence',{recursive:true});
if(!(await lstat('.evidence')).isDirectory())throw Error('Evidence directory must be a real local directory');
const input=async k=>{
 const path=evidence(a[k]);if(!(await lstat(path)).isFile())throw Error('Evidence input must be a regular local file');
 return json(path);
};
const output=evidence(a['--out']);
let result;
switch(command){
 case 'packet': {const {records}=await input('--records'); result=makePacket({sessionId:a['--session'],engineeringBaseline:a['--baseline'],records},catalog,taxonomy);break}
 case 'submit':result=lockSubmission(await input('--packet'),await input('--proposal'),catalog,taxonomy);break;
 case 'gold':result=freezeGold(await input('--packet'),await input('--labels'),catalog,taxonomy);break;
 case 'evaluate':result=evaluateSession(await input('--packet'),await input('--submission'),await input('--gold'),await input('--review'),catalog,taxonomy);break;
 case 'baseline':result=frozenRuleComparison(await input('--packet'),await input('--gold'),catalog,taxonomy);break;
}
await writeFile(output,JSON.stringify(result,null,2)+'\n',{mode:0o600,flag:'wx'});
console.log(command+' completed. Ignored evidence output only; no accepted dataset publication.');
if(result.disposition==='review-blocked')process.exitCode=1;
