// ANONYMOUS VISITOR COUNT. SENDS ONE EMPTY REQUEST WHEN THE SITE OPENS.
// NO COOKIE, NO BROWSER STORAGE, NO ID, NO POSITION, NO PAGE ADDRESS.
// THE SERVER KEEPS ONLY DAILY TOTALS: SEE supabase/functions/record-visit.
function sendVisit(): void {
  const proxy = import.meta.env.VITE_DB_SEARCH_PROXY_URL;
  fetch(`${proxy}/functions/v1/record-visit`, {
    method: 'POST',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    keepalive: true
  }).catch(() => {});
}

export function reportVisit(): void {
  if (!import.meta.env.VITE_DB_SEARCH_PROXY_URL || navigator.webdriver) return;
  if (document.visibilityState === 'visible') sendVisit();
  else document.addEventListener('visibilitychange', sendVisit, { once: true });
}
