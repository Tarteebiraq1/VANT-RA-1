// Where the enquiry goes. With `endpoint` empty in src/data/site.ts nothing leaves the browser: the page prepares the text for the visitor's own email app.
// With an address there, the brief is posted as JSON. Any form service or small server route that answers 2xx will do.
export const rules = { name: (v) => v.trim().length > 1, email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()), phone: (v) => !v.trim() || (/^\+?[\d\s().-]+$/.test(v.trim()) && v.replace(/\D/g, '').length >= 7 && v.replace(/\D/g, '').length <= 15) };
export async function send(brief, { endpoint, wait = 15000, post = fetch } = {}) {
  if (!endpoint) return 'prepared'; if (brief.website) return 'sent';                          // the hidden field is only ever filled by scripts
  const { website, ...body } = brief, r = await post(endpoint, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(wait) });
  if (!r.ok) throw new Error(`The form address answered ${r.status}`); return 'sent';
}
