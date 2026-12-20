const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'https://myuniclips.com'});for(const key of ['window','document','HTMLElement','MutationObserver','Event'])global[key]=dom.window[key];Object.defineProperty(global,'navigator',{value:dom.window.navigator,configurable:true});global.IS_REACT_ACT_ENVIRONMENT=true;
require.extensions['.jsx']=(m,file)=>m._compile(require('esbuild').transformSync(fs.readFileSync(file,'utf8'),{loader:'jsx',format:'cjs',jsx:'automatic'}).code,file);
const React=require('react'),{render,cleanup,fireEvent,act}=require('@testing-library/react'),Cover=require('../src/components/CourseCoverImage.jsx').default,h=React.createElement;
test.afterEach(()=>cleanup());
test('catalogue images retain presentation and admit two requests, continuing after success or failure',async()=>{
 const events=[];const view=render(h('div',null,...Array.from({length:7},(_,i)=>h(Cover,{key:i,src:'https://api.example.invalid/covers/'+i,alt:'Course '+i,className:'unchanged-card',style:{aspectRatio:'16/9'},onError:()=>events.push('error')}))));
 await act(async()=>{});let images=[...view.container.querySelectorAll('img')];a.equal(images.filter(x=>x.hasAttribute('src')).length,2);a.equal(images[0].className,'unchanged-card');a.equal(images[0].style.aspectRatio,'16/9');
 await act(async()=>fireEvent.load(images[0]));a.equal(images[2].getAttribute('src'),'https://api.example.invalid/covers/2');
 await act(async()=>fireEvent.error(images[1]));a.deepEqual(events,['error']);a.equal(images[3].getAttribute('src'),'https://api.example.invalid/covers/3');
 for(let i=2;i<7;i++)await act(async()=>fireEvent.load(images[i]));a.equal(images.filter(x=>x.hasAttribute('src')).length,7);
});
test('unmounting pending covers frees their place without starting removed requests',async()=>{
 const view=render(h('div',null,h(Cover,{key:'a',src:'/a',alt:'A'}),h(Cover,{key:'b',src:'/b',alt:'B'}),h(Cover,{key:'c',src:'/c',alt:'C'})));
 await act(async()=>{});a.equal(view.container.querySelector('img[alt="C"]').getAttribute('src'),null);
 view.rerender(h('div',null,h(Cover,{key:'c',src:'/c',alt:'C'})));await act(async()=>{});a.equal(view.container.querySelector('img').getAttribute('src'),'/c');
});
