import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {formatMoney} from '../../utils/paymentStatus.mjs';
const money=n=>Number.isSafeInteger(n)?formatMoney(n/100,'NGN'):'Unavailable';
export function NigeriaEarningsView({data,error,onRefresh,onReport,onMore,busy}){
 return <section className="bank-panel" aria-labelledby="ng-earnings-title"><h3 id="ng-earnings-title">Nigerian earnings and payouts</h3>
  <p>Eligible Scholars are included automatically; no withdrawal request is needed. SuperAdmin authorization is required before Paystack disbursement. Bank registration is required only before payout.</p>
  {error&&<p role="alert">{error}</p>}
  {!data?<p>Nigerian payout balances are unavailable. Your recorded earnings are retained.</p>:<>
   <div className="scholar-metrics">{[['Total verified earnings',data.totalMinor],['Held earnings',data.heldMinor],['Available for payout review',data.availableMinor],['Reserved / pending payouts',data.reservedMinor],['Provider-confirmed paid',data.paidMinor],['Outstanding liabilities',data.outstandingLiabilityMinor]].map(([label,n])=><div className="scholar-metric" key={label}><span>{label}</span><strong>{money(n)}</strong></div>)}</div>
   {!data.policyApproved&&<p>Payout policy awaits approval. New payout release and disbursement are disabled.</p>}
   {data.policyApproved&&data.disbursementEnabled===false&&<p>Production disbursement is disabled pending separate acceptance and authorization. Earnings continue to be recorded.</p>}
   <dl className="scholar-metrics">{[['Total verified earnings',data.totalMinor],['Held earnings',data.heldMinor],['Available earnings',data.availableMinor],['Reserved / pending payouts',data.reservedMinor],['Provider-confirmed paid',data.paidMinor],['Outstanding liability',data.outstandingLiabilityMinor]].map(([label,value])=><div className="scholar-metric" key={label}><dt>{label}</dt><dd>{money(value)}</dd></div>)}</dl>
   <p>Minimum payout: {money(data.minimumPayoutMinor)}. Smaller balances carry forward without expiry. UniClips absorbs payout transfer fees.</p>
   <p>Next scheduled cycle: {data.nextScheduledDate||'Awaiting verified calendar coverage'} (Africa/Lagos). Scheduled dates are not guaranteed bank receipt dates. Earnings must meet the cycle, holding period and threshold.</p>
   {data.reason==='NG_PAYOUT_BELOW_MINIMUM'&&<p>Your available balance is below the payout minimum and will carry forward.</p>}
   {data.reason==='NG_PAYOUT_CALENDAR_COVERAGE_REQUIRED'&&<p>Payout scheduling awaits an updated verified Nigerian holiday calendar.</p>}
   {data.reason==='NG_PAYOUT_FEE_SCHEDULE_REVIEW_REQUIRED'&&<p>UniClips must verify the current transfer charges before disbursement. Your earnings are retained.</p>}
   {data.financialHeldMinor>0&&<p>{money(data.financialHeldMinor)} is held for transaction review. No automatic deduction from future earnings is made for legitimate refunds after payout.</p>}
   {data.securityHold&&<p role="alert">A security hold blocks new payouts. Contact support; no account can be replaced here.</p>}
   {data.reviewRequired&&<p role="alert">Some earnings require financial review and are not available for payout.</p>}
   {!data.destination?<p>Register your payout bank details below before receiving a payout. This does not affect teaching, sales or held earnings.</p>:<p>Registered destination: {data.destination.bankName}, account ending {data.destination.accountLast4}, {data.destination.accountNameMasked}.</p>}
   <h4>Payout history</h4><p>Provider-confirmed success does not establish bank receipt. Failed and reversed transfers retain their history and restore the unpaid liability.</p>
   {data.history?.length?<div className="scholar-table-wrap"><table className="table"><thead><tr><th>Amount</th><th>Transfer status</th><th>Bank receipt</th><th>Destination</th><th>Reference</th></tr></thead><tbody>{data.history.map(p=><tr key={p.id}><td>{money(p.amountMinor)}</td><td>{p.state}</td><td>{p.bankReceiptState}</td><td>{p.bankName} …{p.accountLast4}</td><td className="scholar-reference">{p.reference}</td></tr>)}</tbody></table></div>:<p>No Nigerian payouts recorded.</p>}
   {data.historyHasMore&&<button type="button" disabled={busy} onClick={onMore}>Load older Nigerian payouts</button>}
  </>}
  <button type="button" disabled={busy} onClick={onRefresh}>Refresh Nigerian payouts</button>
  <details><summary>Report an unauthorized bank change or payout concern</summary><p>This immediately blocks new Nigerian payout submissions and notifies your account email. Already submitted transfers require tracing. <Link to="/support">Contact support</Link> with your full explanation.</p><form onSubmit={e=>{e.preventDefault();onReport(new FormData(e.currentTarget).get('note'));}}><label>Your explanation<textarea name="note" required minLength={8} maxLength={1000}/></label><button disabled={busy}>Report and block new payouts</button></form></details>
 </section>;
}
export default function NigeriaEarnings({token}){
 const [data,setData]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 async function api(path,body){const r=await fetch(`${import.meta.env.VITE_API_URL||'http://localhost:3001/api'}/nigeria-payouts${path}`,{method:body?'POST':'GET',headers:{Authorization:`Bearer ${token}`,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});const v=await r.json();if(!r.ok)throw Error(v.message||'Payout information is unavailable.');return v;}
 useEffect(()=>{let current=true;api('/summary').then(v=>{if(current)setData(v);}).catch(e=>{if(current)setError(e.message);});return()=>{current=false;};},[token]);
 async function act(work){if(busy)return;setBusy(true);setError('');try{await work();setData(await api('/summary'));}catch(e){setError(e.message);}finally{setBusy(false);}}
 async function more(){if(busy)return;setBusy(true);setError('');try{const page=await api('/history?before='+encodeURIComponent(data.historyBefore));setData({...data,...page,history:[...data.history,...page.history]});}catch(e){setError(e.message);}finally{setBusy(false);}}
 return <NigeriaEarningsView data={data} error={error} busy={busy} onRefresh={()=>act(async()=>{})} onMore={more} onReport={note=>act(()=>api('/security-report',{note}))}/>;
}
