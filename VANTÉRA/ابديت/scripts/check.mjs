// After `npm run build`: every internal link, image and model must exist, every page needs a title, a description and one h1.
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../dist/', import.meta.url)), pages = [], bad = [];
const walk = (d) => readdirSync(d).forEach((f) => { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : p.endsWith('.html') && pages.push(p); }); walk(root);
const ids = Object.fromEntries(pages.map((p) => [p, new Set([...readFileSync(p, 'utf8').matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))]));
for (const p of pages) {
  const h = readFileSync(p, 'utf8'), refs = [...h.matchAll(/(?:href|src|data-models)="([^"]+)"/g)].map((m) => m[1]).concat([...h.matchAll(/(?:srcset|data-wide|data-tall)="([^"]+)"/g)].flatMap((m) => m[1].split(',').map((x) => x.trim().split(' ')[0])));
  for (const r of refs) { if (/^(https?:|mailto:|tel:|data:)/.test(r)) continue; const [path, hash] = r.split('#'), f = !path ? p : path.startsWith('/') ? join(root, path === '/' ? 'index.html' : path) : join(dirname(p), path); if (!existsSync(f)) bad.push(`${p}: missing ${r}`); else if (hash && ids[f] && !ids[f].has(hash)) bad.push(`${p}: no #${hash}`); }
  if ((h.match(/<h1/g) || []).length !== 1) bad.push(`${p}: needs exactly one h1`); if (!/<title>[^<]+</.test(h) || !/name="description" content="[^"]+"/.test(h)) bad.push(`${p}: title or description missing`); for (const m of h.matchAll(/<img(?![^>]*\salt)[^>]*>/g)) bad.push(`${p}: image without alt ${m[0].slice(0, 80)}`);
}
for (const p of pages) for (const m of readFileSync(p, 'utf8').matchAll(/<script type="application\/ld\+json">([^]*?)<\/script>/g)) try { JSON.parse(m[1]); } catch { bad.push(`${p}: structured data is not valid JSON`); }
for (const f of ['sitemap.xml', 'robots.txt', ...['grand', 'azure', 'horizon', 'verde', 'noir'].flatMap((n) => [`models/${n}.glb`, `models/${n}.hd.glb`, `models/${n}.json`])]) if (!existsSync(join(root, f))) bad.push(`missing ${f}`);
if (pages.length !== 17) bad.push(`expected 17 pages, found ${pages.length}`);
if (!readFileSync(join(root, 'index.html'), 'utf8').includes('rel="canonical"')) console.log('Note: set the live domain in astro.config.mjs to switch on canonical, hreflang, share images and the sitemap.');
if (bad.length) { console.error(bad.join('\n')); process.exit(1); } console.log(`${pages.length} pages checked, no broken links or files.`);
