import {createHash} from 'node:crypto';
const MAX_BYTES=2_000_000;
export const PILOTS=Object.freeze({
 'duet-changelog':{url:'https://claude.com/changelog/rss.xml',origin:'https://claude.com/changelog?product=claude-duet',agent:'duet',kind:'rss'},
 'poke-notes':{url:'https://poke.com/docs/release-notes',origin:'https://poke.com/docs/release-notes',agent:'poke',kind:'html'},
});
const hash=s=>createHash('sha256').update(s).digest('hex');
function plain(s){return s.replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/\s+/g,' ').trim()}
function field(body,tag){return body.match(new RegExp('<'+tag+'(?:\\s[^>]*)?>([\\s\\S]*?)</'+tag+'>','i'))?.[1]??''}
function dateFromRss(s){
 // Accept only the observed explicit GMT RSS format. Reject normalized impossible
 // dates, incorrect weekdays and out-of-range time components by round-trip.
 const m=s.match(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), (\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4}) (\d{2}):(\d{2}):(\d{2}) GMT$/);
 if(!m)return null;
 const canonical=m[1]+', '+m[2].padStart(2,'0')+' '+m[3]+' '+m[4]+' '+m[5]+':'+m[6]+':'+m[7]+' GMT';
 const d=new Date(canonical);
 return !isNaN(d)&&d.toUTCString()===canonical?d.toISOString().slice(0,10):null;
}
function dateFromHeading(s){const m=s.match(/^(January|February|March|April|May|June|July|August|September|October|November|December) (\d{1,2}), (\d{4})$/);if(!m)return null;const months='January February March April May June July August September October November December'.split(' ');const day=m[2].padStart(2,'0');const date=m[3]+'-'+String(months.indexOf(m[1])+1).padStart(2,'0')+'-'+day;const d=new Date(date);return !isNaN(d)&&d.toISOString().startsWith(date)?date:null}
function record(source,identity,url,title,date,body,kind){
 if(!title||!identity||!date)throw Error('Missing or invalid item identity/title/date');
 return {sourceId:source,identity,url,title,date,status:'unknown',itemType:kind,contentFingerprint:body?hash(body):null,metadataFingerprint:hash(JSON.stringify([url,title,date])),bodyEvidence:body||null,requiresHumanReview:true};
}
export function parseRss(raw){
 if(/<!DOCTYPE|<!ENTITY/i.test(raw)||!/<rss\b/.test(raw)||!/<\/rss>\s*$/.test(raw))throw Error('Unexpected RSS document');
 const matches=[...raw.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/g)];
 if(!matches.length||matches.length>1000)throw Error('Invalid or unbounded RSS items');
 const items=[];let invalid=0;
 for(const m of matches){try{
  const title=plain(field(m[1],'title')),url=plain(field(m[1],'link')),guid=plain(field(m[1],'guid')),date=dateFromRss(plain(field(m[1],'pubDate')));
  const u=new URL(url);if(u.origin!=='https://claude.com'||!/^\/changelog\/[a-z0-9-]+$/.test(u.pathname)||u.username||u.password||u.search||u.hash||guid!==url)throw Error('Unrecognized item URL or GUID');
  // The public feed spans multiple Claude products; never claim Duet attribution from title.
  // It supplies discovery metadata, not an evidence body or availability status.
  items.push(record('duet-changelog',guid,url,title,date,'','discovery'));
 }catch{invalid++}}
 return {items,invalid,scope:'Available RSS items only; broad Claude product metadata, not Duet-specific. Linked content not fetched.'};
}
export function parsePoke(raw){
 // Specific server-rendered anchor contract, not a generic parser. Reject layout drift.
 const safe=raw.replace(/<!--[\s\S]*?-->/g,'').replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,'');
 const headings=[...safe.matchAll(/<h([23])\b[^>]*\bid="([a-z0-9-]+)"[^>]*>([\s\S]*?)<\/h\1>/g)];
 let date=null,invalid=0;const items=[];
 for(const h of headings){
  const title=plain(h[3]);if(h[1]==='2'){date=dateFromHeading(title);continue}
  if(!date){invalid++;continue}
  // Heading metadata is intentionally all this adapter extracts. The page body must
  // be independently examined at the precise anchor for interpretation.
  try{items.push(record('poke-notes',h[2],PILOTS['poke-notes'].url+'#'+h[2],title,date,'','discovery'))}catch{invalid++}
 }
 if(!items.length)throw Error('No dated anchored release sections');
 return {items,invalid,scope:'Server-rendered dated heading anchors only; no body/status assertion, page history not guaranteed.'};
}
export async function retrievePilot(sourceId,{fetcher=fetch,now=()=>new Date().toISOString(),previous=null,wait=ms=>new Promise(r=>setTimeout(r,ms))}={}){
 const pilot=PILOTS[sourceId];if(!pilot||!Object.hasOwn(PILOTS,sourceId))throw Error('Unapproved pilot source');
 const attemptedAt=now();
 let error;
 for(let attempt=1;attempt<=2;attempt++){
  try{
   // No arbitrary or redirected URL, cookies, tokens or external navigation.
   const response=await fetcher(pilot.url,{redirect:'error',credentials:'omit',signal:AbortSignal.timeout(12000),headers:{Accept:pilot.kind==='rss'?'application/rss+xml':'text/html','User-Agent':'AgentWatch/0.1'}});
   if(!response.ok){
    if([502,503,504].includes(response.status)&&attempt===1&&!response.headers.get('retry-after')){await wait(1000);continue}
    throw Error('HTTP '+response.status);
   }
   if(response.redirected||response.url&&response.url!==pilot.url)throw Error('Unexpected redirect');
   const mime=response.headers.get('content-type')??'';
   if(!(pilot.kind==='rss'?/^(application|text)\/(rss\+xml|xml)\b/i:/^text\/html\b/i).test(mime))throw Error('Unexpected content type');
   const reader=response.body?.getReader();if(!reader)throw Error('No response body');
   let bytes=0;const decoder=new TextDecoder('utf-8',{fatal:true});let raw='';
   try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>MAX_BYTES)throw Error('Response exceeds byte limit');raw+=decoder.decode(value,{stream:true})}raw+=decoder.decode()}finally{await reader.cancel().catch(()=>{})}
   const parsed=pilot.kind==='rss'?parseRss(raw):parsePoke(raw);
   const unique=new Map();let conflicts=0;
   for(const item of parsed.items){if(unique.has(item.identity)&&unique.get(item.identity).metadataFingerprint!==item.metadataFingerprint)conflicts++;else unique.set(item.identity,item)}
   if(!unique.size||conflicts)throw Error('No reliable items or conflicting duplicate identities');
   return {sourceId,agentId:pilot.agent,originalUrl:pilot.origin,retrievalUrl:pilot.url,attemptedAt,lastSuccessAt:now(),status:'partial',scope:parsed.scope,invalidItems:parsed.invalid,error:null,items:[...unique.values()]};
  }catch(e){error=e.message;break}
 }
 return {sourceId,agentId:pilot.agent,originalUrl:pilot.origin,retrievalUrl:pilot.url,attemptedAt,lastSuccessAt:previous?.lastSuccessAt??null,status:'failed',scope:'No usable retrieval; prior accepted evidence unchanged.',error,items:[]};
}
export function compareCandidates(previous,current){
 if(previous&&previous.sourceId!==current.sourceId)throw Error('Mismatched source');
 const old=new Map((previous?.items??[]).map(x=>[x.identity,x]));const changes=[];
 if(current.status==='failed')return {changes,retained:[...old.values()],outcome:'undetermined'};
 for(const item of current.items){const before=old.get(item.identity);
  if(!before)changes.push({kind:'new-metadata',after:item});
  else if(item.metadataFingerprint!==before.metadataFingerprint||item.contentFingerprint!==before.contentFingerprint)changes.push({kind:'metadata-or-content-changed-review-required',before,after:item});
  old.set(item.identity,item);
 }
 return {changes,retained:[...old.values()],outcome:'undetermined'}; // no deletion or material-change claim from bounded feed
}
