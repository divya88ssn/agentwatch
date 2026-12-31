// Fixed, development-only public auxiliary discovery surfaces. This does not
// enroll a canonical source or establish a product release/rollout.
import {createHash} from 'node:crypto';
import {compareGrokRss} from './source-rss-equivalence.mjs';
import {parseBody} from './source-body-pilots.mjs';

export const AUXILIARIES=Object.freeze({
 grok:{feed:'https://grok.com/product/bot/changelog/rss.xml',kind:'grok',pages:[{sourceId:'grok-bot-changelog',url:'https://grok.com/product/bot/changelog'}]},
 wajo:{feed:'https://wajo.ai/blog/rss.xml',kind:'wajo',pages:[
  {sourceId:'fo-wajo-blog',url:'https://wajo.ai/blog/unveiling-wajo/',canonical:'https://wajo.ai/blog/unveiling-wajo/',bodyKind:'wajo'},
  {sourceId:'fo-wajo-trust',url:'https://wajo.ai/blog/trust-and-task-completion/',canonical:'https://wajo.ai/blog/trust-and-task-completion/',bodyKind:'wajo'}]},
 tomo:{feed:'https://www.tomo.ai/blog/rss.xml',kind:'tomo',pages:[
  {sourceId:'tomo-announce',url:'https://www.tomo.ai/blog/introducing-tomo',canonical:'https://tomo.ai/blog/introducing-tomo',bodyKind:'tomo'},
  {sourceId:'tomo-link',url:'https://www.tomo.ai/blog/tomo-x-link',canonical:'https://tomo.ai/blog/tomo-x-link',bodyKind:'tomo'},
  {sourceId:'tomo-dachi',url:'https://www.tomo.ai/blog/dachi-1-0',canonical:'https://tomo.ai/blog/dachi-1-0',bodyKind:null}]},
 meta:{feed:'https://about.fb.com/feed/',kind:'meta',pages:[
  {sourceId:'muse-network',url:'https://about.fb.com/news/2026/12/muse-network-connect-your-muses-and-get-more-done-together/',canonical:'https://about.fb.com/news/2026/12/muse-network-connect-your-muses-and-get-more-done-together/',bodyKind:'meta'}]}
});
const sha=s=>createHash('sha256').update(s).digest('hex');
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const names={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '};
function decode(s){
 return s.replace(/&(?:#(x[0-9a-f]+|[0-9]+)|([a-z]+));/gi,(m,n,name)=>{
  if(name)return names[name.toLowerCase()]??m;
  const cp=n[0].toLowerCase()==='x'?parseInt(n.slice(1),16):parseInt(n,10);
  return cp>0&&cp<=0x10ffff&&!(cp>=0xd800&&cp<=0xdfff)?String.fromCodePoint(cp):m;
 });
}
const normalize=s=>decode(s).replace(/\s+/g,' ').trim();
const clean=s=>s.replace(/<!--[\s\S]*?-->/g,'').replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,'');
const plain=s=>normalize(clean(s).replace(/<[^>]+>/g,''));
function attrs(tag){
 const result=Object.create(null);
 for(const m of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)){
  const name=m[1].toLowerCase();if(Object.hasOwn(result,name))throw Error('Duplicate source markup attribute');
  result[name]=decode(m[2]??m[3]);
 }
 return result;
}
const attrList=(html,tag)=>[...html.matchAll(new RegExp('<'+tag+'\\b(?:[^"'+"'" +'>]|"[^"]*"|'+ "'[^']*'" +')*>','gi'))].map(m=>attrs(m[0]));
const single=(values,label)=>{const unique=[...new Set(values.filter(Boolean))];if(unique.length!==1)throw Error('Missing or conflicting '+label);return unique[0]};

