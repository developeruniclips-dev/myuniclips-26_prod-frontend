import {useLayoutEffect,useRef} from 'react';
import {useLocation,useNavigationType} from 'react-router-dom';
export default function RouteScroll(){const location=useLocation(),kind=useNavigationType(),saved=useRef(new Map()),previous=useRef(null);
 useLayoutEffect(()=>{const old=window.history.scrollRestoration;window.history.scrollRestoration='manual';return()=>{window.history.scrollRestoration=old;};},[]);
 useLayoutEffect(()=>{const prior=previous.current;previous.current=location;let stopped=false,frame,observer;
  const remember=()=>{saved.current.set(location.key,[window.scrollX,window.scrollY]);if(saved.current.size>100)saved.current.delete(saved.current.keys().next().value);};
  const anchor=()=>{let id;try{id=decodeURIComponent(location.hash.slice(1));}catch{return false;}const el=document.getElementById(id);if(el){el.scrollIntoView();return true;}return false;};
  if(location.hash){if(!anchor()){observer=new MutationObserver(()=>{if(anchor())observer.disconnect();});observer.observe(document.body,{childList:true,subtree:true});setTimeout(()=>observer?.disconnect(),3000);}}
  else if(kind==='POP'){const [x,y]=saved.current.get(location.key)||[0,0],until=Date.now()+3000;const restore=()=>{if(stopped)return;window.scrollTo(x,y);if(document.documentElement.scrollHeight-window.innerHeight<y&&Date.now()<until)frame=requestAnimationFrame(restore);};restore();}
  else if(!prior||prior.pathname!==location.pathname)window.scrollTo(0,0);
  window.addEventListener('scroll',remember,{passive:true});return()=>{remember();stopped=true;cancelAnimationFrame(frame);observer?.disconnect();window.removeEventListener('scroll',remember);};
 },[location.key]);return null;}
