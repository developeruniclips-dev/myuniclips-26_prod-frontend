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
const fixture=()=>({totalMinor:1050000,heldMinor:105000,availableMinor:315000,reservedMinor:630000,paidMinor:0,outstandingLiabilityMinor:1050000,minimumPayoutMinor:0,policyApproved:true,disbursementEnabled:false,nextScheduledDate:'2026-12-10',destination:{bankName:'Synthetic Bank',accountLast4:'1234',accountNameMasked:'S*** O***'},history:[{id:'synthetic',amountMinor:630000,state:'pending',bankReceiptState:'unconfirmed',bankName:'Synthetic Bank',accountLast4:'1234',reference:'synthetic-reference'}]});
const ledger={totalEarningsMinor:1050000,thisMonthMinor:1050000,holdingAmountMinor:105000,pendingBalanceMinor:945000,pendingIsAvailable:false};

test('paid and protected positions remain distinct and unknown fields are never shown as zero',()=>{
 const v={totalEarningsMinor:210000,unpaidEarningsMinor:105000,totalPaidMinor:105000,heldEarningsMinor:105000,availableUnpaidMinor:0};render(h(MemoryRouter,null,h(NigeriaEarningsView,{ledger:v,data:{...fixture(),reservedMinor:0,financialHeldMinor:105000,paidMinor:105000},onReport:()=>{}})));
 for(const [label,amount]of [['Total Paid','1,050.00'],['Held Earnings','1,050.00'],['Available Unpaid Earnings','0.00']]){const card=screen.getByText(label).closest('.scholar-metric');a.match(card.textContent,new RegExp(amount.replace('.','\\.')));}
 a.match(document.body.textContent,/Bank receipt|bank receipt/);a.match(document.body.textContent,/restricted pending financial review/);a.doesNotMatch(document.body.textContent,/EUR|Stripe/);cleanup();render(h(MemoryRouter,null,h(NigeriaEarningsView,{ledger:{totalEarningsMinor:210000},onReport:()=>{}})));a.match(screen.getByText('Total Paid').closest('.scholar-metric').textContent,/Pending verification/);
});
test('Scholar four-card ledger retains reservation, disabled-service and payout-reference distinctions',()=>{
 render(h(MemoryRouter,null,h(NigeriaEarningsView,{ledger,data:fixture(),onReport:()=>{}})));for(const label of ['Total Earnings','This Year','Current Period','Unpaid Earnings'])a(screen.getByText(label));a.match(document.body.textContent,/Nominal schedule date/);a.match(document.body.textContent,/not currently enabled/);a.match(document.body.textContent,/reserved for pending payouts/);a.match(document.body.textContent,/synthetic-reference/);a.equal(screen.queryByRole('button',{name:/withdraw|change bank|refresh/i}),null);
});
test('provider-restricted, missing bank and financial/security holds remain explicit without a payout request',()=>{
 render(h(MemoryRouter,null,h(NigeriaEarningsView,{ledger,data:{...fixture(),availableMinor:4999,reason:'NG_PAYOUT_PROVIDER_MINIMUM',destination:null,securityHold:true,financialHeldMinor:105000},onReport:()=>{}})));a.match(document.body.textContent,/below the payment provider/);a.match(document.body.textContent,/Register your payout bank details below/);a.match(document.body.textContent,/security hold blocks/);a.match(document.body.textContent,/restricted pending financial review/);a.doesNotMatch(document.body.textContent,/threshold-only carry-forward|₦3,000/);
});
test('unverified calendar and unapproved policy never promise a date or payout availability',()=>{
 render(h(MemoryRouter,null,h(NigeriaEarningsView,{ledger,data:{...fixture(),policyApproved:false,nextScheduledDate:null,reason:'NG_PAYOUT_CALENDAR_COVERAGE_REQUIRED'},onReport:()=>{}})));a.match(document.body.textContent,/pending policy approval/);a.match(document.body.textContent,/verified Nigerian holiday calendar/);a.match(document.body.textContent,/Nominal schedule date/);
});

