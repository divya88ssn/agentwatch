import {createHash} from 'node:crypto';
const hash=s=>createHash('sha256').update(s).digest('hex');
export const BODY_SOURCES=Object.freeze({
 'grok-bot-changelog':{agent:'grok-bot',url:'https://grok.com/product/bot/changelog'},
 'town-updates':{agent:'town',url:'https://www.town.com/updates'},
 'lindy-notes':{agent:'lindy',url:'https://www.lindy.ai/changelog'},
 'poke-notes':{agent:'poke',url:'https://poke.com/docs/release-notes'},
 'duet-changelog':{agent:'duet',url:'https://claude.com/changelog/choose-claude-duet-model-on-more-plans',registeredUrl:'https://claude.com/changelog?product=claude-duet'},
});
const clean=s=>s.replace(/<!--[\s\S]*?-->/g,'').replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,'');
const plain=s=>s.replace(/<[^>]+>/g,' ').replace(/&(?:amp|quot|apos|#39|#x27|lt|gt|nbsp);/g,x=>({'&amp;':'&','&quot;':'"','&apos;':"'",'&#39;':"'",'&#x27;':"'",'&lt;':'<','&gt;':'>','&nbsp;':' '})[x]).replace(/\s+/g,' ').trim();
const exactDate=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&!isNaN(new Date(d))&&new Date(d).toISOString().startsWith(d);
const months='January February March April May June July August September October November December'.split(' ');
function day(s){const m=s.match(/^([A-Za-z]+) (\d{1,2}), (\d{4})$/);if(!m)return null;const index=months.findIndex(x=>x===m[1]||x.slice(0,3)===m[1]);const d=m[3]+'-'+String(index+1).padStart(2,'0')+'-'+m[2].padStart(2,'0');return index>=0&&exactDate(d)?d:null}
const pText=s=>[...s.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map(m=>plain(m[1])).filter(Boolean).join('\n');
function entry(sourceId,identity,date,title,body,itemLabel=null){
 if(!identity||!exactDate(date??'')||!title||!body||body.length>25_000)throw Error('Invalid or overlong date/title/body');
 const source=BODY_SOURCES[sourceId];
 return {sourceId,agentId:source.agent,identity,url:source.url+(sourceId==='duet-changelog'?'':'#'+identity),date,title,status:'unknown',itemLabel,body,contentFingerprint:hash(body),metadataFingerprint:hash(JSON.stringify([date,title,itemLabel])),review:'pending'};
}
function collectSections(raw,regex,read){
 const matches=[...raw.matchAll(regex)],items=[];let invalid=0;
 if(!matches.length||matches.length>500)throw Error('Unsupported or unbounded page layout');
 for(let i=0;i<matches.length;i++){try{const m=matches[i],section=raw.slice(m.index,(matches[i+1]?.index??raw.length));items.push(read(m,section))}catch{invalid++}}
 if(!items.length)throw Error('No valid evidence sections');
 if(new Set(items.map(x=>x.identity)).size!==items.length)throw Error('Ambiguous duplicate section identity');
 return {items,invalid};
}
export function parseBody(sourceId,raw){
 const s=clean(raw);
 if(sourceId==='poke-notes'){
   const headings=[...s.matchAll(/<h([23])\b[^>]*\bid="([a-z0-9-]+)"[^>]*>([\s\S]*?)<\/h\1>/g)];
   const items=[];let invalid=0,date=null;
   if(!headings.length||headings.length>500)throw Error('Unsupported Poke heading structure');
   for(let i=0;i<headings.length;i++){
     const m=headings[i];
     if(m[1]==='2'){date=day(plain(m[3]));continue}
     try{
       const section=s.slice(m.index+m[0].length,headings[i+1]?.index??s.length);
       const body=pText(section.split(/<hr\b|<\/main>|<\/article>/i)[0]);
       items.push(entry(sourceId,m[2],date,plain(m[3]),body));
     }catch{invalid++}
   }
   if(!items.length||new Set(items.map(i=>i.identity)).size!==items.length)throw Error('No valid unique Poke sections');
   return {items,invalid};
 }
 if(sourceId==='grok-bot-changelog')return collectSections(s,/<article\b[^>]*\bid="(\d{4}-\d{2}-\d{2})"[^>]*\baria-labelledby="\1-title"[^>]*>/g,(m,section)=>{
   const region=section.split(/<\/article>/i)[0];
   const date=region.match(/<time\b[^>]*dateTime="([^"]+)"/i)?.[1];
   const title=plain(region.match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/i)?.[1]??'');
   if(date!==m[1])throw Error('Mismatched date');
   const body=[...region.matchAll(/<(p|li)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map(x=>plain(x[2])).filter(Boolean).join('\n');
   return entry(sourceId,m[1],date,title,body)
 });
 if(sourceId==='town-updates')return collectSections(s,/<div\b[^>]*class="updates-entry"[^>]*id="(update-(\d{4}-\d{2}-\d{2})-[a-z0-9-]+)"[^>]*>/g,(m,section)=>{
   const date=[...s.slice(0,m.index).matchAll(/<time\b[^>]*dateTime="(\d{4}-\d{2}-\d{2})"/gi)].at(-1)?.[1];
   if(date!==m[2])throw Error('Mismatched date');
   const title=plain(section.match(/<span class="updates-entry-title">([\s\S]*?)<\/span>/)?.[1]??'');
   const label=plain(section.match(/<span class="updates-badge[^"]*">([\s\S]*?)<\/span>/)?.[1]??'');
   const body=plain(section.match(/<p class="updates-card-description">([\s\S]*?)<\/p>/)?.[1]??'');
   return entry(sourceId,m[1],date,title,body,label)
 });
 if(sourceId==='lindy-notes')return collectSections(s,/<section\b[^>]*class="cl-entry"[^>]*id="([a-z0-9-]+)"[^>]*data-release="\1"[^>]*>/g,(m,section)=>{
   const region=section.split('</section>')[0];
   const date=day(plain(region.match(/<time>([\s\S]*?)<\/time>/)?.[1]??''));
   if(!date||!m[1].startsWith(date+'-'))throw Error('Mismatched date');
   const title=plain(region.match(/<h2><a href="#[^"]+">([\s\S]*?)<\/a><\/h2>/)?.[1]??'');
   const label=plain(region.match(/<p class="cl-tag">([\s\S]*?)<\/p>/)?.[1]??'');
   return entry(sourceId,m[1],date,title,pText(region),label)
 });
 if(sourceId==='duet-changelog'){
   const date=day(plain(s.match(/class="[^"]*__postKicker"[^>]*>\s*<span[^>]*>([\s\S]*?)<\/span>/)?.[1]??''));
   const title=plain(s.match(/<h1 class="[^"]*__postTitle[^"]*"[^>]*>([\s\S]*?)<\/h1>/)?.[1]??'');
   const body=plain(s.match(/<p class="[^"]*__postLead[^"]*"[^>]*>([\s\S]*?)<\/p>/)?.[1]??'');
   if(!/<dt[^>]*>Product<\/dt><dd[^>]*>[\s\S]*?href="\/changelog\?product=claude-duet"[^>]*>Claude Duet<\/a>/.test(s))throw Error('Explicit Duet product tag absent');
   return {items:[entry(sourceId,'choose-claude-duet-model-on-more-plans',date,title,body,'Duet-tagged changelog')],invalid:0};
 }
 throw Error('Unsupported source')
}
async function bounded(url,fetcher){
 const r=await fetcher(url,{redirect:'error',credentials:'omit',signal:AbortSignal.timeout(12000),headers:{Accept:'text/html','User-Agent':'AgentWatch/0.1'}});
 if(!r.ok||r.redirected||r.url&&r.url!==url)throw Error('HTTP '+r.status+' or redirect');
 if(!/^text\/html\b/i.test(r.headers.get('content-type')??''))throw Error('Unexpected content type');
 const reader=r.body?.getReader();if(!reader)throw Error('No body');
 let bytes=0,raw='';const decoder=new TextDecoder('utf-8',{fatal:true});
 try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>2_000_000)throw Error('Body limit');raw+=decoder.decode(value,{stream:true})}raw+=decoder.decode()}finally{await reader.cancel().catch(()=>{})}
 return raw
}
export async function retrieveBodies(sourceId,{fetcher=fetch,now=()=>new Date().toISOString(),previous=null}={}){
 if(!Object.hasOwn(BODY_SOURCES,sourceId))throw Error('Unapproved source');
 const source=BODY_SOURCES[sourceId],attemptedAt=now();
 try{
   const result=parseBody(sourceId,await bounded(source.url,fetcher));
   return {sourceId,url:source.url,registeredUrl:source.registeredUrl??source.url,attemptedAt,lastSuccessAt:now(),status:'partial',scope:'Scoped public source sections; availability/rollout unconfirmed, no full history guarantee.',...result}
 }catch(e){return {sourceId,url:source.url,attemptedAt,lastSuccessAt:previous?.lastSuccessAt??null,status:'failed',items:[],error:String(e.message).slice(0,180),scope:'Failed; preserve prior evidence'} }
}
export function compareBodies(previous,current){
 if(previous&&previous.sourceId!==current.sourceId)throw Error('Mismatched source');
 const retained=new Map((previous?.items??[]).map(i=>[i.identity,i])),changes=[];
 if(current.status==='failed')return {retained:[...retained.values()],changes,outcome:'undetermined'};
 for(const item of current.items){
  const old=retained.get(item.identity);
  if(!old)changes.push({kind:'new-evidence',after:item});
  else if(old.contentFingerprint!==item.contentFingerprint||old.metadataFingerprint!==item.metadataFingerprint)changes.push({kind:old.contentFingerprint!==item.contentFingerprint?'body-changed-review-required':'metadata-changed-review-required',before:old,after:item});
  retained.set(item.identity,item);
 }
 return {retained:[...retained.values()],changes,outcome:'undetermined'};
}
