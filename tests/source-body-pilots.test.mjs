import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseBody,retrieveBodies,compareBodies,BODY_SOURCES} from '../scripts/source-body-pilots.mjs';
import {extractDraft,compactCandidate,evaluateGold} from '../scripts/source-extraction.mjs';
import {compareGrokRss} from '../scripts/source-rss-equivalence.mjs';
const catalog=JSON.parse(readFileSync(new URL('../data/catalog.json',import.meta.url))),taxonomy=JSON.parse(readFileSync(new URL('../data/capabilities.json',import.meta.url)));
const poke='<h2 id="december-21-2026">December 21, 2026</h2><h3 id="first">Title</h3><p>Stable test body.</p><h3 id="second">Other</h3><p>Second body.</p>';
const town='<time dateTime="2026-11-11">Nov 11</time><div class="updates-entry" id="update-2026-11-11-mercury"><h3><span class="updates-entry-title">Example</span><span class="updates-badge-new">New</span></h3><p class="updates-card-description">Mercury is now available to more users beyond the beta rollout.</p></div>';
const lindy='<section class="cl-entry" id="2026-12-22-example" data-release="2026-12-22-example"><time>December 22, 2026</time><h2><a href="#2026-12-22-example">Example</a></h2><p class="cl-tag">Test</p><p>Scoped body.</p></section>';
const grok='<article id="2026-12-20" aria-labelledby="2026-12-20-title"><time dateTime="2026-12-20">Dec 20</time><h3 id="2026-12-20-title">Example</h3><p>New</p><ul><li>Feature.</li></ul></article>';
const duet='<div class="x__postKicker"><span>Dec 21, 2026</span></div><h1 class="x__postTitle">Duet example</h1><p class="x__postLead">Scoped body.</p><dt>Product</dt><dd><a href="/changelog?product=claude-duet">Claude Duet</a></dd>';
test('body adapters extract exact source identity, dates, body and unknown rollout from narrow known layouts',()=>{
 for(const [id,html,n] of [['poke-notes',poke,2],['town-updates',town,1],['lindy-notes',lindy,1],['grok-bot-changelog',grok,1],['duet-changelog',duet,1]]){
  const result=parseBody(id,html);assert.equal(result.items.length,n);assert.equal(result.invalid,0);
  for(const e of result.items){assert.equal(e.sourceId,id);assert.ok(e.body);assert.equal(e.status,'unknown');assert.equal(e.contentFingerprint.length,64)}
 }
});
test('layout drift, impossible date, explicit product mismatch, duplicate identities fail',()=>{
 assert.throws(()=>parseBody('poke-notes','<script>no actual body</script>'));
 assert.throws(()=>parseBody('poke-notes',poke.replace('December 21','February 31')));
 assert.throws(()=>parseBody('duet-changelog',duet.replace('product=claude-duet','product=claude')));
 assert.throws(()=>parseBody('grok-bot-changelog',grok.replace('dateTime="2026-12-20"','dateTime="2026-12-21"')));
 assert.throws(()=>parseBody('lindy-notes',lindy+lindy));
});
test('bounded retrieval and content-only changes preserve previous body and distinguish no-change from material review',async()=>{
 const fetcher=async(url,opts)=>{assert.equal(url,BODY_SOURCES['poke-notes'].url);assert.equal(opts.redirect,'error');return new Response(poke,{headers:{'content-type':'text/html'}})};
 const original=await retrieveBodies('poke-notes',{fetcher});
 assert.equal(original.status,'partial');assert.equal(compareBodies(original,original).changes.length,0);
 const changed=await retrieveBodies('poke-notes',{fetcher:async()=>new Response(poke.replace('Stable test body.','Changed test body.'),{headers:{'content-type':'text/html'}})});
 const d=compareBodies(original,changed);assert.equal(d.changes.length,1);assert.equal(d.changes[0].kind,'body-changed-review-required');assert.equal(d.changes[0].before.body,'Stable test body.');
 const failed=await retrieveBodies('poke-notes',{previous:original,fetcher:async()=>new Response('',{status:403})});
 assert.equal(failed.status,'failed');assert.equal(failed.lastSuccessAt,original.lastSuccessAt);assert.equal(compareBodies(original,failed).retained.length,2);assert.equal(compareBodies(original,failed).outcome,'undetermined');
});
test('scoped draft extraction never certifies unknown or prerelease capability, rejects wrong source by abstention',()=>{
 const record={sourceId:'town-updates',identity:'test',url:BODY_SOURCES['town-updates'].url+'#test',date:'2026-11-11',status:'unknown',body:'Mercury is now available to more users, no longer in a beta rollout.'};
 const out=extractDraft(record,catalog,taxonomy);assert.equal(out.draft.status,'released');assert.equal(out.draft.kind,'correction');assert.equal(out.draft.claims[0].capabilityId,null);
 const wrong={...record,sourceId:'poke-notes',url:BODY_SOURCES['poke-notes'].url+'#test'};assert.equal(extractDraft(wrong,catalog,taxonomy).draft.kind,'abstain');
 const negative={...record,body:'An administrator can remove a routine.'};assert.equal(extractDraft(negative,catalog,taxonomy).draft.kind,'abstain');
 const actual=compactCandidate(record,out);const gold=[{sourceId:record.sourceId,identity:record.identity,bodyFingerprint:actual.bodyFingerprint,expected:{date:actual.date,status:'unknown',kind:actual.kind,claimCount:0}}];
 const evalResult=evaluateGold(gold,[actual]);assert.equal(evalResult.unsupported,1);assert.ok(evalResult.discrepancies.length);assert.equal(evalResult.publication,'blocked');
});
test('Grok RSS strict date/anchor equivalence fixture rejects false publication date',()=>{
 const item=(date,pub)=>'<item><title>Example</title><link>https://grok.com/product/bot/changelog#'+date+'</link><guid>https://grok.com/product/bot/changelog#'+date+'</guid><pubDate>'+pub+'</pubDate></item>';
 const raw='<rss><channel>'+item('2026-12-20','Sun, 20 Dec 2026 00:00:00 GMT')+item('2026-03-02','Mon, 30 Feb 2026 00:00:00 GMT')+'</channel></rss>';
 const out=compareGrokRss(raw,parseBody('grok-bot-changelog',grok).items);assert.deepEqual([out.valid,out.invalid,out.overlapCount,out.titleMatches],[1,1,1,1]);
});

