import {useEffect,useState,useRef} from 'react';
import {createProgressWriter,vimeoSdk} from './learningProgress.mjs';
export function useLearningProgress({iframeRef,videoId,token,enabled,api,client,initialProgress}){
 const consumedSnapshot=useRef(null);
 const [savedProgress,setSavedProgress]=useState(0),[progressStatus,setProgressStatus]=useState('');
 useEffect(()=>{setSavedProgress(0);setProgressStatus('');if(!enabled||!token||!videoId||!iframeRef.current)return;
  const freshInitial=initialProgress&&consumedSnapshot.current!==initialProgress?initialProgress:null;consumedSnapshot.current=initialProgress;
  let alive=true,player,writer;const listeners=[];const headers={Authorization:`Bearer ${token}`};
  // The key is a digest of the session token, never the credential itself.
  const run=async()=>{const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token));const accountId=Array.from(new Uint8Array(bytes)).slice(0,12).map(n=>n.toString(16).padStart(2,'0')).join('');
   const Vimeo=await vimeoSdk();if(!alive)return;player=new Vimeo.Player(iframeRef.current);
   let storage;try{storage=window.localStorage;}catch{}
   writer=createProgressWriter({videoId,accountId,storage,
    read:async()=>freshInitial||(await client.get(`${api}/library/video-progress`,{params:{videoId},headers})).data,
    claim:async body=>(await client.post(`${api}/library/progress-session`,body,{headers})).data,
    send:async body=>(await client.post(`${api}/library/save-progress`,body,{headers,timeout:10000})).data,
    onStatus:s=>{if(alive)setProgressStatus(s);}});
   const saved=await writer.start();if(!alive){writer.dispose();return;}setSavedProgress(saved);if(saved>0)await player.setCurrentTime(saved);if(!alive)return;
   const on=(name,fn)=>{player.on(name,fn);listeners.push([name,fn]);};
   on('timeupdate',e=>writer.update(e.seconds,e.duration));
   on('pause',e=>{writer.update(e.seconds,e.duration);writer.flush();});
   on('seeked',e=>{writer.update(e.seconds,e.duration);writer.flush();});
   on('ended',e=>{writer.update(e.seconds,e.duration,true);writer.flush();});
  };
  const exit=()=>writer?.exit(body=>fetch(`${api}/library/save-progress`,{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(body),keepalive:true}));
  const visibility=()=>{if(document.visibilityState==='hidden')writer?.flush();};const online=()=>writer?.flush();
  window.addEventListener('pagehide',exit);window.addEventListener('online',online);document.addEventListener('visibilitychange',visibility);
  run().catch(()=>{if(alive)setProgressStatus('Progress is unavailable. Reload this lesson to resume saving.');});
  return()=>{alive=false;window.removeEventListener('pagehide',exit);window.removeEventListener('online',online);document.removeEventListener('visibilitychange',visibility);writer?.dispose();for(const [name,fn]of listeners)player?.off(name,fn);/* React owns iframe removal; detach this effect's SDK listeners only. */};
 },[videoId,token,enabled,api,client,iframeRef,initialProgress]);
 return {savedProgress,progressStatus};
}
