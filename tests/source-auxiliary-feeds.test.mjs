import {test} from 'node:test';
import assert from 'node:assert/strict';
import {AUXILIARIES,parseAuxiliary,auxiliaryMetadataDigest,evaluateRobots,compareRegisteredArticle,retrieveAuxiliary,compareAuxiliary} from '../scripts/source-auxiliary-feeds.mjs';
const rss=(...items)=>'<rss version="2.0"><channel>'+items.join('')+'</channel></rss>';
const item=(url,title='Fixture title',date='Tue, 25 Aug 2026 00:00:00 GMT',guid=url)=>'<item><title>'+title+'</title><link>'+url+'</link><guid>'+guid+'</guid><pubDate>'+date+'</pubDate></item>';
const robots='User-agent: *\nAllow: /\nDisallow: /api/\n';
const [w1,w2]=AUXILIARIES.wajo.pages;
const wfeed=rss(item(w1.url),item(w2.url,'Fixture title','Sat, 26 Sep 2026 00:00:00 GMT'));
const page=(p,date='2026-08-25',title='Fixture title',paragraph='First fixture paragraph.')=>'<html><head><title>'+title+(p.bodyKind==='wajo'?' – Wajo Fieldnotes':p.bodyKind==='tomo'?' - Tomo Blog':'')+'</title><link rel="canonical" href="'+p.canonical+'"><meta property="article:published_time" content="'+date+'"><link rel="alternate" type="application/rss+xml" href="/blog/rss.xml"></head><main><article'+(p.bodyKind==='tomo'?' class="mkt-story-container extra"':'')+'><p>'+paragraph+'</p><article class="embedded"><p>Ignore this unrelated content.</p></article><p>Second fixture paragraph.</p></article><article class="related"><p>Ignore recommendations.</p></article></main></html>';
const response=(body,mime='text/html',opts={})=>new Response(body,{headers:{'content-type':mime,...opts.headers},status:opts.status??200});
test('robots uses conservative exact applicable groups and longest matching paths',()=>{
 assert.equal(evaluateRobots(robots,'/blog/rss.xml').allowed,true);
 assert.equal(evaluateRobots(robots,'/api/x').allowed,false);
 assert.equal(evaluateRobots('User-agent: *\nDisallow: /\nAllow: /product/\n','/product/bot/changelog').allowed,true);
 assert.equal(evaluateRobots('User-agent: *\nAllow: /\nDisallow: /\n','/').allowed,true);
 assert.equal(evaluateRobots('User-agent: *\nAllow: /\nUser-agent: ChatGPT-User\nDisallow: /\n','/feed/').allowed,false);
 assert.equal(evaluateRobots('User-agent: *\nAllow: /\nUser-agent: GPTBot\nDisallow: /\nAllow: /product/\n','/product/x').allowed,true);
 assert.equal(evaluateRobots('User-agent: *\nDisallow: /*/search/\n','/en/search/x').allowed,false);
 assert.equal(evaluateRobots('User-agent: *\nDisallow: /chat$\n','/chat/x').allowed,true);
 for(const policy of ['','<html>not robots</html>','User-agent:\nAllow: /','User-agent: *\nCrawl-delay: 5','User-agent: *\nDisallow: /%2f','User-agent: Other\nAllow: /']){
  assert.equal(evaluateRobots(policy,'/feed/').allowed,false,policy);
 }
});
test('strict RSS discovery identity, date, duplicate and publisher-scope guards',()=>{
 const valid=parseAuxiliary('wajo',wfeed);
 assert.equal(valid.items.length,2);
 assert.ok(valid.items.every(x=>x.status==='unknown'&&x.requiresHumanReview&&x.itemType==='publisher-discovery'));
 for(const bad of [
  item('https://other.invalid/blog/fixture/'),
  item('https://user@wajo.ai/blog/fixture/'),
  item('https://wajo.ai:444/blog/fixture/'),
  item(w1.url,'Fixture','Mon, 30 Feb 2026 00:00:00 GMT'),
  item(w1.url,'Fixture','Wed, 25 Aug 2026 00:00:00 GMT'),
  item(w1.url,'Fixture','Tue, 25 Aug 2026 00:00:00 GMT','other'),
  item(w1.url+'?x=1'),
 ])assert.throws(()=>parseAuxiliary('wajo',rss(bad)),/No valid/);
 assert.throws(()=>parseAuxiliary('wajo',rss(item(w1.url),item(w1.url))),/duplicate/);
 for(const [tag,value] of [['title','Other fixture title'],['link',w2.url],['guid',w2.url],['pubDate','Sat, 26 Sep 2026 00:00:00 GMT']]){
  const malformed=item(w1.url).replace('</item>','<'+tag+'>'+value+'</'+tag+'></item>');
  assert.throws(()=>parseAuxiliary('wajo',rss(malformed)),/Ambiguous duplicate required RSS/);
 }
 assert.throws(()=>parseAuxiliary('wajo','<!DOCTYPE rss>'+wfeed));
 const meta=AUXILIARIES.meta.pages[0];
 assert.equal(parseAuxiliary('meta',rss(item(meta.url,'Fixture','Mon, 21 Dec 2026 20:20:58 +0000','https://about.fb.com/?p=51675'))).items[0].publishedAt,'2026-12-21T20:20:58.000Z');
});
test('official article metadata and source-scoped paragraph fingerprint keep unknown release status',()=>{
 const cfg=AUXILIARIES.wajo,items=parseAuxiliary('wajo',wfeed).items;
 const a=compareRegisteredArticle(cfg,w1,page(w1),items);
 assert.equal(a.equivalentMetadata,true);assert.equal(a.advertisesFeed,true);assert.equal(a.body.paragraphCount,2);
 assert.equal(a.body.contentFingerprint,compareRegisteredArticle(cfg,w1,page(w1).replace('Ignore this unrelated content.','Different embedded text.'),items).body.contentFingerprint);
 assert.notEqual(a.body.contentFingerprint,compareRegisteredArticle(cfg,w1,page(w1,'2026-08-25','Fixture title','Changed first paragraph.'),items).body.contentFingerprint);
 assert.equal(compareRegisteredArticle(cfg,w1,page(w1,'2026-08-26'),items).equivalentMetadata,false);
 assert.equal(compareRegisteredArticle(cfg,w1,page(w1,'2026-08-25','Changed title'),items).equivalentMetadata,false);
 assert.throws(()=>compareRegisteredArticle(cfg,w1,page(w1,'2026-02-30'),items),/publication date/);
 assert.throws(()=>compareRegisteredArticle(cfg,w1,page(w1).replace(w1.canonical,w2.canonical),items),/identity mismatch/);
 assert.throws(()=>compareRegisteredArticle(cfg,w1,page(w1).replace('</title>','</title><title>Conflicting title</title>'),items),/ambiguous page title/);
 const t=AUXILIARIES.tomo.pages[0],ti=parseAuxiliary('tomo',rss(item(t.canonical))).items;
 const tp=page(t).replace('href="/blog/rss.xml"','href="https://tomo.ai/blog/rss.xml"');
 const tResult=compareRegisteredArticle(AUXILIARIES.tomo,t,tp,ti);
 assert.equal(tResult.equivalentMetadata,true);assert.equal(tResult.originalUrl,t.url);
 assert.notEqual(tResult.originalUrl,tResult.canonicalUrl);assert.equal(tResult.body.paragraphCount,2);
});
function mockWajo(overrides={}){
 const calls=[];const map={'https://wajo.ai/robots.txt':()=>response(robots,'text/plain'),[AUXILIARIES.wajo.feed]:()=>response(wfeed,'text/xml'),[w1.url]:()=>response(page(w1)),[w2.url]:()=>response(page(w2,'2026-09-26')),...overrides};
 return {calls,fetcher:async(url,opts)=>{calls.push(url);assert.equal(opts.redirect,'error');assert.equal(opts.credentials,'omit');assert.equal(opts.headers['User-Agent'],'AgentWatch/0.1');if(!map[url])throw Error('Unexpected traversal');return map[url]()}};
}
test('live-equivalent fixed retrieval contract never follows arbitrary feed links, repeats without duplicates',async()=>{
 const m=mockWajo({[AUXILIARIES.wajo.feed]:()=>response(rss(item(w1.url),item(w2.url,'Fixture title','Sat, 26 Sep 2026 00:00:00 GMT'),item('https://wajo.ai/blog/unregistered/')),'text/xml')});
 const c=await retrieveAuxiliary('wajo',{fetcher:m.fetcher,now:()=> '2026-12-30T23:00:00.000Z'});
 assert.equal(c.status,'partial');assert.equal(c.feed.items.length,3);assert.equal(c.pages.length,2);
 assert.deepEqual(m.calls,['https://wajo.ai/robots.txt',AUXILIARIES.wajo.feed,w1.url,w2.url]);
 const d=compareAuxiliary(null,c);assert.equal(d.metadataChanges.length,3);assert.equal(d.pageChanges.length,2);
 const again=compareAuxiliary({id:'wajo',...d},c);
 assert.equal(again.metadataChanges.length,0);assert.equal(again.pageChanges.length,0);assert.equal(again.retained.items.length,3);
});
test('blocked or malformed retrieval never advances stale evidence or follows additional pages',async()=>{
 const seed=await retrieveAuxiliary('wajo',{fetcher:mockWajo().fetcher,now:()=> '2026-12-30T23:00:00.000Z'}),d=compareAuxiliary(null,seed),previous={id:'wajo',...d};
 for(const [url,override] of [
  ['https://wajo.ai/robots.txt',()=>response('','text/plain',{status:403})],
  ['https://wajo.ai/robots.txt',()=>response('User-agent: *\nDisallow: /','text/plain')],
  [AUXILIARIES.wajo.feed,()=>response('','text/xml',{status:429,headers:{'retry-after':'3600'}})],
  [AUXILIARIES.wajo.feed,()=>response('login','text/html')],
  [AUXILIARIES.wajo.feed,()=>response('x'.repeat(2_000_001),'text/xml')],
  [AUXILIARIES.wajo.feed,()=>({...response(wfeed,'text/xml'),ok:true,redirected:true,url:'https://other.invalid'})],
 ]){
  const m=mockWajo({[url]:override}),failed=await retrieveAuxiliary('wajo',{fetcher:m.fetcher,previous:seed,now:()=> '2026-12-30T23:01:00.000Z'});
  assert.equal(failed.status,'failed');assert.equal(failed.lastSuccessAt,seed.lastSuccessAt);assert.deepEqual(compareAuxiliary(previous,failed).retained,d.retained);
  assert.ok(m.calls.length<=2);
 }
 const m=mockWajo({[w1.url]:()=>response('','text/html',{status:429})});
 const c=await retrieveAuxiliary('wajo',{fetcher:m.fetcher,previous:seed});
 assert.equal(c.status,'partial');assert.equal(c.pages[0].status,'failed');assert.equal(c.pages[1].status,'not-attempted');assert.equal(m.calls.includes(w2.url),false);
 assert.deepEqual(compareAuxiliary(previous,c).retained,d.retained);
});
test('a changed scoped body is review-required; title/date metadata changed and missing body do not erase history',async()=>{
 const initial=await retrieveAuxiliary('wajo',{fetcher:mockWajo().fetcher}),d=compareAuxiliary(null,initial),old={id:'wajo',...d};
 const changed=await retrieveAuxiliary('wajo',{fetcher:mockWajo({[w1.url]:()=>response(page(w1,'2026-08-26','Fixture title','Changed substantive fixture paragraph.'))}).fetcher});
 const cd=compareAuxiliary(old,changed);
 assert.equal(cd.pageChanges.length,1);assert.equal(cd.pageChanges[0].kind,'changed-review-required');assert.equal(cd.pageChanges[0].before.date,'2026-08-25');assert.equal(cd.pageChanges[0].after.date,'2026-08-26');
 assert.equal(cd.pageChanges[0].after.equivalentMetadata,false);assert.equal(cd.outcome,'undetermined');
 const drift=await retrieveAuxiliary('wajo',{fetcher:mockWajo({[w1.url]:()=>response(page(w1).replace('<article>','<article class="new-layout">'))}).fetcher});
 assert.equal(drift.pages[0].body,null);
 const retained=compareAuxiliary(old,drift);assert.equal(retained.retained.pages[0].body.contentFingerprint,d.retained.pages[0].body.contentFingerprint);assert.equal(retained.retained.pages[0].bodyRetained,true);
});
test('committed sanitized live evidence and feasibility counts preserve canonical inventory',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {createHash}=await import('node:crypto');
 const sample=parseAuxiliary('wajo',wfeed).items;
 const canonicalLines=sample.map(x=>x.identity+' '+x.metadataFingerprint).sort().join('\n');
 assert.equal(auxiliaryMetadataDigest(sample),createHash('sha256').update(canonicalLines,'utf8').digest('hex'));
 assert.equal(auxiliaryMetadataDigest([...sample].reverse()),auxiliaryMetadataDigest(sample));
 const load=async path=>JSON.parse(await readFile(new URL(path,import.meta.url),'utf8'));
 const catalog=await load('../data/catalog.json'),feas=await load('../docs/engineering/source-refresh/feasibility.json'),e=await load('../docs/engineering/source-refresh/cycle3-auxiliary-evidence.json');
 const canonical=catalog.agents.flatMap(a=>a.sources.map(s=>s.id)).sort();
 assert.deepEqual(feas.rows.map(s=>s.sourceId).sort(),canonical);
 const prior=feas.rows.filter(r=>r.registeredMethod==='github'||r.cycle2?.coverage==='verified-scoped-body-pilot');
 const expanded=feas.rows.filter(r=>prior.includes(r)||r.cycle3?.coverage?.startsWith('verified-article-'));
 assert.equal(expanded.length,feas.cycle3.candidateCollectorOrScopedPilotSourceCount);
 assert.equal(new Set(expanded.map(r=>r.agentId)).size,feas.cycle3.candidateCollectorOrScopedPilotAgentCount);
 assert.equal(expanded.length,17);
 assert.equal(e.reports.length,4);
 for(const r of e.reports){
  assert.equal(r.first.metadataDigest,r.repeat.metadataDigest);
  assert.equal(r.repeat.status,'partial');assert.equal(r.repeat.metadataChanges,0);assert.equal(r.repeat.pageChanges,0);assert.equal(r.repeat.outcome,'undetermined');
  assert.ok(r.repeat.robotsPolicy.every(p=>p.allowed));
  assert.ok(r.repeat.pages.every(p=>canonical.includes(p.sourceId)&&p.status==='partial'));
  for(const p of r.repeat.pages)if(p.body){assert.match(p.body.contentFingerprint,/^[a-f0-9]{64}$/);assert.equal(typeof p.body.body,'undefined');}
 }
 assert.equal(e.reports[0].repeat.pages[0].comparison.overlapCount,12);
 assert.equal(e.reports[0].repeat.pages[0].comparison.titleMatches,12);
});
