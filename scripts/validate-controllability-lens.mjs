import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
const groupIds=['instructions-configuration','context-memory','skills-expertise','execution-integrations','visibility-evaluation','governance-deployment','portability-conditions'];
const actions=['inspect','edit','export','import','execute','test','approve','rollback'];
const frozenHash='dbedc5ff3cf3c1d075cf9463de0ee1e584f96812dcc39647a3c817a21cf9e726';
const assert=(ok,message)=>{if(!ok)throw new Error(message);};
const fields=(obj,keys)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).sort().join('|')===[...keys].sort().join('|');
const nonempty=value=>typeof value==='string'&&value.trim()===value&&value.length>0&&value.length<=8192;
const slug=value=>typeof value==='string'&&/^[a-z][a-z0-9-]*$/.test(value);
export const readControlLens=()=>JSON.parse(readFileSync(new URL('../data/controllability-lens.json',import.meta.url),'utf8'));
export function frozenControlLens() {
 const bytes=readFileSync(new URL('../data/controllability-lens.json',import.meta.url));
 assert(createHash('sha256').update(bytes).digest('hex')===frozenHash,'Frozen control probe contract drift; independent review required');
 return JSON.parse(bytes);
}
export function validateControlLens(lens,legacy,taxonomy){
 assert(fields(lens,['schemaVersion','groups','probes'])&&lens.schemaVersion===1,'Invalid control lens shape/version');
 assert(Array.isArray(lens.groups)&&lens.groups.length===groupIds.length,'Require seven control groups');
 lens.groups.forEach((g,i)=>assert(fields(g,['id','name'])&&g.id===groupIds[i]&&nonempty(g.name),'Invalid or duplicate ordered control group'));
 assert(Array.isArray(lens.probes)&&lens.probes.length>=groupIds.length,'Missing representative control probes');
 const targets=new Map([['legacy',legacy.capabilities],['v2-leaf',taxonomy.leaves],['facet',taxonomy.facets]].map(([kind,rows])=>[kind,new Set(rows.map(r=>r.id))]));
 const ids=new Map(),links=new Set(),represented=new Set();
 for(const p of lens.probes){
  assert(fields(p,['groupId','id','targetKind','targetId','action','definition','evidenceRequired','exclusions','rationale']),'Invalid control probe fields');
  assert(slug(p.id)&&!ids.has(p.id),'Invalid or duplicate control probe ID');
  assert(groupIds.includes(p.groupId),'Unknown control group');
  assert(targets.get(p.targetKind)?.has(p.targetId),'Unknown/mismatched typed control target');
  assert(actions.includes(p.action),'Invalid control action');
  for(const k of ['definition','evidenceRequired','exclusions','rationale'])assert(nonempty(p[k]),'Missing control '+k);
  const link=JSON.stringify([p.targetKind,p.targetId,p.action]);
  assert(!links.has(link),'Duplicate or conflicting control target/action link');
  links.add(link);represented.add(p.groupId);ids.set(p.id,p);
 }
 assert(groupIds.every(g=>represented.has(g)),'Missing representative control group');
 assert(lens.probes.some(p=>p.groupId==='execution-integrations'&&p.targetKind==='facet'&&p.targetId==='platform-model-provider'&&p.action==='edit'),'Missing model-provider choice facet');
 return ids;
}
export function validateControlRecord(r,probes){
 if(r.controlProbeId===undefined&&r.controlAction===undefined)return;
 const p=probes.get(r.controlProbeId);
 assert(p,'Unknown control probe '+r.id);
 assert(r.targetKind===p.targetKind&&r.targetId===p.targetId,'Mismatched control probe typed target '+r.id);
 assert(r.controlAction===p.action,'Mismatched control probe action '+r.id);
 if(r.assertion==='unknown')return;
 assert(['documented-direct','documented-conditional'].includes(r.evidenceState),'Control assertion requires authoritative action-specific evidence '+r.id);
 const prefix='Probe '+p.id+'/'+p.action+': ';
 // A machine-verifiable declaration of the exact action under review, not
 // proof of source semantics. The independent reviewer verifies the excerpt.
 assert(r.evidenceNote.startsWith(prefix)&&r.evidenceNote.slice(prefix.length).trim().length>0,'Control assertion requires explicit probe/action evidence note '+r.id);
 assert(r.limitations.length>0,'Control assertion requires explicit scope/limitations '+r.id);
 assert(r.evidenceRefs.some(ref=>ref.locator&&!ref.changeId&&!ref.observationId&&ref.kind!=='reproducible-test'),'Control assertion requires independent probe-specific documentary locator '+r.id);
}
