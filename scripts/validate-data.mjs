import {readJson,validate,options} from './data.mjs';
try{const argv=options(process.argv.slice(2),['--catalog','--dataset']);const catalog=await readJson(argv['--catalog']??'data/catalog.json'),dataset=await readJson(argv['--dataset']??'data/releases.json');validate(catalog,dataset);console.log('Validated '+catalog.agents.length+' agents and '+dataset.entries.length+' entries')}
catch(e){console.error(e.message);process.exitCode=1}
