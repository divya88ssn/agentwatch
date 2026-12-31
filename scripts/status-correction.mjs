import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdir,readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve,relative,isAbsolute} from 'node:path';
import {validate,indexCatalog,checkEntry,writeJson} from './data.mjs';
export const entryHash=e=>createHash('sha256').update(JSON.stringify(Object.fromEntries(Object.entries(e).sort(([a],[b])=>a.localeCompare(b))))).digest('hex');
const exactKeys=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>keys.includes(k))&&keys.every(k=>Object.hasOwn(o,k));
const nonempty=s=>typeof s==='string'&&s.trim().length>0;
const sourceUrl=s=>{try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port?u:null}catch{return null}};
/**
 * Explicit candidate correction to an existing event's date/status, not a new
 * release nor an inference from metadata. No identity/origin change. The exact
 * prior record and its fingerprint are retained in the pending audit artifact.
 */
export function applyStatusCorrection(catalog,previous,proposal,baseSha){
 validate(catalog,previous);const {sources}=indexCatalog(catalog);
 if(!/^[0-9a-f]{40}$/.test(baseSha)||!exactKeys(proposal,['schemaVersion','baseSha','entryId','priorFingerprint','before','after','sourceEvidence','rationale','review'])||proposal.schemaVersion!==1||proposal.review!=='pending'||proposal.baseSha!==baseSha||!nonempty(proposal.rationale))throw Error('Invalid explicit pending correction');
 const {before,after}=proposal;checkEntry(before,sources);checkEntry(after,sources);
 if(before.id!==proposal.entryId||after.id!==before.id||entryHash(before)!==proposal.priorFingerprint)throw Error('Invalid prior identity or fingerprint');
 for(const field of ['id','agentId','sourceId','url','version'])if(before[field]!==after[field])throw Error('Separate identity/source correction required: '+field);
 if(before.status===after.status&&before.date===after.date)throw Error('No status/date correction');
 if(after.checkedAt<before.checkedAt)throw Error('Correction check date regresses');
 const origin=sourceUrl(sources.get(before.sourceId).url)?.origin;
 if(!Array.isArray(proposal.sourceEvidence)||!proposal.sourceEvidence.includes(before.url)||proposal.sourceEvidence.some(x=>sourceUrl(x)?.origin!==origin))throw Error('Correction needs exact official event and source-scope evidence');
 const existing=previous.entries.find(e=>e.id===before.id);
 if(!existing)throw Error('Correction target not accepted');
 const current=entryHash(existing),next=entryHash(after);
 if(current!==proposal.priorFingerprint&&current!==next)throw Error('Accepted record changed; re-review against current base');
 const alreadyApplied=current===next;
 const entries=alreadyApplied?previous.entries:previous.entries.map(e=>e.id===before.id?after:e).sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id));
 const candidate=validate(catalog,{...previous,entries});
 return {candidate,history:{schemaVersion:1,baseSha,entryId:before.id,priorFingerprint:proposal.priorFingerprint,afterFingerprint:next,before,after,sourceEvidence:proposal.sourceEvidence,rationale:proposal.rationale,state:alreadyApplied?'already-applied-no-op-unverified-prior':'candidate-pending-review',priorMatchesAcceptedSnapshot:!alreadyApplied,requiresIndependentReview:true,requiresOwnerApproval:!alreadyApplied}};
}
async function main(){
 const args=process.argv.slice(2);
 if(args.length!==1)throw Error('Supply explicit proposal under ignored .evidence/');
 const rel=relative(resolve('.evidence'),resolve(args[0]));
 if(!rel||rel==='..'||rel.startsWith('../')||isAbsolute(rel))throw Error('Supply explicit proposal under ignored .evidence/');
 const baseSha=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
 if(execFileSync('git',['status','--porcelain','--','data/catalog.json','data/releases.json'],{encoding:'utf8'}).trim())throw Error('Accepted input files differ from base');
 const read=async p=>JSON.parse(await readFile(p,'utf8'));
 const [catalog,previous,proposal]=await Promise.all(['data/catalog.json','data/releases.json',args[0]].map(read));
 const out=applyStatusCorrection(catalog,previous,proposal,baseSha);
 await mkdir('.evidence',{recursive:true});
 await writeJson('.evidence/status-correction.candidate.json',out.candidate);
 await writeJson('.evidence/status-correction.history.json',out.history);
 console.log('Candidate only: '+out.history.state+'; review exact official evidence and any dependent capability analysis before separate owner-approved data PR.');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(e=>{console.error(e.message);process.exitCode=1});
