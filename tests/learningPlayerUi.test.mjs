import test,{afterEach} from 'node:test';
import a from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import path from 'node:path';
const dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'https://synthetic.example.invalid/',pretendToBeVisual:true});
for(const k of ['window','document','HTMLElement','Element','Node','MutationObserver','getComputedStyle'])globalThis[k]=dom.window[k];
Object.defineProperty(globalThis,'navigator',{value:dom.window.navigator,configurable:true});globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const React=await import('react'),{render,cleanup,waitFor,act}=await import('@testing-library/react'),h=React.createElement;
const artifact=path.resolve('.test-artifacts/learning-player.cjs');
await build({stdin:{contents:"export {useLearningProgress} from './src/utils/useLearningProgress.jsx';",resolveDir:process.cwd(),loader:'jsx'},outfile:artifact,bundle:true,platform:'node',format:'cjs',packages:'external',jsx:'automatic'});
const {useLearningProgress}=createRequire(import.meta.url)(artifact);
const players=[];
window.Vimeo={Player:class {constructor(){this.handlers=new Map();this.seeks=[];players.push(this);}on(k,v){this.handlers.set(k,v);}off(k,v){if(this.handlers.get(k)===v)this.handlers.delete(k);}async setCurrentTime(v){this.seeks.push(v);}}};
function View(props){const iframeRef=React.useRef(null),state=useLearningProgress({...props,iframeRef,enabled:true,videoId:10,api:'https://synthetic.example.invalid/api'});return h('div',null,h('iframe',{ref:iframeRef,title:'Synthetic Vimeo player'}),h('p',{role:'status'},state.progressStatus));}
afterEach(()=>{cleanup();players.length=0;window.localStorage.clear();});
test('real hook saves through one writer, detaches events, and reloads current progress after token rotation',async()=>{
 const calls=[],initialProgress={revision:0,progressSeconds:12};let epoch=0;
 const client={async get(url){calls.push({url,method:'GET'});return {data:{revision:2,progressSeconds:50}};},async post(url,body){calls.push({url,method:'POST',body});return {data:url.endsWith('progress-session')?{...body,writerEpoch:++epoch,sequence:0,progressSeconds:epoch===1?12:50}: {success:true}};}};
 const ui=render(h(View,{client,token:'synthetic-session-one',initialProgress}));await waitFor(()=>a.equal(players[0]?.handlers.size,4));
 a.equal(calls.filter(c=>c.method==='GET').length,0);
 await act(async()=>{players[0].handlers.get('timeupdate')({seconds:50,duration:600});players[0].handlers.get('pause')({seconds:50,duration:600});});
 await waitFor(()=>a.equal(calls.filter(c=>c.url.endsWith('save-progress')).length,1));
 const first=calls.find(c=>c.url.endsWith('save-progress')).body;
 ui.rerender(h(View,{client,token:'synthetic-session-two',initialProgress}));await waitFor(()=>a.equal(players[1]?.handlers.size,4));
 a.equal(calls.filter(c=>c.method==='GET').length,1);a.equal(players[0].handlers.size,0);a.deepEqual(players[1].seeks,[50]);
 await act(async()=>{players[1].handlers.get('pause')({seconds:70,duration:600});});
 await waitFor(()=>a.equal(calls.filter(c=>c.url.endsWith('save-progress')).length,2));
 const last=calls.filter(c=>c.url.endsWith('save-progress')).at(-1).body;a.notEqual(last.writerId,first.writerId);a.equal(last.writerEpoch,2);a.equal(last.progressSeconds,70);
});
test('unmount during an interrupted claim never attaches stale player listeners or writes progress',async()=>{
 let finish;const calls=[],client={async get(){throw Error('Unexpected read');},post(url,body){calls.push(url);return new Promise(r=>finish=()=>r({data:{...body,writerEpoch:1,sequence:0,progressSeconds:0}}));}};
 const ui=render(h(View,{client,token:'synthetic-interrupted-session',initialProgress:{revision:0,progressSeconds:0}}));await waitFor(()=>a.equal(typeof finish,'function'));ui.unmount();await act(async()=>finish());a.equal(players[0].handlers.size,0);a.equal(calls.length,1);
});
