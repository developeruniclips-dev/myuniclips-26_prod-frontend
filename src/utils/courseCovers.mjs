// Public cover images use only UniClips identifiers. No provider URLs or playback capabilities.
export function courseCover(subjectId, scholarId, firstLessonId, api = import.meta.env ? import.meta.env.VITE_API_URL || 'http://localhost:3001/api' : undefined) {
  if (![subjectId, scholarId].every(id => /^(?:[1-9][0-9]{0,9})$/.test(String(id)) && Number(id) <= 2147483647)) return '/course-fallback.svg';
  // The server selects the approved first lesson and keys its cache by both
  // lesson ID and media reference, so replacements also invalidate old images.
  try {
    if (typeof api !== 'string') return '/course-fallback.svg';
    const url = new URL(api);
    if ((url.protocol !== 'https:' && !(url.protocol === 'http:' && url.hostname === 'localhost')) || url.username || url.password || url.search || url.hash || !/^\/[A-Za-z0-9/_-]*$/.test(url.pathname)) return '/course-fallback.svg';
    return url.href.replace(/\/$/, '') + '/videos/covers/' + subjectId + '/' + scholarId;
  } catch { return '/course-fallback.svg'; }
}
