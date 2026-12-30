import {useEffect,useState} from 'react';
import {useApi} from './common';
import {FinancialCards} from './FinancialComponents';
export default function FinancialOverview({revision=0}){
 const api=useApi(),[report,setReport]=useState(null),[funding,setFunding]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 async function load(){setBusy(true);setError('');try{setReport(await api('/nigeria-finance/report'));}catch(e){setError(e.message);}finally{setBusy(false);}}
 useEffect(()=>{let active=true;setBusy(true);setError('');api('/nigeria-finance/report').then(r=>{if(active)setReport(r);}).catch(e=>{if(active){setReport(null);setError(e.message);}}).finally(()=>{if(active)setBusy(false);});return()=>{active=false;};},[api,revision]);
 return <section aria-label="Nigerian financial overview"><div className="ops-section-heading"><div><h4>Financial overview · Nigeria</h4><p>Current positions from the Nigerian reconciliation ledger. These figures do not establish business bank funds or distributable profit.</p></div><button disabled={busy} onClick={load}>Refresh financial overview</button></div>
 <button disabled={busy} onClick={async()=>{setBusy(true);setError('');try{setFunding(await api('/nigeria-finance/funding-readback','POST',{}));}catch(e){setError(e.message);}finally{setBusy(false);}}}>Read current Paystack transfer balance</button>
 <FinancialCards items={[["Paystack transfer balance",funding?.availableMinor,funding?'Observed '+new Date(funding.observedAt).toLocaleString()+'. This is not a business bank balance.':'Use the balance readback button to verify current provider funds.']]}/>
 {busy&&<p role="status">Loading Nigerian financial summary…</p>}{error&&<p role="alert">Financial summary unavailable: {error} Open the reconciliation report with a narrower date range if the reporting capacity is exceeded.</p>}
 {report&&<FinancialCards items={[
  ['Outstanding Scholar liabilities',report.outstandingLiabilityMinor,'All Nigerian sales in the reconciliation report.'],['Held earnings',report.heldLiabilityMinor,'Maturity and financial restrictions are retained.'],['Available earnings',report.availableLiabilityMinor,'Released and unreserved; eligibility is checked per Scholar.'],['Pending transfers / reservations',report.reservedLiabilityMinor,'Current reserved principal, including uncertain outcomes.'],['Completed payouts · provider paid',report.paidSalePrincipalMinor,'Verified provider-paid principal; independent bank receipt is separate.']
 ]}/>}
 </section>;
}
