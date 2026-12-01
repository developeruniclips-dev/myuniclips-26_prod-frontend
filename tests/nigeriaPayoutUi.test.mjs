import test,{afterEach} from 'node:test';
import a from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import path from 'node:path';
const dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'http://localhost/',pretendToBeVisual:true});
for(const k of ['window','document','HTMLElement','Element','Node','MutationObserver','getComputedStyle'])globalThis[k]=dom.window[k];Object.defineProperty(globalThis,'navigator',{value:dom.window.navigator,configurable:true});globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const React=await import('react'),{render,screen,cleanup,fireEvent,waitFor}=await import('@testing-library/react'),{MemoryRouter}=await import('react-router-dom'),h=React.createElement;
const artifact=path.resolve('.test-artifacts/nigeria-payout.cjs');
await build({stdin:{contents:"export {NigeriaEarningsView} from './src/components/payouts/NigeriaEarnings.jsx';export {default as NigeriaPayouts} from './src/pages/operations/NigeriaPayouts.jsx';",resolveDir:process.cwd(),loader:'jsx'},outfile:artifact,bundle:true,platform:'node',format:'cjs',packages:'external',jsx:'automatic',define:{'import.meta.env.VITE_API_URL':JSON.stringify('http://localhost:3001/api')},plugins:[{name:'inert-auth',setup(b){b.onResolve({filter:/context\/temp$/},()=>({path:'auth',namespace:'fixture'}));b.onLoad({filter:/.*/,namespace:'fixture'},()=>({loader:'jsx',contents:"export function useAuth(){return {user:{token:'synthetic-payout-ui',roles:[globalThis.NG_PAYOUT_UI_ROLE]}};}"}));}}]});
const {NigeriaEarningsView,NigeriaPayouts}=createRequire(import.meta.url)(artifact),originalFetch=globalThis.fetch;afterEach(()=>{cleanup();globalThis.fetch=originalFetch;});
const fixture=()=>({totalMinor:1050000,heldMinor:105000,availableMinor:315000,reservedMinor:630000,paidMinor:0,outstandingLiabilityMinor:1050000,minimumPayoutMinor:300000,policyApproved:true,disbursementEnabled:false,nextScheduledDate:'2026-12-10',destination:{bankName:'Synthetic Bank',accountLast4:'1234',accountNameMasked:'S*** O***'},history:[{id:'synthetic',amountMinor:630000,state:'pending',bankReceiptState:'unconfirmed',bankName:'Synthetic Bank',accountLast4:'1234',reference:'synthetic-reference'}]});
test('Scholar page distinguishes held/available/reserved/paid, schedule, fees, masked destination and bank receipt',()=>{
 render(h(MemoryRouter,null,h(NigeriaEarningsView,{data:fixture(),onRefresh:()=>{},onReport:()=>{}})));a.match(document.body.textContent,/Held earnings/);a.match(document.body.textContent,/Available earnings/);a.match(document.body.textContent,/Reserved \/ pending/);a.match(document.body.textContent,/2026-12-10 \(Africa\/Lagos\)/);a.match(document.body.textContent,/not guaranteed bank receipt/);a.match(document.body.textContent,/without expiry/);a.match(document.body.textContent,/UniClips absorbs/);a.match(document.body.textContent,/disbursement is disabled/);a.match(document.body.textContent,/pending/);a.match(document.body.textContent,/unconfirmed/);a.equal(screen.queryByRole('button',{name:/withdraw|change bank/i}),null);
});
test('below-minimum, missing bank and financial/security holds explain required actions without a withdrawal request',()=>{
 render(h(MemoryRouter,null,h(NigeriaEarningsView,{data:{...fixture(),availableMinor:100000,reason:'NG_PAYOUT_BELOW_MINIMUM',destination:null,securityHold:true,financialHeldMinor:105000},onRefresh:()=>{},onReport:()=>{}})));a.match(document.body.textContent,/below the payout minimum/);a.match(document.body.textContent,/Register your payout bank details below/);a.match(document.body.textContent,/security hold blocks/);a.match(document.body.textContent,/no withdrawal request is needed/);a.match(document.body.textContent,/No automatic deduction from future earnings/);
});
test('unverified calendar and unapproved policy never promise a date or payout availability',()=>{
 render(h(MemoryRouter,null,h(NigeriaEarningsView,{data:{...fixture(),policyApproved:false,nextScheduledDate:null,reason:'NG_PAYOUT_CALENDAR_COVERAGE_REQUIRED'},onRefresh:()=>{},onReport:()=>{}})));a.match(document.body.textContent,/awaits approval/);a.match(document.body.textContent,/verified Nigerian holiday calendar/);a.match(document.body.textContent,/Awaiting verified calendar coverage/);
});
test('security concern submits full explanation to hold workflow; no account replacement details are requested',()=>{
 let note;render(h(MemoryRouter,null,h(NigeriaEarningsView,{data:fixture(),onRefresh:()=>{},onReport:n=>{note=n;}})));fireEvent.change(screen.getByLabelText('Your explanation'),{target:{value:'Synthetic unauthorized payout concern'}});
 const original=globalThis.FormData;globalThis.FormData=dom.window.FormData;try{fireEvent.submit(screen.getByRole('button',{name:'Report and block new payouts'}).closest('form'));}finally{globalThis.FormData=original;}a.equal(note,'Synthetic unauthorized payout concern');a.equal(screen.queryByLabelText('New account number'),null);
});
function adminFixture(role){
 globalThis.NG_PAYOUT_UI_ROLE=role;const calls=[],p={id:'11111111-1111-4111-8111-111111111111',scholarId:50,amountMinor:315000,bankName:'Synthetic Bank',accountLast4:'1234',state:'proposed',version:1,reference:'synthetic-batch-reference',scheduledDate:'2026-12-10'};
 globalThis.fetch=async(url,o={})=>{a.equal(new URL(url).origin,'http://localhost:3001');const pathname=new URL(url).pathname,body=o.body?JSON.parse(o.body):null;calls.push({pathname,body});let data;
  if(pathname==='/api/nigeria-payouts/staff')data={payouts:[p]};else if(pathname==='/api/nigeria-payouts/staff/50')data={...fixture(),eligible:true,disbursementEnabled:true,history:[p],allocations:[]};else if(pathname.endsWith('/reauthenticate'))data={proof:'synthetic-single-action-proof'};else if(pathname.endsWith('/authorize'))data={state:'reserved'};else throw Error('Unexpected inert path');return {ok:true,json:async()=>data};};
 render(h(MemoryRouter,null,h(NigeriaPayouts)));return {calls,p};
}
test('Admin reviews automatically prepared batches without gaining SuperAdmin authorization controls',async()=>{
 const {calls}=adminFixture('Admin');fireEvent.click(await screen.findByRole('button',{name:'Open Scholar ledger'}));await screen.findByText(/Total:/);a.equal(screen.queryByRole('button',{name:'Review authorization'}),null);a.equal(calls.filter(c=>c.body).length,0);
});
test('SuperAdmin reviews exact amount and destination then authenticates once for that specific authorization',async()=>{
 const {calls,p}=adminFixture('SuperAdmin');fireEvent.click(await screen.findByRole('button',{name:'Open Scholar ledger'}));fireEvent.click(await screen.findByRole('button',{name:'Review authorization'}));
 fireEvent.change(screen.getByLabelText('Current password'),{target:{value:'synthetic-password'}});fireEvent.change(screen.getByLabelText('Authenticator or recovery code'),{target:{value:'123456'}});fireEvent.change(screen.getByLabelText('Type '+`PAYOUT ${p.id} 315000 NGN 1234`),{target:{value:`PAYOUT ${p.id} 315000 NGN 1234`}});fireEvent.click(screen.getByRole('button',{name:'Confirm privileged payout action'}));
 await waitFor(()=>a.equal(calls.filter(c=>c.body).length,2));const writes=calls.filter(c=>c.body);a.equal(writes[0].body.action,'authorize');a.equal(writes[0].body.input.payoutId,p.id);a.equal(writes[1].pathname,'/api/nigeria-payouts/authorize');a.equal(writes[1].body.input.confirmation,`PAYOUT ${p.id} 315000 NGN 1234`);a.equal(writes[1].body.proof,'synthetic-single-action-proof');
});
