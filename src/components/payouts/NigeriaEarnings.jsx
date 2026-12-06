import {EarningsCards,NextPayout} from './EarningsSummary';
import {humanDate} from '../../utils/studentPresentation.mjs';
import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {formatMoney} from '../../utils/paymentStatus.mjs';
const money=n=>Number.isSafeInteger(n)?formatMoney(n/100,'NGN'):'Unavailable';
export function NigeriaEarningsView({data,ledger,error,onRefresh,onReport,onMore,busy}){
 return <section className="bank-panel" aria-labelledby="ng-earnings-title"><h3 id="ng-earnings-title">Nigerian earnings and payouts</h3>
 <EarningsCards currency="NGN" cards={[
 ['Total Earnings',ledger?.totalEarningsMinor,'Lifetime recognized earnings'],
 ['This Year',ledger?.thisYearMinor,ledger?.year?`${ledger.year} · Africa/Lagos`:null],
 ['Current Period',ledger?.currentPeriodMinor,ledger?.periodFrom?`${humanDate(ledger.periodFrom)} – ${humanDate(ledger.periodThrough)}`:null],
 ['Carried Forward',ledger?.carriedForwardMinor,'Prior below-threshold cycles only']
 ]}/>
 {!ledger&&<p role="status">Earnings balances are unavailable. Your recorded earnings are retained.</p>}
 {ledger?.carriedForwardMinor==null&&<p className="earnings-policy">Historical threshold-only carry-forward cannot yet be distinguished reliably from other outstanding earnings.</p>}
 <NextPayout currency="NGN" forecast={data?.forecast} verifiedScheduledDate={data?.nextScheduledDate}/>
 <p className="earnings-policy">Earnings from 1–15 are scheduled for the 25th; 16–month end for the following 10th, adjusted to a Nigerian working day. The ten-calendar-day holding period is separate from the earning period. Ordinary minimum: ₦3,000; smaller eligible balances carry forward. Eligible final settlement on permanent account closure remains subject to verification and restrictions.</p>
 {error&&<p role="alert">{error} <button type="button" className="btn btn-link" disabled={busy} onClick={onRefresh}>Try again</button></p>}
 {!data?<p>Payout status and history are currently unavailable.</p>:<>
 {!data.policyApproved&&<p>Payouts are unavailable while the payout policy awaits approval.</p>}
 {data.disbursementEnabled===false&&<p>Nigerian payouts are not currently enabled. Recorded earnings remain payable under the applicable policy.</p>}
 {data.securityHold&&<p role="alert">A security hold blocks payouts. Contact Support.</p>}
 {(data.reviewRequired||data.financialHeldMinor>0)&&<p role="alert">Some earnings are restricted pending financial review and cannot be paid out.</p>}
 {data.reservedMinor>0&&<p>{money(data.reservedMinor)} is reserved for pending payouts; uncertain outcomes require review before another attempt.</p>}

 {data.reason==='NG_PAYOUT_CALENDAR_COVERAGE_REQUIRED'&&<p>Payout scheduling requires a verified Nigerian holiday calendar.</p>}
 {data.reason==='NG_PAYOUT_BELOW_MINIMUM'&&<p>Your eligible balance is below the ordinary payout minimum and carries forward.</p>}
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
