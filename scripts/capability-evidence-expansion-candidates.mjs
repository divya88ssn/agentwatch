// Read-only candidate validation. Does not write accepted overlay or receipts.
import {readFileSync} from 'node:fs';
import {validateExpansionCandidate} from './validate-capability-evidence-expansion.mjs';
try {if(process.argv.length!==3)throw Error('usage: node scripts/capability-evidence-expansion-candidates.mjs candidate.json');console.log(JSON.stringify(validateExpansionCandidate(JSON.parse(readFileSync(process.argv[2],'utf8'))),null,2));}
catch(e){console.error(e.message);process.exitCode=1}
