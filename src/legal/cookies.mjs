export const KEY='uniclips-cookie-preferences-v1',EVENT='uniclips-cookie-preferences';
export function readChoice(storage){try{const p=JSON.parse(storage.getItem(KEY));return p&&typeof p.optionalAnalytics==='boolean'&&typeof p.policyVersion==='string'&&typeof p.sha256==='string'&&p.recorded===true?p:null;}catch{return null;}}
export function saveChoice(storage,choice){storage.setItem(KEY,JSON.stringify(choice));}
// Operate only on a server-authorized URL. Never broaden the existing URL allowlist.
export function privacyPlayer(value){try{const u=new URL(value);if(u.protocol!=='https:'||u.hostname!=='player.vimeo.com'||u.port||u.username||u.password||u.hash||!/^\/video\/\d+\/?$/.test(u.pathname)||[...u.searchParams.keys()].some(k=>k!=='h'))return null;u.searchParams.set('dnt','1');return u.href;}catch{return null;}}
// Privacy-reduced Vimeo remains on for all choices. Optional analytics are not enabled merely because consent exists.
export const technologies=[
 ['Sign-in session','UniClips','Session storage: user','Browser session; may be restored by browser','Account authentication'],
 ['Progress recovery','UniClips','Local storage: uniclips-progress-v1','24-hour recovery window; pruned on updates; up to 20 entries','Recover unsaved requested playback progress'],
 ['Checkout request','UniClips','Session storage: paystack-request:*','Browser session','Payment idempotency; NG checkout currently disabled'],
 ['Cookie preferences','UniClips',KEY,'Until replaced or cleared; policy is rechecked','Remember and evidence choices'],
 ['Video player','Vimeo','Privacy-reduced DNT player; security cookies may still apply','Vendor-dependent; see linked Vimeo table','Playback and security; actual browser verification required'],
 ['Hosted payments','Stripe / Paystack','Provider-domain storage after navigation','Provider-dependent; see provider policies','Payment and fraud prevention; optional provider tracking is separate']
];
