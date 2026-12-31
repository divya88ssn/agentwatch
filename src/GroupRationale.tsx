import React,{useId,useEffect,useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';

// A read-only disclosure. The portal keeps the popup outside the collapsible
// summary and its layout; the button never activates the summary's default click.
export function GroupRationale({name,copy}:{name:string;copy:string}){
 const id=useId(), trigger=useRef<HTMLButtonElement>(null), pop=useRef<HTMLDivElement>(null);
 const [open,setOpen]=useState(false),[pinned,setPinned]=useState(false);
 const [position,setPosition]=useState({left:0,top:0,visibility:'hidden' as 'hidden'|'visible'});
 const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined), dismissed=useRef(false);
 const clear=()=>{if(timer.current!==undefined)clearTimeout(timer.current);timer.current=undefined};
 const close=()=>{clear();dismissed.current=true;setOpen(false);setPinned(false)};
 const announce=()=>{document.dispatchEvent(new CustomEvent('atlas-rationale-open',{detail:id}));setOpen(true)};
 const show=()=>{clear();if(!dismissed.current)announce()};
 const leave=()=>{clear();dismissed.current=false;if(!pinned)timer.current=setTimeout(()=>{if(document.activeElement!==trigger.current)setOpen(false)},120)};
 useEffect(()=>{const other=(event:Event)=>{if(open&&(event as CustomEvent).detail!==id)close()};document.addEventListener('atlas-rationale-open',other);return()=>{clear();document.removeEventListener('atlas-rationale-open',other)}},[id,open]);
 useLayoutEffect(()=>{
  if(!open)return;
  const place=()=>{
   if(!trigger.current||!pop.current)return;
   const r=trigger.current.getBoundingClientRect(),p=pop.current.getBoundingClientRect();
   const left=Math.max(8,Math.min(r.left,window.innerWidth-p.width-8));
   const top=Math.max(8,Math.min(r.bottom+8+p.height<=window.innerHeight-8?r.bottom+8:r.top-p.height-8,window.innerHeight-p.height-8));
   setPosition({left,top,visibility:'visible'});
  };
  place();window.addEventListener('resize',place);window.addEventListener('scroll',place,true);
  return()=>{window.removeEventListener('resize',place);window.removeEventListener('scroll',place,true)};
 },[open]);
 useEffect(()=>{
  if(!open)return;
  const outside=(event:PointerEvent)=>{if(!trigger.current?.contains(event.target as Node)&&!pop.current?.contains(event.target as Node))close()};
  const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();close();trigger.current?.focus()}};
  document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape);
  return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape)};
 },[open]);
 return <><button ref={trigger} type="button" className="atlas-rationale-trigger" aria-label={'About '+name} aria-expanded={open} aria-controls={id}
  onPointerEnter={e=>{if(e.pointerType==='mouse'){dismissed.current=false;show()}}} onPointerLeave={leave}
  onFocus={show} onBlur={()=>{close();dismissed.current=false}}
  onClick={e=>{e.preventDefault();e.stopPropagation();clear();if(pinned)close();else{dismissed.current=false;announce();setPinned(true)}}}
  onKeyDown={e=>{if(e.key==='Enter'||e.key===' ')e.stopPropagation()}}>i</button>
 {createPortal(<div id={id} ref={pop} role="region" aria-label={'About '+name} className="atlas-rationale-popup" hidden={!open} style={position}
  onPointerEnter={clear} onPointerLeave={leave} onClick={e=>e.stopPropagation()}>
  <strong>{name}</strong><p>{copy}</p><small>Examples explain the grouping, not agent support.</small>
 </div>,document.body)}</>;
}
