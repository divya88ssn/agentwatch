import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseRss,parsePoke,retrievePilot,compareCandidates,PILOTS} from '../scripts/source-adapters.mjs';
import {draftFromEvidence,validateDraft} from '../scripts/source-drafts.mjs';
const data=async p=>JSON.parse(await readFile(new URL('../'+p,import.meta.url),'utf8'));
const rss=(items)=>'<rss><channel>'+items+'</channel></rss>';
const item=(id,title='Test metadata',date='Mon, 21 Dec 2026 21:46:37 GMT')=>'<item><title>'+title+'</title><link>https://claude.com/changelog/'+id+'</link><guid>https://claude.com/changelog/'+id+'</guid><pubDate>'+date+'</pubDate></item>';
const html='<h2 id="december-21-2026">December 21, 2026</h2><h3 id="one">Same title</h3><h3 id="two">Same title</h3>';
const response=(body,mime='application/rss+xml')=>new Response(body,{headers:{'content-type':mime}});
test('inventory enumerates current catalog exactly, preserving method and URLs',async()=>{
 const catalog=await data('data/catalog.json'),audit=await data('docs/engineering/source-refresh/feasibility.json');
 assert.equal(audit.rows.length,51);assert.equal(new Set(audit.rows.map(x=>x.sourceId)).size,51);
 for(const agent of catalog.agents)for(const source of agent.sources){const row=audit.rows.find(x=>x.sourceId===source.id);assert.deepEqual([row.agentId,row.url,row.registeredMethod],[agent.id,source.url,source.method]);assert.ok(row.evidence.title)}
});
test('RSS: metadata only, no product attribution/status and rejects invalid date / foreign URL / DTD',()=>{
 const result=parseRss(rss(item('a')+item('b','Missing','')+item('c').replaceAll('claude.com','evil.example')));
 assert.equal(result.items.length,1);assert.equal(result.invalid,2);assert.equal(result.items[0].status,'unknown');assert.equal(result.items[0].bodyEvidence,null);
 assert.throws(()=>parseRss('<!DOCTYPE rss>'+rss(item('a'))));
 const badDates=['Mon, 30 Feb 2026 12:00:00 GMT','Tue, 21 Dec 2026 21:46:37 GMT','Mon, 21 Dec 2026 24:00:00 GMT','Mon, 21 Dec 2026 21:60:00 GMT','2026-12-21'];
 for(const [i,date] of badDates.entries()){const bad=parseRss(rss(item('bad-'+i,'Invalid',date)));assert.equal(bad.items.length,0);assert.equal(bad.invalid,1)}
 assert.equal(parseRss(rss(item('valid','Valid','Tue, 1 Dec 2026 12:00:00 GMT'))).items[0].date,'2026-12-01');
});
test('Poke: dated anchored sections, unique identities for repeated title, rejects bad date/layout',()=>{
 const p=parsePoke(html);assert.equal(p.items.length,2);assert.notEqual(p.items[0].identity,p.items[1].identity);
 assert.throws(()=>parsePoke('<p>client-only</p>'));
 assert.throws(()=>parsePoke(html.replace('December 21','February 31')));
});
test('retrieval scope, dedup, transient retries, rate limits and prior success retention',async()=>{
 let calls=0;const prior=await retrievePilot('duet-changelog',{fetcher:async(url,opts)=>{assert.equal(url,PILOTS['duet-changelog'].url);assert.equal(opts.redirect,'error');calls++;return calls===1?new Response('',{status:503}):response(rss(item('a')+item('a')))},wait:async()=>{}});
 assert.equal(calls,2);assert.equal(prior.status,'partial');assert.equal(prior.items.length,1);
 const failed=await retrievePilot('duet-changelog',{previous:prior,fetcher:async()=>new Response('',{status:429})});
 assert.equal(failed.status,'failed');assert.equal(failed.lastSuccessAt,prior.lastSuccessAt);assert.deepEqual(compareCandidates(prior,failed).retained,prior.items);
 const same=await retrievePilot('duet-changelog',{fetcher:async()=>response(rss(item('a')))});
 assert.equal(compareCandidates(prior,same).changes.length,0);
 const changed=await retrievePilot('duet-changelog',{fetcher:async()=>response(rss(item('a','Updated')+item('b')))});
 const delta=compareCandidates(prior,changed);assert.equal(delta.changes.length,2);assert.equal(delta.changes[0].before.title,'Test metadata');assert.equal(delta.outcome,'undetermined');
});
test('redirect, dynamic page and conflicting duplicates fail safely',async()=>{
 const conflict=await retrievePilot('duet-changelog',{fetcher:async()=>response(rss(item('a')+item('a','different')))});
 assert.equal(conflict.status,'failed');
 const redirect=await retrievePilot('duet-changelog',{fetcher:async()=>new Response('',{status:302,headers:{location:'https://evil.example/'}})});
 assert.equal(redirect.status,'failed');
 const dynamic=await retrievePilot('poke-notes',{fetcher:async()=>response('<html><script>...</script></html>','text/html')});
 assert.equal(dynamic.status,'failed');
 await assert.rejects(()=>retrievePilot('other'));
});
test('drafts abstain without body and may not assert unsupported capability or workflow proof',async()=>{
 const c=await data('data/catalog.json'),t=await data('data/capabilities.json');
 const record={sourceId:'poke-notes',url:PILOTS['poke-notes'].url+'#one',date:'2026-12-21',status:'unknown',body:''};
 const d=draftFromEvidence(record);assert.deepEqual(validateDraft(d,record,c,t),d);
 assert.throws(()=>validateDraft({...d,date:'2026-12-20'},record,c,t));
 assert.throws(()=>validateDraft({...d,sourceId:'other'},record,c,t));
 const wrong={...record,url:'https://poke.com/unrelated'};assert.throws(()=>validateDraft(draftFromEvidence(wrong),wrong,c,t));
 assert.throws(()=>validateDraft({...d,kind:'release-fact',claims:[{quote:'Some invented title-derived claim',capabilityId:'persistent-memory',rationale:'guess',evidence:'inferred',disposition:'hypothesis'}]},record,c,t));
 const withBody={...record,body:'The service fixes a minor display issue in an existing interface.'};
 const b=draftFromEvidence(withBody);const claim={quote:withBody.body,capabilityId:'persistent-memory',rationale:'guess',evidence:'inferred',disposition:'hypothesis'};
 assert.throws(()=>validateDraft({...b,kind:'ordinary-fix',claims:[claim]},withBody,c,t));
 assert.throws(()=>validateDraft({...b,kind:'documentation',claims:[{...claim,capabilityId:'unknown'}]},withBody,c,t));
 assert.throws(()=>validateDraft({...b,kind:'documentation',claims:[{...claim,capabilityId:null,workflowExecution:true}]},withBody,c,t));
});
