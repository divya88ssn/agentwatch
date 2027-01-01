// Aggregate the isolated, independently verified feature ledgers without
// altering earlier task/phase/CEE denominators.
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
const root=fileURLToPath(new URL('../',import.meta.url));
const run=script=>JSON.parse(execFileSync(process.execPath,[script,'--json'],{cwd:root,encoding:'utf8'}));
const l=run('scripts/landscape-status.mjs'),c=run('scripts/competitive-status.mjs'),e=run('scripts/evolution-status.mjs');
const features=[
 {feature:'Technology Landscape',tasks:l.verifiedComplete,totalTasks:l.totalTasks,criteria:l.passedCriteria,totalCriteria:l.totalCriteria},
 {feature:'Competitive Intelligence',tasks:c.tasksPassed,totalTasks:c.tasksTotal,criteria:c.criteriaPassed,totalCriteria:c.criteriaTotal},
 {feature:'Technology Evolution',tasks:e.verifiedTasks,totalTasks:e.totalTasks,criteria:e.passedCriteria,totalCriteria:e.totalCriteria},
];
const integration=JSON.parse(readFileSync(new URL('../docs/engineering/phase3b-completion/task-status.json',import.meta.url),'utf8'));
if(integration.schemaVersion!==1||integration.tasks.length!==5||integration.tasks.some((t,i)=>t.id!=='B30'+(i+1)||!['pending','in-progress','passed','blocked'].includes(t.status)||!Array.isArray(t.evidence)||t.status==='passed'&&!t.evidence.length))throw Error('Invalid Phase 3B integration status');
const summary={phase:'3B',featuresComplete:features.filter(f=>f.tasks===f.totalTasks&&f.criteria===f.totalCriteria).length,featuresTotal:3,tasks:features.reduce((n,f)=>n+f.tasks,0),totalTasks:features.reduce((n,f)=>n+f.totalTasks,0),criteria:features.reduce((n,f)=>n+f.criteria,0),totalCriteria:features.reduce((n,f)=>n+f.totalCriteria,0),integrationTasks:integration.tasks.filter(t=>t.status==='passed').length,integrationTotal:5,features};
if(process.argv.includes('--json'))console.log(JSON.stringify(summary,null,2));
else console.log('Phase 3B: '+summary.featuresComplete+'/3 features; '+summary.tasks+'/'+summary.totalTasks+' feature tasks; '+summary.criteria+'/'+summary.totalCriteria+' criteria; '+summary.integrationTasks+'/5 cross-feature integration tasks\n'+features.map(f=>f.feature+': '+f.tasks+'/'+f.totalTasks+' tasks, '+f.criteria+'/'+f.totalCriteria+' criteria').join('\n'));
