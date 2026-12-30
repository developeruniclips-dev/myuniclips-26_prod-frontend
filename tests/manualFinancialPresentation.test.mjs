import test from 'node:test';
import a from 'node:assert/strict';
import {currencyToMinor,minorToCurrency,payoutStates,coverageMessage} from '../src/pages/operations/financialPresentation.mjs';
test('normal currency inputs preserve exact integer minor units without floating point multiplication',()=>{
 for(const [text,expected]of [['1050',105000],['1050.00',105000],['0.01',1],['0.29',29],['12.3',1230],['90071992547409.91',Number.MAX_SAFE_INTEGER]]){a.equal(currencyToMinor(text),expected);a.equal(currencyToMinor(minorToCurrency(expected)),expected);}
 a.equal(currencyToMinor('0.00',{zero:true}),0);
});
test('financial entry rejects negative, overprecision, exponent, comma, blank and unsafe inputs',()=>{
 for(const raw of ['','-1','1.001','1e3','1,050','NaN','Infinity','0','01.00','.5','90071992547409.92'])a.throws(()=>currencyToMinor(raw));
});
test('authorization, submission, uncertainty and provider success remain distinct',()=>{
 a.equal(payoutStates.reserved[0],'Authorized');a.match(payoutStates.uncertain[1],/Do not send another transfer/);a.match(payoutStates.success[1],/bank receipt is recorded separately/);
});
test('coverage expiry messages use the backend Nigerian date independently for calendar and fees',()=>{
 a.match(coverageMessage('2026-12-31','2026-12-30'),/Expires in 1 day/);a.match(coverageMessage('2026-12-31','2026-12-31'),/Expires today/);a.match(coverageMessage('2026-12-31','2027-01-01'),/Expired/);a.match(coverageMessage(null,'2026-12-30'),/Verify/);
});