test('security concern submits full explanation to hold workflow; no account replacement details are requested',()=>{
 let note;render(h(MemoryRouter,null,h(NigeriaEarningsView,{data:fixture(),onRefresh:()=>{},onReport:n=>{note=n;}})));fireEvent.change(screen.getByLabelText('Your explanation'),{target:{value:'Synthetic unauthorized payout concern'}});
 const original=globalThis.FormData;globalThis.FormData=dom.window.FormData;try{fireEvent.submit(screen.getByRole('button',{name:'Report and block new payouts'}).closest('form'));}finally{globalThis.FormData=original;}a.equal(note,'Synthetic unauthorized payout concern');a.equal(screen.queryByLabelText('New account number'),null);
});
function adminFixture(role,patch={},payoutPatch={}){
 globalThis.NG_PAYOUT_UI_ROLE=role;const calls=[],p={id:'11111111-1111-4111-8111-111111111111',scholarId:50,amountMinor:315000,bankName:'Synthetic Bank',accountLast4:'1234',state:'proposed',version:1,reference:'synthetic-batch-reference',scheduledDate:'2026-12-10'};
 Object.assign(p,payoutPatch);
 globalThis.fetch=async(url,o={})=>{a.equal(new URL(url).origin,'http://localhost:3001');const pathname=new URL(url).pathname,body=o.body?JSON.parse(o.body):null;calls.push({pathname,body});let data;
  if(pathname==='/api/nigeria-finance/report')data={outstandingLiabilityMinor:210000,heldLiabilityMinor:105000,availableLiabilityMinor:105000,reservedLiabilityMinor:0,paidSalePrincipalMinor:0};else if(pathname==='/api/operations/people')data={rows:[{id:50,fname:'Synthetic',lname:'Scholar'}],total:1};else if(pathname==='/api/nigeria-finance/funding-readback')data={availableMinor:300000,observedAt:'2026-12-30T12:00:00Z'};else if(pathname==='/api/nigeria-payouts/staff')data={payouts:[p]};else if(pathname==='/api/nigeria-payouts/staff/50')data={...fixture(),eligible:true,disbursementEnabled:true,history:[p],allocations:[],...patch};else if(pathname.endsWith('/reauthenticate'))data={proof:'synthetic-single-action-proof'};else if(pathname.endsWith('/authorize'))data={state:'reserved'};else if(pathname.endsWith('/propose'))data={id:body.requestKey,state:'proposed'};else throw Error('Unexpected inert path');return {ok:true,json:async()=>data};};
 render(h(MemoryRouter,null,h(NigeriaPayouts)));return {calls,p};
}