// Conservative subset of robots exclusion rules for the fixed ASCII paths.
// Treat a selected group's crawl-delay/request-rate/unknown rule as manual-only,
// do not follow robots redirects or assume a missing robots file is authorization.
// Evaluate both our identifiable collector and relevant explicit AI retrieval groups.
export function evaluateRobots(raw,path){
 if(!raw.trim()||/<(?:html|script|!doctype)\b/i.test(raw)||raw.length>128_000||!/^\/[\x21-\x7e]*$/.test(path)||path.includes('%'))return {allowed:false,reason:'robots policy unreadable or unsupported'};
 const groups=[];let group=null,seenRules=false;
 for(let line of raw.split(/\r?\n/)){
  line=line.split('#')[0].trim();if(!line)continue;
  const m=line.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);if(!m)return {allowed:false,reason:'malformed robots directive'};
  const name=m[1].toLowerCase(),value=m[2].trim();
  if(name==='sitemap')continue;
  if(name==='user-agent'){
   if(!/^(?:\*|[A-Za-z0-9_-]+)$/.test(value))return {allowed:false,reason:'malformed robots user-agent'};
   if(!group||seenRules){group={agents:[],rules:[]};groups.push(group);seenRules=false;}
   group.agents.push(value.toLowerCase());
  } else {
   if(!group)return {allowed:false,reason:'robots rule without group'};
   seenRules=true;
   group.rules.push({name,value});
  }
 }
 if(!groups.length)return {allowed:false,reason:'no robots groups'};
 for(const agent of ['agentwatch','chatgpt-user','gptbot']){
  const candidates=groups.flatMap(g=>g.agents.filter(v=>v==='*'||agent.startsWith(v)).map(v=>({group:g,specificity:v==='*'?0:v.length})));
  if(!candidates.length){if(agent==='agentwatch')return {allowed:false,reason:'No applicable collector policy; manual review'};continue;}
  const longest=Math.max(...candidates.map(c=>c.specificity));let best=null;
  for(const {group:g} of candidates.filter(c=>c.specificity===longest)){
   for(const r of g.rules){
    if(!['allow','disallow'].includes(r.name))return {allowed:false,reason:'manual review of robots '+r.name};
    if(!r.value)continue;
    if(!/^\/[\x21-\x7e]*$/.test(r.value)||r.value.includes('%'))return {allowed:false,reason:'unsupported robots path syntax'};
    const anchored=r.value.endsWith('$'),p=anchored?r.value.slice(0,-1):r.value;
    const re=new RegExp('^'+p.split('*').map(esc).join('.*')+(anchored?'$':''));
    if(!re.test(path))continue;
    const specificity=p.replace(/\*/g,'').length;
    if(!best||specificity>best.specificity||(specificity===best.specificity&&r.name==='allow'))best={specificity,name:r.name};
   }
  }
  if(best?.name==='disallow')return {allowed:false,reason:'robots disallow for '+agent};
 }
 return {allowed:true,reason:'No matching disallow in observed applicable group(s); not legal permission'};
}
function strictDate(s){
 if(/^\d{4}-\d{2}-\d{2}$/.test(s)){
  const d=new Date(s);if(!isNaN(d)&&d.toISOString().slice(0,10)===s)return {date:s,publishedAt:null};
 }
 // Exact observed page date timestamp (UTC only). Do not silently normalize.
 const m=s.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}:\d{2})(?:Z|\+00:00)$/);
 if(m){
  const canonical=m[1]+'T'+m[2]+'.000Z',d=new Date(canonical);
  if(!isNaN(d)&&d.toISOString()===canonical)return {date:m[1],publishedAt:canonical};
 }
 throw Error('Unsupported or invalid publication date');
}
function rssDate(s){
 const p=s.replace(/ \+0000$/,' GMT');
 if(!/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4} \d{2}:\d{2}:\d{2} GMT$/.test(p))throw Error('Invalid RSS publication date');
 const d=new Date(p);if(isNaN(d)||d.toUTCString()!==p)throw Error('Invalid RSS date roundtrip');
 return {date:d.toISOString().slice(0,10),publishedAt:d.toISOString()};
}
function field(s,t){
 const matches=[...s.matchAll(new RegExp('<'+t+'(?:\\s[^>]*)?>([\\s\\S]*?)</'+t+'>','g'))];
 if(matches.length>1)throw Error('Ambiguous duplicate required RSS '+t);
 return normalize((matches[0]?.[1]??'').replace(/^<!\[CDATA\[([\s\S]*)\]\]>$/,'$1'));
}
export const auxiliaryMetadataDigest=items=>sha(items.map(x=>x.identity+' '+x.metadataFingerprint).sort().join('\n'));
function validLink(kind,link,guid,date){
 const u=new URL(link);
 if(u.protocol!=='https:'||u.username||u.password||u.port||u.search)return false;
 if(kind==='grok')return link==='https://grok.com/product/bot/changelog#'+date&&guid===link;
 if(u.hash)return false;
 if(kind==='wajo')return u.origin==='https://wajo.ai'&&/^\/blog\/[a-z0-9-]+\/$/.test(u.pathname)&&guid===link;
 if(kind==='tomo')return u.origin==='https://tomo.ai'&&/^\/blog\/[a-z0-9-]+$/.test(u.pathname)&&guid===link;
 return kind==='meta'&&u.origin==='https://about.fb.com'&&/^\/news\/\d{4}\/\d{2}\/[a-z0-9-]+\/$/.test(u.pathname)&&/^https:\/\/about\.fb\.com\/\?p=\d+$/.test(guid);
}
export function parseAuxiliary(kind,raw){
 if(!Object.hasOwn(AUXILIARIES,kind)||/<!DOCTYPE|<!ENTITY/i.test(raw)||!/<rss\b/.test(raw)||!/<\/rss>\s*$/.test(raw))throw Error('Unexpected auxiliary RSS document');
 const records=[...raw.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/g)];
 if(!records.length||records.length>500)throw Error('Invalid or unbounded auxiliary RSS items');
 const items=[],links=new Set(),guids=new Set();let invalid=0;
 for(const m of records){
  try{
   const title=field(m[1],'title'),url=field(m[1],'link'),guid=field(m[1],'guid'),d=rssDate(field(m[1],'pubDate'));
   if(!title||title.length>500||/<[^>]+>/.test(title)||!validLink(kind,url,guid,d.date))throw Error('Invalid identity/date/title');
   if(links.has(url)||guids.has(guid))throw Error('Ambiguous duplicate auxiliary identity');
   links.add(url);guids.add(guid);
   items.push({identity:url,url,guid,title,...d,status:'unknown',itemType:'publisher-discovery',requiresHumanReview:true,
    metadataFingerprint:sha(JSON.stringify([url,guid,title,d.publishedAt]))});
  } catch(e){if(e.message==='Ambiguous duplicate auxiliary identity'||e.message.startsWith('Ambiguous duplicate required RSS'))throw e;invalid++;}
 }
 if(!items.length)throw Error('No valid auxiliary items');
 return {items,invalid,totalItems:records.length,scope:'Bounded publisher discovery only; no inferred product, release, status or supported capability'};
}
// Identify one fixed primary article container; exclude nested article/embedded
// social content rather than accidentally fingerprinting an unrelated tweet.
function articleRegion(kind,raw){
 const tags=[...raw.matchAll(/<\/?article\b[^>]*>/gi)];
 const matches=tags.filter(m=>{
  if(/^<\//.test(m[0]))return false;
  const a=attrs(m[0]);
  return kind==='wajo'?m[0]==='<article>':kind==='tomo'?(a.class??'').split(/\s+/).includes('mkt-story-container'):kind==='meta'&&a.id==='post-51675';
 });
 if(matches.length!==1)return null;
 const start=tags.indexOf(matches[0]);let depth=1,begin=matches[0].index+matches[0][0].length,parts=[];
 for(let i=start+1;i<tags.length;i++){
  const t=tags[i],close=/^<\//.test(t[0]);
  if(!close&&depth===1)parts.push(raw.slice(begin,t.index));
  depth+=close?-1:1;
  if(close&&depth===1)begin=t.index+t[0].length;
  if(close&&depth===0){parts.push(raw.slice(begin,t.index));return parts.join('\n');}
 }
 return null;
}
function articleBody(kind,raw){
 const region=articleRegion(kind,raw);if(!region)return null;
 const paragraphs=[...region.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map(m=>plain(m[1])).filter(Boolean);
 const body=paragraphs.join('\n');
 if(!body||body.length>25_000)return null;
 return {paragraphCount:paragraphs.length,contentFingerprint:sha(body),scope:'Scoped primary article paragraphs excluding nested articles; not complete article/product availability or material-change determination'};
}
export function compareRegisteredArticle(config,page,raw,items){
 const head=clean(raw.split(/<\/head>/i)[0]);
 const canonical=single(attrList(head,'link').filter(a=>a.rel==='canonical').map(a=>a.href),'canonical link');
 if(canonical!==page.canonical)throw Error('Registered article canonical identity mismatch');
 const titleTags=[...head.matchAll(/<title[^>]*>([\s\S]*?)<\/title>/gi)];
 if(titleTags.length!==1)throw Error('Missing or ambiguous page title');
 let title=normalize(titleTags[0][1]);
 if(config.kind==='wajo')title=title.replace(/ – Wajo Fieldnotes$/,'');
 else if(config.kind==='tomo')title=title.replace(/ - Tomo Blog$/,'');
 if(!title)throw Error('Page title absent');
 const date=strictDate(single(attrList(head,'meta').filter(a=>a.property==='article:published_time').map(a=>a.content),'article publication date'));
 const advertised=attrList(head,'link').some(a=>a.rel==='alternate'&&a.type==='application/rss+xml'&&a.href&&new URL(a.href,page.url).href===(config.kind==='tomo'?'https://tomo.ai/blog/rss.xml':config.feed));
 const item=items.find(x=>x.url===canonical);
 const match=!!item&&item.title===title&&item.date===date.date&&(date.publishedAt===null||date.publishedAt===item.publishedAt);
 return {sourceId:page.sourceId,originalUrl:page.url,canonicalUrl:canonical,date:date.date,publishedAt:date.publishedAt,titleFingerprint:sha(title),advertisesFeed:advertised,
  equivalentMetadata:match,body:page.bodyKind?articleBody(page.bodyKind,clean(raw)):null,
  scope:'Specific registered article metadata and scoped paragraph fingerprint only; no release/status or capability claim'};
}

async function bounded(url,fetcher,accept,max){
 const r=await fetcher(url,{redirect:'error',credentials:'omit',signal:AbortSignal.timeout(12000),headers:{Accept:accept,'User-Agent':'AgentWatch/0.1'}});
 if(!r.ok||r.redirected||r.url&&r.url!==url)throw Error('HTTP '+r.status+' or unexpected redirect');
 const mime=r.headers.get('content-type')??'';
 const allowed=accept==='text/plain'?/^text\/plain\b/i:accept==='text/html'?/^text\/html\b/i:/^(?:application\/(?:rss\+xml|xml)|text\/xml)\b/i;
 if(!allowed.test(mime))throw Error('Unexpected response MIME');
 const reader=r.body?.getReader();if(!reader)throw Error('Missing response body');
 const d=new TextDecoder('utf-8',{fatal:true});let out='',bytes=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>max)throw Error('Body limit');out+=d.decode(value,{stream:true})}out+=d.decode()}finally{await reader.cancel().catch(()=>{})}
 return out;
}
export async function retrieveAuxiliary(id,{fetcher=fetch,now=()=>new Date().toISOString(),previous=null}={}){
 if(!Object.hasOwn(AUXILIARIES,id))throw Error('Unapproved auxiliary id');
 const cfg=AUXILIARIES[id],attemptedAt=now(),urls=[cfg.feed,...cfg.pages.map(p=>p.url)],origin=new URL(cfg.feed).origin;
 if(urls.some(u=>new URL(u).origin!==origin))throw Error('Cross-origin retrieval not allowed');
 let policy,feed,pages=[];
 try{
  const robots=await bounded(origin+'/robots.txt',fetcher,'text/plain',128_000);
  policy=urls.map(url=>({url,...evaluateRobots(robots,new URL(url).pathname)}));
  if(policy.some(p=>!p.allowed))throw Error('Robots policy blocks one or more scoped URLs');
  const raw=await bounded(cfg.feed,fetcher,'application/rss+xml,application/xml,text/xml',2_000_000);
  feed=parseAuxiliary(id,raw);const feedRetrievedAt=now();
  for(const page of cfg.pages){
   if(pages.some(p=>p.status==='failed')){pages.push({sourceId:page.sourceId,originalUrl:page.url,checkedAt:null,status:'not-attempted',reason:'Earlier same-host page retrieval failed; avoid further requests'});continue;}
   const checkedAt=now();
   try{
    const html=await bounded(page.url,fetcher,'text/html',2_000_000);
    const evidence=id==='grok'?{sourceId:page.sourceId,originalUrl:page.url,advertisesFeed:attrList(clean(html.split(/<\/head>/i)[0]),'link').some(a=>a.rel==='alternate'&&a.type==='application/rss+xml'&&a.href===cfg.feed),comparison:compareGrokRss(raw,parseBody(page.sourceId,html).items),scope:'Feed/HTML date/anchor/title equivalence; no feed-body equivalence or rollout assertion'}:compareRegisteredArticle(cfg,page,html,feed.items);
    pages.push({...evidence,checkedAt,status:'partial'});
   }catch(e){
    pages.push({sourceId:page.sourceId,originalUrl:page.url,checkedAt,status:'failed',reason:String(e.message).slice(0,180)});
    // Do not continue a host when a page returns access/rate-limit or unknown failure.
   }
  }
  return {id,feedUrl:cfg.feed,attemptedAt,lastSuccessAt:feedRetrievedAt,finishedAt:now(),status:'partial',policy,feed,pages,scope:'One bounded development check; no recurring activation or product status asserted'};
 }catch(e){
  return {id,feedUrl:cfg.feed,attemptedAt,lastSuccessAt:previous?.lastSuccessAt??null,status:'failed',policy:policy??null,reason:String(e.message).slice(0,180),feed:null,pages:[],scope:'Failed; retain previously checked evidence'};
 }
}
function deltaMap(previous,current,key,fingerprint){
 const retained=new Map(previous.map(x=>[key(x),x])),changes=[];
 for(const item of current){
  const old=retained.get(key(item));if(!old||fingerprint(old)!==fingerprint(item))changes.push({kind:old?'changed-review-required':'new-review-required',before:old??null,after:item});
  retained.set(key(item),item);
 }
 return {items:[...retained.values()],changes};
}
export function compareAuxiliary(previous,current){
 if(previous&&previous.id!==current.id)throw Error('Mismatched auxiliary source');
 const oldItems=previous?.retained?.items??[],oldPages=previous?.retained?.pages??[];
 if(current.status==='failed')return {retained:{items:oldItems,pages:oldPages},metadataChanges:[],pageChanges:[],outcome:'undetermined'};
 const metadata=deltaMap(oldItems,current.feed.items,x=>x.identity,x=>x.metadataFingerprint);
 const validPages=current.pages.filter(x=>x.status==='partial').map(x=>{const old=oldPages.find(p=>p.sourceId===x.sourceId);return old?.body&&!x.body?{...x,body:old.body,bodyRetained:true}:x;});
 const pageFp=x=>sha(JSON.stringify([x.canonicalUrl,x.date,x.publishedAt,x.titleFingerprint,x.equivalentMetadata,x.advertisesFeed,x.body,x.bodyRetained??false,x.comparison]));
 const pages=deltaMap(oldPages,validPages,x=>x.sourceId,pageFp);
 return {retained:{items:metadata.items,pages:pages.items},metadataChanges:metadata.changes,pageChanges:pages.changes,outcome:'undetermined'};
}
