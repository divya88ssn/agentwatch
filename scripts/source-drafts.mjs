import {createHash} from 'node:crypto';
const digest=s=>createHash('sha256').update(s).digest('hex');
const kinds=new Set(['release-fact','documentation','correction','removal','ordinary-fix','abstain']);
const statuses=new Set(['released','prerelease','beta','preview','announced','unknown']);
const exactDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(new Date(s))&&new Date(s).toISOString().startsWith(s);
// A deliberately abstaining draft, not an automatic semantic extraction model.
export function draftFromEvidence(record){
 return {schemaVersion:1,sourceId:record.sourceId,evidenceUrl:record.url,evidenceFingerprint:digest(record.body??''),date:record.date??null,status:record.status??'unknown',kind:'abstain',claims:[],review:'pending'};
}
export function validateDraft(draft,record,catalog,taxonomy){
 const source=catalog.agents.flatMap(a=>a.sources).find(s=>s.id===record.sourceId);
 if(!source||draft.sourceId!==record.sourceId||draft.evidenceUrl!==record.url)throw Error('Unknown or mismatched source');
 const sourceUrl=new URL(source.url),evidenceUrl=new URL(record.url);
 if(evidenceUrl.origin!==sourceUrl.origin||evidenceUrl.protocol!=='https:'||evidenceUrl.username||evidenceUrl.password)throw Error('Unregistered evidence origin');
 const exactPage=evidenceUrl.pathname===sourceUrl.pathname&&evidenceUrl.search===sourceUrl.search;
 const releaseChild=source.method==='github'&&evidenceUrl.pathname.startsWith(sourceUrl.pathname+'/tag/')&&!evidenceUrl.search;
 const duetChild=source.id==='duet-changelog'&&/^\/changelog\/[a-z0-9-]+$/.test(evidenceUrl.pathname)&&!evidenceUrl.search;
 if(!exactPage&&!releaseChild&&!duetChild)throw Error('Evidence not within registered source scope');
 if(draft.schemaVersion!==1||draft.review!=='pending'||!kinds.has(draft.kind)||!statuses.has(draft.status))throw Error('Invalid pending draft');
 if(draft.status!==(record.status??'unknown')||draft.date!==(record.date??null)||(draft.date!==null&&!exactDate(draft.date)))throw Error('Unsupported date/status');
 if(draft.evidenceFingerprint!==digest(record.body??''))throw Error('Unmatched evidence fingerprint');
 if(!Array.isArray(draft.claims))throw Error('Claims array required');
 const capabilities=new Set(taxonomy.capabilities.map(x=>x.id));
 for(const c of draft.claims){
  // Text containment is a provenance guard, not a proof of semantic entailment.
  if(!record.body||typeof c.quote!=='string'||c.quote.trim().length<16||!record.body.includes(c.quote)||typeof c.rationale!=='string'||!c.rationale.trim())throw Error('Missing source body support');
  if(c.capabilityId!==null&&!capabilities.has(c.capabilityId))throw Error('Unknown capability ID');
  if(!['direct','inferred'].includes(c.evidence)||!['fact','hypothesis','correction','removal'].includes(c.disposition))throw Error('Invalid claim disposition');
  if(c.workflowExecution!==undefined)throw Error('No workflow execution assertion in drafts');
  if(c.capabilityId!==null&&c.disposition==='fact')throw Error('Capability classifications remain hypotheses until independent review');
  if(c.capabilityId!==null&&(['ordinary-fix','removal','correction','abstain'].includes(draft.kind)||draft.status!=='released')&&c.disposition==='hypothesis')throw Error('Do not propose gain from fixes, removals, corrections or unconfirmed status');
 }
 if(draft.kind==='abstain'&&draft.claims.length)throw Error('Abstention has no claims');
 return draft;
}
