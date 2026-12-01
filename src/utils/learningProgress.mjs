// Shared by both Vimeo players. No token or bank/personal data is persisted.
export const SAVE_MIN_MS=30000,SAVE_JITTER_MS=5000;
export function createProgressWriter({videoId,accountId,read,claim,send,storage,random=Math.random,uuid=()=>crypto.randomUUID(),schedule=setTimeout,cancel=clearTimeout,onStatus=()=>{}}){
 const key='uniclips-progress-v1',entryKey=`${accountId}:${videoId}`;
 let owner=null,sequence=0,latest=null,packet=null,running=false,stopped=false,disposed=false,retry=null,timer=null,attempt=0,lastSaved=null,lastEnded=false,dirty=false;
 function entries(){try{return JSON.parse(storage?.getItem(key)||'{}');}catch{return {};}}
 function remember(){try{const all=entries();if(packet)all[entryKey]={at:Date.now(),packet,latest};else delete all[entryKey];const keep=Object.entries(all).filter(([,v])=>v.at>Date.now()-86400000).sort((a,b)=>b[1].at-a[1].at).slice(0,20);storage?.setItem(key,JSON.stringify(Object.fromEntries(keep)));}catch{/* Storage can be unavailable; server acknowledgement remains authoritative. */}}
 function arm(first=false){cancel(timer);if(!disposed&&!stopped)timer=schedule(()=>{flush(false);arm();},(first?5000+Math.floor(random()*30000):SAVE_MIN_MS+Math.floor(random()*SAVE_JITTER_MS)));}
 function update(seconds,duration,ended=false){if(!Number.isFinite(seconds)||seconds<0)return;latest={progressSeconds:Math.min(86400,Math.floor(seconds)),durationSeconds:Math.min(86400,Math.floor(duration||0)),ended:!!ended};}
 async function drain(){
  if(running||stopped||!owner||!packet)return;running=true;
  try{const result=await send(packet);if(result.stale)throw Object.assign(Error('Progress changed in another player'),{status:409});lastSaved=packet.progressSeconds;lastEnded=lastEnded||packet.ended;packet=null;attempt=0;remember();onStatus('');}
  catch(e){const status=e.response?.status||e.status;if([400,401,403,409].includes(status)){stopped=true;cancel(timer);cancel(retry);onStatus(status===409?'Progress is now controlled by another player. Reopen this lesson to save here.':'Progress could not be saved. Sign in again or reload this lesson.');}
   else{remember();onStatus('Connection interrupted. Progress is waiting to save.');cancel(retry);if(attempt>=8){retry=null;return;}retry=schedule(()=>{retry=null;drain();},Math.min(30000,1000*2**Math.min(attempt++,5))+Math.floor(random()*500));}}
  finally{running=false;if(dirty&&!retry&&!stopped){dirty=false;flush(true);}}
 }
 function flush(force=true){if(running&&force)dirty=true;if(stopped||!owner||!latest)return;if(!packet&&latest.progressSeconds===lastSaved&&(!latest.ended||lastEnded))return;if(!packet&&(force||lastSaved===null||Math.abs(latest.progressSeconds-lastSaved)>=5)){packet={videoId,...latest,writerId:owner.writerId,writerEpoch:owner.writerEpoch,sequence:++sequence};remember();}if(!retry)return drain();}
 async function start(){try{const state=await read(),pending=entries()[entryKey];
   // Every newly opened player claims a NEW fence, including recovery. Never
   // let two tabs reuse a writer identity found in shared localStorage.
   owner=await claim({videoId,writerId:uuid(),baseRevision:state.revision});sequence=owner.sequence;lastSaved=owner.progressSeconds;lastEnded=!!owner.watched;
   if(pending?.at>Date.now()-86400000&&pending.packet?.writerId===state.writerId&&pending.packet.writerEpoch===state.writerEpoch&&pending.packet.sequence>=state.sequence){latest=pending.latest||pending.packet;await flush(true);}
   else remember();
   arm(true);return lastSaved;
  }catch(e){stopped=true;onStatus('Unable to load progress safely. Reload this lesson to enable saving.');throw e;}}
 function exit(keepalive){if(!owner||!latest||stopped)return;if(!packet)packet={videoId,...latest,writerId:owner.writerId,writerEpoch:owner.writerEpoch,sequence:++sequence};remember();if(!running&&!retry){running=true;const sent=packet;Promise.resolve(keepalive(sent)).then(r=>{if(r?.ok&&packet===sent){packet=null;remember();}}).catch(()=>{}).finally(()=>{running=false;});}}
 function dispose(){disposed=true;cancel(timer);flush(true);/* A single in-flight/retry packet may settle after navigation. */}
 return {start,update,flush,exit,dispose,state:()=>({running,stopped,sequence,packet})};
}

let sdk;
export function vimeoSdk(){if(window.Vimeo)return Promise.resolve(window.Vimeo);if(!sdk)sdk=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://player.vimeo.com/api/player.js';script.onload=()=>resolve(window.Vimeo);script.onerror=()=>{sdk=null;reject(Error('Player unavailable'));};document.body.appendChild(script);});return sdk;}