test('reconciled recovery earnings explicitly require owner release without making them available',async()=>{
 const {calls}=adminFixture('SuperAdmin',{availableMinor:0,eligible:false,reason:'NG_PAYOUT_NO_AVAILABLE_EARNINGS',allocations:[{orderId:'synthetic-reconciled',earnedMinor:105000,releasedMinor:0,financialHold:false,manualRecoveryReleaseRequired:true}]});
 fireEvent.click(await screen.findByRole('button',{name:'Open Scholar ledger'}));await screen.findByText(/Original settlement reconciled/);a(screen.getByRole('button',{name:'Review release from held earnings'}));a.equal(screen.queryByRole('button',{name:'Create payout proposal'}),null);a.equal(calls.filter(c=>c.body).length,0);
});
test('Admin reviews automatically prepared batches without gaining SuperAdmin authorization controls',async()=>{
 const {calls}=adminFixture('Admin');fireEvent.click(await screen.findByRole('button',{name:'Open Scholar ledger'}));await screen.findByText(/Total:/);a.equal(screen.queryByRole('button',{name:'Review authorization'}),null);a.equal(calls.filter(c=>c.body).length,0);
});
test('name search and explicit funding readback show only supplied verified balances',async()=>{
 const {calls}=adminFixture('SuperAdmin');await screen.findByText('Financial overview · Nigeria');a.match(document.body.textContent,/Not verified/);a.equal(calls.filter(c=>c.body).length,0);
 fireEvent.change(screen.getByLabelText('Scholar name or ID'),{target:{value:'Synthetic'}});fireEvent.submit(screen.getByRole('button',{name:'Find Scholar'}).closest('form'));fireEvent.click(await screen.findByRole('button',{name:'Synthetic Scholar · #50'}));await screen.findByRole('button',{name:'Create payout proposal'});
 a(calls.some(c=>c.pathname==='/api/operations/people'));fireEvent.click(screen.getByRole('button',{name:'Read current Paystack transfer balance'}));await waitFor(()=>a.equal(calls.filter(c=>c.pathname.endsWith('/funding-readback')).length,1));await waitFor(()=>a.match(document.body.textContent,/₦3,000.00/));a.match(document.body.textContent,/not a business bank balance/);
});
test('overdue principal and coverage remain separate from the readable confirmation principal',async()=>{
 adminFixture('SuperAdmin',{overdueAvailableMinor:105000,oldestAvailableScheduledDate:'2026-12-28',calendarCoverageThrough:'2026-12-31',feesVerifiedThrough:'2026-12-31'});fireEvent.click(await screen.findByRole('button',{name:'Open Scholar ledger'}));await screen.findByText(/Overdue available earnings/);a.match(document.body.textContent,/Scheduled from 2026-12-28/);fireEvent.click(screen.getByRole('button',{name:'Review authorization'}));a.equal(document.querySelector('pre'),null);a.match(document.body.textContent,/to Scholar #50/);a.match(document.body.textContent,/Synthetic Bank ending 1234/);a(screen.getByText('Review authorize'));
});
test('future calendar warning permits a fresh 105000 kobo proposal while cancellation history remains visible',async()=>{
 const {calls}=adminFixture('SuperAdmin',{availableMinor:105000,schedulingWarning:'NG_PAYOUT_CALENDAR_COVERAGE_REQUIRED',reason:null},{state:'cancelled'});
 fireEvent.click(await screen.findByRole('button',{name:'Open Scholar ledger'}));const button=await screen.findByRole('button',{name:'Create payout proposal'});a.match(document.body.textContent,/Current payout eligibility is checked separately/);a.match(document.body.textContent,/Cancelled record retained/);
 fireEvent.change(screen.getByLabelText('Proposed payout (NGN)'),{target:{value:'1050.00'}});const original=globalThis.FormData;globalThis.FormData=dom.window.FormData;try{fireEvent.submit(button.closest('form'));}finally{globalThis.FormData=original;}
 await waitFor(()=>a.equal(calls.filter(c=>c.pathname.endsWith('/propose')).length,1));const body=calls.find(c=>c.pathname.endsWith('/propose')).body;a.equal(body.amountMinor,105000);a.equal(body.scholarId,50);a.match(body.requestKey,/^[a-f0-9-]{36}$/);
});
test('fee blockers, protected release and stale authorization have visible explanations',async()=>{
 adminFixture('SuperAdmin',{eligible:false,reason:'NG_PAYOUT_FEE_SCHEDULE_REVIEW_REQUIRED',allocations:[{orderId:'protected',earnedMinor:105000,releasedMinor:0,financialHold:true}]},{authorizationUnavailableReason:'NG_PAYOUT_STATE_CHANGED'});
 fireEvent.click(await screen.findByRole('button',{name:'Open Scholar ledger'}));await screen.findByText(/Create payout proposal unavailable/);a.match(document.body.textContent,/NG_PAYOUT_FEE_SCHEDULE_REVIEW_REQUIRED/);a.match(document.body.textContent,/Authorization unavailable: NG_PAYOUT_STATE_CHANGED/);a.match(document.body.textContent,/Protected or financially held allocations cannot be released/);
 a.equal(screen.queryByRole('button',{name:'Create payout proposal'}),null);a.equal(screen.queryByRole('button',{name:'Review authorization'}),null);a.equal(screen.queryByRole('button',{name:'Review release from held earnings'}),null);a(screen.getByRole('button',{name:'Review cancellation'}));
});
test('SuperAdmin reviews exact amount and destination then authenticates once for that specific authorization',async()=>{
 const {calls,p}=adminFixture('SuperAdmin');fireEvent.click(await screen.findByRole('button',{name:'Open Scholar ledger'}));fireEvent.click(await screen.findByRole('button',{name:'Review authorization'}));
 fireEvent.change(screen.getByLabelText('Current password'),{target:{value:'synthetic-password'}});fireEvent.change(screen.getByLabelText('Authenticator or recovery code'),{target:{value:'123456'}});fireEvent.change(screen.getByLabelText('Type '+`PAYOUT ${p.id} 315000 NGN 1234`),{target:{value:`PAYOUT ${p.id} 315000 NGN 1234`}});fireEvent.click(screen.getByRole('button',{name:'Confirm privileged payout action'}));
 await waitFor(()=>a.equal(calls.filter(c=>c.body).length,2));const writes=calls.filter(c=>c.body);a.equal(writes[0].body.action,'authorize');a.equal(writes[0].body.input.payoutId,p.id);a.equal(writes[1].pathname,'/api/nigeria-payouts/authorize');a.equal(writes[1].body.input.confirmation,`PAYOUT ${p.id} 315000 NGN 1234`);a.equal(writes[1].body.proof,'synthetic-single-action-proof');
});
test('active permanent Nigerian policy shows exact dates and fee review without obsolete calendar messaging',async()=>{render(h(MemoryRouter,null,h(NigeriaEarningsView,{ledger,data:{...fixture(),scheduleMode:'fixed-calendar-days-v1',nextScheduledDate:'2027-01-10',schedulingWarning:'NG_PAYOUT_CALENDAR_COVERAGE_REQUIRED',reason:null},onReport:()=>{}})));a(screen.getByText('Next scheduled payout date'));a(screen.getByText('10 January 2027'));a.match(document.body.textContent,/including weekends and public holidays/);a.doesNotMatch(document.body.textContent,/working.day|holiday calendar|calendar verification/);cleanup();adminFixture('SuperAdmin',{scheduleMode:'fixed-calendar-days-v1',calendarCoverageThrough:null,feesVerifiedThrough:'2027-06-30',today:'2027-01-10'});fireEvent.click(await screen.findByRole('button',{name:'Open Scholar ledger'}));await screen.findByText(/Permanent Nigerian schedule/);a.match(document.body.textContent,/Provider fees/);a.doesNotMatch(document.body.textContent,/Calendar:|Calendar coverage through/);});
