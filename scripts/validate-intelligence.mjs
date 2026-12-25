import {options} from './data.mjs';
import {loadIntelligence,validateIntelligence} from './intelligence.mjs';
try {
  const args=options(process.argv.slice(2),['--releases','--changes','--mappings']);
  const data=await loadIntelligence({releases:args['--releases'],changes:args['--changes'],mappings:args['--mappings']});
  validateIntelligence(data);
  console.log('Validated intelligence: '+data.changes.releaseAnalyses.length+' release analyses, '+data.changes.changes.length+' feature changes, '+data.mappings.mappings.length+' mappings.');
} catch(error) {console.error(error.message);process.exitCode=1;}
