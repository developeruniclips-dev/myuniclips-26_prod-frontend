import {EarningsCards,NextPayout} from './EarningsSummary';
import {humanDate} from '../../utils/studentPresentation.mjs';
import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {formatMoney} from '../../utils/paymentStatus.mjs';
const money=n=>Number.isSafeInteger(n)?formatMoney(n/100,'NGN'):'Pending verification';
export function NigeriaEarningsView({data,ledger,error,onRefresh,onReport,onMore,busy}){
 return <section className="bank-panel" aria-labelledby="ng-earnings-title"><h3 id="ng-earnings-title">Nigerian earnings and payouts</h3>
 <EarningsCards currency="NGN" cards={[
 ['Total Earnings',ledger?.totalEarningsMinor,'Lifetime earnings'],
 ['This Year',ledger?.thisYearMinor,ledger?.year?`${ledger.year}`:null],
 ['Current Period',ledger?.currentPeriodMinor,ledger?.periodFrom?`${humanDate(ledger.periodFrom)} – ${humanDate(ledger.periodThrough)}`:null],
 ['Unpaid Earnings',ledger?.unpaidEarningsMinor,'Includes held earnings and pending payouts'],
 ['Total Paid',ledger?.totalPaidMinor,'Successfully paid earnings; bank receipt is shown in history'],
 ['Held Earnings',ledger?.heldEarningsMinor,'Awaiting maturity or financial review'],
 ['Available Unpaid Earnings',ledger?.availableUnpaidMinor,'Released earnings available for payout review']
 ]}/>
 {!ledger&&<p role="status">Earnings are pending verification. Your recorded earnings are retained.</p>}
 <NextPayout currency="NGN" forecast={data?.forecast} verifiedScheduledDate={data?.nextScheduledDate} scheduleMode={data?.scheduleMode}/>
 <p className="earnings-policy">Earnings from 1–15 are scheduled for the 25th; 16–month end for the following 10th, after the ten-day holding period. No UniClips minimum payout. UniClips pays applicable transfer fees.</p>
 {error&&<p role="alert">{error} <button type="button" className="btn btn-link" disabled={busy} onClick={onRefresh}>Try again</button></p>}
 {!data?<p>Payout status and history are pending verification.</p>:<>
 {!data.policyApproved&&<p>Payouts are pending policy approval.</p>}
 {data.disbursementEnabled===false&&<p>Nigerian payouts are not currently enabled. Recorded earnings remain payable under the applicable policy.</p>}
 {data.securityHold&&<p role="alert">A security hold blocks payouts. Contact Support.</p>}
 {(data.reviewRequired||data.financialHeldMinor>0)&&<p role="alert">Some earnings are restricted pending financial review and cannot be paid out.</p>}
 {data.reservedMinor>0&&<p>{money(data.reservedMinor)} is reserved for pending payouts; uncertain outcomes require review before another attempt.</p>}
 {data.scheduleMode!=='fixed-calendar-days-v1'&&data.schedulingWarning&&<p role="status">The future working-day payout date is awaiting calendar verification. Available overdue earnings can still be reviewed for manual payout by UniClips.</p>}
 {data.feeReason&&<p role="status">Transfer charges require verification before a payout can proceed. Your recorded earnings are retained.</p>}

 {data.scheduleMode!=='fixed-calendar-days-v1'&&data.reason==='NG_PAYOUT_CALENDAR_COVERAGE_REQUIRED'&&<p>Payout scheduling requires a verified Nigerian holiday calendar.</p>}
 {data.reason==='NG_PAYOUT_PROVIDER_MINIMUM'&&<p>The eligible amount is below the payment provider’s transfer limit and remains payable.</p>}
 {!data.destination&&<p>Register your payout bank details below when you are ready to receive eligible earnings. Bank registration remains optional for teaching.</p>}
 <h4>Payout history</h4>{data.history?.length?<div className="scholar-table-wrap"><table className="table"><thead><tr><th>Recorded date</th><th>Amount</th><th>Payout status</th><th>Scholar payout reference</th></tr></thead><tbody>{data.history.map(p=><tr key={p.id}><td>{humanDate(p.updatedAt||p.createdAt)}</td><td>{money(p.amountMinor)}</td><td>{p.state}{p.bankReceiptState==='confirmed'?' · Bank receipt confirmed':''}</td><td className="scholar-reference">{p.reference}</td></tr>)}</tbody></table></div>:<p>No Nigerian payouts recorded.</p>}
 {data.historyHasMore&&<button type="button" disabled={busy} onClick={onMore}>Load older Nigerian payouts</button>}
 </>}
 <details><summary>Report an unauthorized bank change or payout concern</summary><p>This blocks new payout submissions for review. <Link to="/support">Contact Support</Link> with your full explanation.</p><form onSubmit={e=>{e.preventDefault();onReport(new FormData(e.currentTarget).get('note'));}}><label>Your explanation<textarea name="note" required minLength={8} maxLength={1000}/></label><button disabled={busy}>Report and block new payouts</button></form></details>
 </section>;
}
export default function NigeriaEarnings({token,ledger}){
 const [data,setData]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 async function api(path,body){const r=await fetch(`${import.meta.env.VITE_API_URL||'http://localhost:3001/api'}/nigeria-payouts${path}`,{method:body?'POST':'GET',headers:{Authorization:`Bearer ${token}`,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});const v=await r.json();if(!r.ok)throw Error(v.message||'Payout information is unavailable.');return v;}
 useEffect(()=>{let current=true;api('/summary').then(v=>{if(current)setData(v);}).catch(e=>{if(current)setError(e.message);});return()=>{current=false;};},[token]);
 async function act(work){if(busy)return;setBusy(true);setError('');try{await work();setData(await api('/summary'));}catch(e){setError(e.message);}finally{setBusy(false);}}
 async function more(){if(busy)return;setBusy(true);setError('');try{const page=await api('/history?before='+encodeURIComponent(data.historyBefore));setData({...data,...page,history:[...data.history,...page.history]});}catch(e){setError(e.message);}finally{setBusy(false);}}
 return <NigeriaEarningsView ledger={ledger} data={data} error={error} busy={busy} onRefresh={()=>act(async()=>{})} onMore={more} onReport={note=>act(()=>api('/security-report',{note}))}/>;
}
