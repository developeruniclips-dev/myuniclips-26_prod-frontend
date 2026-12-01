import {useEffect,useState} from 'react';
import {useAuth} from '../../context/temp';
import {useApi} from '../../pages/operations/common';
import NigeriaPayoutDetails from './NigeriaPayoutDetails';
export default function NigeriaBankChange({supportCaseId,userId}){
 const api=useApi(),{user}=useAuth(),[data,setData]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>{let active=true;api('/nigeria-finance/bank-change/support/'+supportCaseId).then(x=>{if(active)setData(x);}).catch(()=>{});return()=>{active=false;};},[api,supportCaseId]);
 if(!data?.enabled)return null;const own=Number(user?.id)===Number(userId),change=data.change;
 async function act(fn){if(busy)return;setBusy(true);setError('');try{await fn();setData(await api('/nigeria-finance/bank-change/support/'+supportCaseId));}catch(e){setError(e.message);}finally{setBusy(false);}}
 return <section className="ops-inset"><h3>Support-led payout bank security</h3><p>Keep your full explanation in this support case. Do not include full bank details here. A replacement needs staff review, a waiting period of at least two Nigerian working days and SuperAdmin authorization. Approval only permits fresh verification; it does not replace an account.</p>{error&&<p role="alert">{error}</p>}
  {!change?<form onSubmit={e=>{e.preventDefault();const reason=new FormData(e.currentTarget).get('reason');act(()=>api('/nigeria-finance/bank-change/request','POST',{supportCaseId,requestKey:crypto.randomUUID(),reason}));}}><label>Request context<textarea name="reason" required minLength={8} maxLength={4000}/></label><button disabled={busy}>Request staff bank-replacement review</button></form>:<><p>Security case {change.case_id} · {change.state}. Earliest retained review date: {new Date(change.not_before).toLocaleString('en-GB',{timeZone:'Africa/Lagos'})} Africa/Lagos.</p>
   {own&&change.state==='authorized'&&<NigeriaPayoutDetails token={user.token} replacementCaseId={change.case_id}/>}
   {own&&<form onSubmit={e=>{e.preventDefault();const reason=new FormData(e.currentTarget).get('reason');act(()=>api('/nigeria-finance/bank-change/report','POST',{caseId:change.case_id,reason}));}}><label>Report an unauthorized request or change<textarea name="reason" required minLength={8} maxLength={4000}/></label><button disabled={busy}>Block replacement and new payout submissions</button></form>}
  </>}
 </section>;
}
