import {createHash} from 'node:crypto';
import {draftFromEvidence,validateDraft} from './source-drafts.mjs';
const hash=s=>createHash('sha256').update(s).digest('hex');
// Conservative rule-based baseline: exact evidence sentences, not invented summaries.
// Source product tags and body scope are prerequisites; no positive gains for unknown
// rollout, mixed release bodies, prerelease, ordinary fixes, or vendor claims alone.
const rules=[
 {id:'rollout-transition',sourceId:'town-updates',kind:'correction',disposition:'correction',status:'released',match:/Mercury is now available[^.\n]*beta rollout\./i},
 {id:'ordinary-reconnect-fix',sourceId:'town-updates',kind:'ordinary-fix',disposition:'fact',match:/Assistant streams[^.\n]*freeze on reconnect[^.\n]*\./i},
 {id:'patch-fix',sourceId:'hermes-github',kind:'ordinary-fix',disposition:'fact',match:/It fixes sign-in[^,\n]*gateway/i},
 {id:'duet-model-scope',sourceId:'duet-changelog',kind:'release-fact',disposition:'fact',match:/Pick a model[^.\n]*organization allows[^.\n]*Team plans\./i},
 {id:'town-connectors',sourceId:'town-updates',kind:'release-fact',disposition:'fact',match:/your Townie can now[^.\n]*SharePoint[^.\n]*\.[\s\S]{0,450}?IT team[^.\n]*approve Town[^.\n]*\./i},
 {id:'town-sso',sourceId:'town-updates',kind:'release-fact',disposition:'fact',match:/Your team can now sign in[^.\n]*identity provider[^.\n]*\.[\s\S]{0,450}?SSO is available on paid team plans[^.\n]*\./i},
 {id:'lindy-teams',sourceId:'lindy-notes',kind:'release-fact',disposition:'fact',match:/@mention Lindy in a Teams[^.\n]*\.[\s\S]{0,500}?An admin of both Microsoft 365[^.\n]*\./i},
 {id:'poke-human',sourceId:'poke-notes',kind:'release-fact',disposition:'fact',match:/Poke can now bring in real people[^.\n]*\.[\s\S]{0,400}?Poke Human is included with Poke Ultra[^.\n]*\./i},
 {id:'grok-slack',sourceId:'grok-bot-changelog',kind:'release-fact',disposition:'fact',match:/Tag @Bot in any Slack thread[^.\n]*\. Desktop 1\.14\.0\+/i},
 {id:'beta-approval',sourceId:'openclaw-github',kind:'release-fact',disposition:'fact',match:/Shell approvals stay tied[^.\n]*arithmetic loops\./i},
];
export function extractDraft(record,catalog,taxonomy){
 let evidence={...record,status:record.status??'unknown'};
 let draft=draftFromEvidence(evidence),ruleId=null;
 // Reject unsafe truncation and nonbody sources; no claims on empty or unknown scope.
 if(record.body&&record.status!=='failed'&&!record.truncated){
  const r=rules.find(rule=>rule.sourceId===record.sourceId&&rule.match.test(record.body));
  if(r){
   const quote=record.body.match(r.match)[0].trim();
   // Explicit rollout statement supports candidate status only when it came from the exact body.
   if(r.status&&evidence.status==='unknown')evidence={...evidence,status:r.status};
   draft={...draftFromEvidence(evidence),kind:r.kind,claims:[{quote,rationale:'Exact scoped vendor statement; independent semantic review required. No capability gain inferred.',capabilityId:null,evidence:'direct',disposition:r.disposition}]};
   ruleId=r.id;
  }
 }
 validateDraft(draft,evidence,catalog,taxonomy);
 return {ruleId,draft,evidence};
}
export function compactCandidate(record,output){
 return {sourceId:record.sourceId,identity:record.identity,url:record.url,date:output.draft.date,status:output.draft.status,kind:output.draft.kind,bodyFingerprint:hash(record.body??''),ruleId:output.ruleId,claimCount:output.draft.claims.length,claimFingerprints:output.draft.claims.map(c=>hash(c.quote)),capabilityIds:output.draft.claims.map(c=>c.capabilityId).filter(Boolean),review:'pending'};
}
export function evaluateGold(gold,actual){
 const fields=['date','status','kind','claimCount'];const metrics=Object.fromEntries(fields.map(f=>[f,{correct:0,total:gold.length}]));
 const discrepancies=[];let missing=0,unsupported=0,abstained=0;
 for(const g of gold){
  const a=actual.find(x=>x.sourceId===g.sourceId&&x.identity===g.identity);
  if(!a){missing++;discrepancies.push({sourceId:g.sourceId,identity:g.identity,field:'record',actual:null});continue}
  for(const field of fields){if(g.expected[field]===a[field])metrics[field].correct++;else discrepancies.push({sourceId:g.sourceId,identity:g.identity,field,expected:g.expected[field],actual:a[field]})}
  if(a.claimCount===0)abstained++;
  if(a.claimCount>g.expected.claimCount||a.capabilityIds.length)unsupported++;
  if(g.bodyFingerprint!==a.bodyFingerprint)discrepancies.push({identity:g.identity,field:'bodyFingerprint',expected:g.bodyFingerprint,actual:a.bodyFingerprint});
 }
 return {count:gold.length,metrics,missing,unsupported,abstained,discrepancies,review:'pending-independent-review', publication:'blocked'};
}
