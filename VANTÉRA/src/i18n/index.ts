// English is written in the components and data files; iq.ts holds the Iraqi text for each of those sentences.
// A sentence without a translation stops the build, so an English line can never slip into the Iraqi site.
import { iq } from './iq';
const unit = (s: string) => s.replace(/[+±][\d.]+/g, '\u2066$&\u2069').replace(/m²/g, 'م²').replace(/\bcm\b/g, 'سم').replace(/\bm\b/g, 'م');

export function use(url: URL) {
  const path = url.pathname.replace(/^\/iq(?=\/|\.|$)/, '').replace(/\/$/, '/index').replace(/^$/, '/index').replace(/(\.html)?$/, '.html'), ar = /^\/iq(\/|\.|$)/.test(url.pathname);
  const tr = (s: string): string => { if (!ar || !s) return s; if (iq[s]) return iq[s]; if (!/[a-z]{3}/i.test(s)) return unit(s); throw new Error(`No Iraqi text in src/i18n/iq.ts for: ${s}`); };
  const to = (href: string) => (ar && href.startsWith('/') ? '/iq' + href.replace(/^\/(?=#|$)/, '/index.html') : href);
  return { ar, tr, to, here: { en: path, iq: '/iq' + path } };
}
export const langs = () => [{ params: { lang: undefined } }, { params: { lang: 'iq' } }];
