const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{JSDOM}=require('jsdom');
const dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'http://localhost/'});
for(const key of ['window','document','HTMLElement','MutationObserver','Event','MouseEvent','FormData'])global[key]=dom.window[key];
Object.defineProperty(global,'navigator',{value:dom.window.navigator,configurable:true});global.IS_REACT_ACT_ENVIRONMENT=true;
require.extensions['.jsx']=(m,file)=>m._compile(require('esbuild').transformSync(fs.readFileSync(file,'utf8'),{loader:'jsx',format:'cjs',jsx:'automatic',define:{'import.meta.env':'{}'}}).code,file);
for(const ext of ['.css','.png','.jpg'])require.extensions[ext]=(m,file)=>{m.exports=file;};
const originalJs=require.extensions['.js'];require.extensions['.js']=(m,file)=>file.startsWith(path.resolve(__dirname,'../src')+path.sep)?m._compile(require('esbuild').transformSync(fs.readFileSync(file,'utf8'),{loader:'js',format:'cjs',define:{'import.meta.env':'{}'}}).code,file):originalJs(m,file);
const React=require('react'),{MemoryRouter}=require('react-router-dom'),{render,screen,fireEvent,cleanup,waitFor}=require('@testing-library/react');
let user={id:1,roles:['Scholar'],token:'synthetic'};
for(const file of ['../src/context/temp.jsx','../src/context/temp.js']){const id=require.resolve(file);require.cache[id]={id,filename:id,loaded:true,exports:{useAuth:()=>({user})}};}
const Cases=require('../src/pages/operations/Cases.jsx').default;
let posted;
const row={id:1,reference:'UC-1001',subject:'Tax question',category:'Tax enquiries',status:'OPEN',user_id:1,description:'My complete explanation',messages:[],hasMore:false};
global.fetch=async(url,options={})=>{
 if(options.method==='POST')posted=JSON.parse(options.body);
 return{ok:true,json:async()=>String(url).includes('case-options')?{categories:['Account','Tax enquiries'],escalationCategories:['Other']}:String(url).endsWith('/support/1')?row:{available:true,rows:[row],total:1,page:1}};
};
const mount=props=>render(React.createElement(MemoryRouter,null,React.createElement(Cases,props)));
test.afterEach(()=>{cleanup();posted=null;});
test('Support response target is visible on the list and selected conversation',async()=>{
 mount();a(screen.getByText('We aim to respond within 24 hours.'));
 fireEvent.click(await screen.findByText(/UC-1001/));await screen.findByText('My complete explanation');
 a.equal(screen.getAllByText('We aim to respond within 24 hours.').length,1);
});
test('Scholar can choose Tax enquiries and submit a full free-form explanation through existing Support',async()=>{
 mount();const button=await screen.findByRole('button',{name:'New support request'});await waitFor(()=>a.equal(button.disabled,false));fireEvent.click(button);
 fireEvent.change(screen.getByLabelText('Request category'),{target:{value:'Tax enquiries'}});
 fireEvent.change(screen.getByLabelText('Subject'),{target:{value:'Tax question'}});
 fireEvent.change(screen.getByLabelText('Description'),{target:{value:'My full question, with extra context.\nPlease direct me to the official authority.'}});
 fireEvent.click(screen.getByRole('button',{name:'Send request'}));
 await waitFor(()=>a.equal(posted?.category,'Tax enquiries'));a.match(posted.description,/extra context/);
});
test('administrative escalations do not present the ordinary Support response target',async()=>{
 user={id:2,roles:['Admin'],token:'synthetic'};mount({kind:'escalations'});a.equal(screen.queryByText('We aim to respond within 24 hours.'),null);await screen.findByText(/UC-1001/);
});
