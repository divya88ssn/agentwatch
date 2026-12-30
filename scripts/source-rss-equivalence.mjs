const url='https://grok.com/product/bot/changelog/rss.xml';
const origin='https://grok.com/product/bot/changelog';
const decode=s=>s.replace(/&(?:amp|lt|gt|quot|apos|#39);/g,x=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'",'&#39;':"'"})[x]);
const field=(s,t)=>decode(s.match(new RegExp('<'+t+'(?:\\s[^>]*)?>([\\s\\S]*?)</'+t+'>'))?.[1]??'').trim();
export function compareGrokRss(raw,htmlItems){
 if(/<!DOCTYPE|<!ENTITY/i.test(raw)||!/<rss\b/.test(raw)||!/<\/rss>\s*$/.test(raw))throw Error('Unexpected RSS document');
 const items=[...raw.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/g)];
 if(!items.length||items.length>500)throw Error('Unsupported feed bounds');
 const html=new Map(htmlItems.map(i=>[i.identity,i])),dates=new Set(),overlap=[];let invalid=0;
 for(const m of items){
  const title=field(m[1],'title'),link=field(m[1],'link'),guid=field(m[1],'guid'),pub=field(m[1],'pubDate'),d=new Date(pub);
  if(!title||isNaN(d)||d.toUTCString()!==pub||link!==guid||link!==origin+'#'+d.toISOString().slice(0,10)){invalid++;continue}
  const date=d.toISOString().slice(0,10);
  if(dates.has(date))throw Error('Duplicate feed date anchor');dates.add(date);
  if(html.has(date))overlap.push({date,titleMatches:title===html.get(date).title});
 }
 return {totalItems:items.length,valid:dates.size,invalid,htmlCount:html.size,overlapCount:overlap.length,titleMatches:overlap.filter(x=>x.titleMatches).length,overlap};
}
export async function verifyGrokFeed(htmlItems,{fetcher=fetch}={}){
 const r=await fetcher(url,{headers:{Accept:'application/rss+xml','User-Agent':'AgentWatch/0.1'},redirect:'error',credentials:'omit',signal:AbortSignal.timeout(12000)});
 if(!r.ok||r.redirected||r.url&&r.url!==url||!/^application\/rss\+xml\b/i.test(r.headers.get('content-type')??''))throw Error('Invalid RSS response');
 const reader=r.body?.getReader();if(!reader)throw Error('No feed body');
 let raw='',bytes=0;const decoder=new TextDecoder('utf-8',{fatal:true});
 try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>2_000_000)throw Error('RSS body too large');raw+=decoder.decode(value,{stream:true})}raw+=decoder.decode()}finally{await reader.cancel().catch(()=>{})}
 return compareGrokRss(raw,htmlItems)
}
