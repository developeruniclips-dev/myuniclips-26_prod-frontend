// Schedule presentation only: no balance, eligibility or payment execution changes.
export function scheduledPayoutDate(currency, {at = new Date(), verifiedDate = null} = {}) {
  if (!['EUR', 'NGN'].includes(currency)) return null;
  if (typeof verifiedDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(verifiedDate) &&
      !Number.isNaN(Date.parse(verifiedDate + 'T12:00:00Z')) &&
      new Date(verifiedDate + 'T12:00:00Z').toISOString().slice(0, 10) === verifiedDate) return verifiedDate;
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: currency === 'NGN' ? 'Africa/Lagos' : 'Europe/Helsinki',
    year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(at);
  const value = key => Number(parts.find(p => p.type === key).value);
  let year = value('year'), month = value('month'), day = value('day');
  let scheduledDay = 10;
  if (currency === 'NGN' && day > 10 && day <= 25) scheduledDay = 25;
  else if (day > (currency === 'NGN' ? 25 : 10)) {
    month++; if (month === 13) { month = 1; year++; }
  }
  return `${year}-${String(month).padStart(2, '0')}-${String(scheduledDay).padStart(2, '0')}`;
}