test('source feasibility extension preserves 45 distinct research identities and actual scoped body count',()=>{
 const audit=JSON.parse(readFileSync(new URL('../docs/engineering/source-refresh/direct-access-2026-12-30.json',import.meta.url)));
 const feasibility=JSON.parse(readFileSync(new URL('../docs/engineering/source-refresh/feasibility.json',import.meta.url)));
 assert.equal(audit.length,45);assert.equal(new Set(audit.map(s=>s.sourceId)).size,45);
 for(const a of catalog.agents)for(const s of a.sources.filter(s=>s.method==='research'))assert.equal(audit.find(x=>x.sourceId===s.id)?.url,s.url);
 assert.equal(feasibility.rows.filter(x=>x.cycle2?.coverage==='verified-scoped-body-pilot').length,5);
 assert.deepEqual(feasibility.cycle2.directResearchOutcomes,{http200:audit.filter(x=>x.httpStatus===200).length,http403:audit.filter(x=>x.httpStatus===403).length,connectionOrTimeout:audit.filter(x=>x.httpStatus===0).length,noRequestRobotsUnknown:audit.filter(x=>x.httpStatus===null).length});
});
test('frozen holdout identity and measured failure are explicit; no tuning or calibration overlap',async()=>{
 const {createHash}=await import('node:crypto');const hash=x=>createHash('sha256').update(x).digest('hex');
 const calibration=JSON.parse(readFileSync(new URL('../docs/engineering/source-refresh/gold-sample.json',import.meta.url)));
 const holdout=JSON.parse(readFileSync(new URL('../docs/engineering/source-refresh/holdout-sample.json',import.meta.url)));
 const results=JSON.parse(readFileSync(new URL('../docs/engineering/source-refresh/holdout-results.json',import.meta.url)));
 assert.equal(hash(readFileSync(new URL('../scripts/source-extraction.mjs',import.meta.url))),holdout.extractorSha256);
 assert.equal(results.extractorSha256,holdout.extractorSha256);
 const ids=new Set(calibration.samples.map(x=>x.sourceId+'|'+x.identity));
 assert.ok(holdout.samples.every(x=>!ids.has(x.sourceId+'|'+x.identity)));
 assert.deepEqual(results.evaluation,evaluateGold(holdout.samples,results.records));
 assert.equal(results.evaluation.abstained,7);assert.equal(results.evaluation.discrepancies.length,13);assert.equal(results.evaluation.publication,'blocked');
});
test('analyst proposal ties exact body/span hashes and scoped taxonomy hypothesis, never accepted claims',async()=>{
 const {createHash}=await import('node:crypto');const {buildAnalystDraft}=await import('../scripts/source-analyst-drafts.mjs');const hash=x=>createHash('sha256').update(x).digest('hex');
 const body='A candidate fact about a hypothetical external connection.';
 const record={sourceId:'town-updates',identity:'unit-test',url:BODY_SOURCES['town-updates'].url+'#unit-test',date:'2026-12-21',status:'unknown',body};
 const p={sourceId:record.sourceId,identity:record.identity,url:record.url,date:record.date,bodyFingerprint:hash(body),kind:'release-fact',spans:[{start:0,end:body.length,sha256:hash(body),rationale:'Synthetic test only.'}],taxonomyHypothesis:{capabilityId:'external-connectors',rationale:'Candidate hypothesis, not fact.',review:'pending'},review:'pending'};
 const d=buildAnalystDraft(p,record,catalog,taxonomy);assert.equal(d.draft.claims[0].capabilityId,null);assert.equal(d.taxonomyHypothesis.capabilityId,'external-connectors');assert.equal(d.publication,'blocked');
 assert.throws(()=>buildAnalystDraft({...p,bodyFingerprint:'bad'},record,catalog,taxonomy));
 assert.throws(()=>buildAnalystDraft({...p,spans:[],taxonomyHypothesis:null},record,catalog,taxonomy));
 assert.throws(()=>buildAnalystDraft({...p,spans:null,taxonomyHypothesis:null},record,catalog,taxonomy));
 assert.throws(()=>buildAnalystDraft({...p,spans:[{...p.spans[0],end:body.length+1}]},record,catalog,taxonomy));
 assert.throws(()=>buildAnalystDraft({...p,kind:'ordinary-fix'},record,catalog,taxonomy));
 assert.throws(()=>buildAnalystDraft({...p,taxonomyHypothesis:{...p.taxonomyHypothesis,capabilityId:'invented'}},record,catalog,taxonomy));
});
test('body retrieval never follows pagination or redirect; MIME, size and rate-limit failures retain prior success and no unauthorized data',async()=>{
 let requests=0;
 const initial=await retrieveBodies('poke-notes',{fetcher:async(url,opts)=>{requests++;assert.equal(url,BODY_SOURCES['poke-notes'].url);assert.equal(opts.redirect,'error');return new Response(poke+'<a rel="next" href="https://unapproved.example/next">Next page</a>',{headers:{'content-type':'text/html'}})}});
 assert.equal(requests,1);assert.equal(initial.status,'partial');assert.equal(initial.items.length,2);
 const makeFailure=async response=>{
   let count=0;const failed=await retrieveBodies('poke-notes',{previous:initial,fetcher:async()=>{count++;return response}});
   assert.equal(count,1);assert.equal(failed.status,'failed');assert.equal(failed.lastSuccessAt,initial.lastSuccessAt);
   // Malformed failed result cannot introduce candidate changes.
   const delta=compareBodies(initial,{...failed,items:[{identity:'fake',body:'unapproved'}]});
   assert.deepEqual(delta.retained,initial.items);assert.equal(delta.changes.length,0);
 };
 await makeFailure(new Response('',{status:302,headers:{location:'https://unapproved.example/'}}));
 const unexpected=new Response(poke,{headers:{'content-type':'text/html'}});Object.defineProperty(unexpected,'redirected',{value:true});await makeFailure(unexpected);
 await makeFailure(new Response(poke,{headers:{'content-type':'application/json'}}));
 await makeFailure(new Response('x'.repeat(2_000_001),{headers:{'content-type':'text/html'}}));
 await makeFailure(new Response('',{status:429,headers:{'retry-after':'120'}}));
});
