import {createHash} from 'node:crypto';
import {draftFromEvidence,validateDraft} from './source-drafts.mjs';
const hash=s=>createHash('sha256').update(s).digest('hex');
export function buildAnalystDraft(proposal,record,catalog,taxonomy){
 if(proposal.review!=='pending'||
   proposal.sourceId!==record.sourceId||proposal.identity!==record.identity||proposal.url!==record.url||
   proposal.date!==record.date||proposal.bodyFingerprint!==hash(record.body??'')||
   !record.body||record.truncated||record.status==='failed')throw Error('Analyst source identity/body mismatch');
 if(!['release-fact','documentation','correction','ordinary-fix','removal','abstain'].includes(proposal.kind))throw Error('Unknown analyst kind');
 if(!Array.isArray(proposal.spans)||(proposal.kind!=='abstain'&&!proposal.spans.length))throw Error('Factual analyst draft requires at least one evidence span');
 const draft=draftFromEvidence(record),claims=[];
 if(proposal.kind==='abstain'){
  if(proposal.spans.length||proposal.taxonomyHypothesis!==null)throw Error('Abstention cannot propose claim or mapping');
 }else for(const span of proposal.spans){
   if(!Number.isInteger(span.start)||!Number.isInteger(span.end)||span.start<0||span.end>record.body.length||span.end<=span.start)throw Error('Invalid evidence span');
   const quote=record.body.slice(span.start,span.end);
   if(hash(quote)!==span.sha256||typeof span.rationale!=='string'||!span.rationale.trim())throw Error('Analyst quote hash/rationale mismatch');
   const disposition=proposal.kind==='correction'?'correction':proposal.kind==='removal'?'removal':'fact';
   claims.push({quote,capabilityId:null,rationale:span.rationale,evidence:'direct',disposition});
 }
 const hypothesis=proposal.taxonomyHypothesis;
 if(hypothesis){
   if(['ordinary-fix','removal','abstain'].includes(proposal.kind)||!claims.length||!taxonomy.capabilities.some(c=>c.id===hypothesis.capabilityId)||hypothesis.review!=='pending'||typeof hypothesis.rationale!=='string'||!hypothesis.rationale.trim())throw Error('Unsupported analyst taxonomy hypothesis');
   // Hypotheses here are never actual capability mapping or release status claims.
   // Analyst proposal may need independent review and further status confirmation.
 }
 return {draft:validateDraft({...draft,kind:proposal.kind,claims},record,catalog,taxonomy),taxonomyHypothesis:hypothesis??null,publication:'blocked',review:'pending'};
}
