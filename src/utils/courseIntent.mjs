// Only an internal course destination may survive authentication.
export function courseIntent(value){if(typeof value!=='string'||value.length>240)return null;return /^\/course\/[1-9]\d*(?:\/[1-9]\d*)?(?:\?preview=1)?$/.test(value)?value:null;}
export function authHref(page,destination){const safe=courseIntent(destination);return `/${page}${safe?'?returnTo='+encodeURIComponent(safe):''}`;}
