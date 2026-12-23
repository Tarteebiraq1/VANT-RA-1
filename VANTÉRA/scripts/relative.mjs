// Optional: copy dist/ to dist-relative/ with relative addresses, for hosting in a sub-folder. node scripts/relative.mjs [outDir]
import { cpSync, readdirSync, readFileSync, writeFileSync, statSync, rmSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
const out = process.argv[2] || 'dist-relative'; rmSync(out, { recursive: true, force: true }); cpSync('dist', out, { recursive: true });
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
for (const f of walk(out)) {
  if (!/\.(html|css|js)$/.test(f)) continue; const up = (relative(dirname(f), out) || '.').replaceAll('\\', '/') + '/'; let s = readFileSync(f, 'utf8');
  if (f.endsWith('.html')) s = s.replace(/((?:href|src|data-models)=")\/(?!\/)([^"]*)"/g, (_, a, b) => { const [p, hash] = b.split('#'), page = p || 'index.html'; return hash && join(out, page) === f ? `${a}#${hash}"` : `${a}${up}${page}${hash ? '#' + hash : ''}"`; }).replace(/((?:srcset|data-wide|data-tall)=")([^"]*)"/g, (_, a, b) => `${a}${b.replace(/(^|,\s*)\//g, `$1${up}`)}"`).replaceAll('from "/_astro/', `from "${up}_astro/`);
  else s = s.replace(/url\((["']?)\/_astro\//g, 'url($1./');
  writeFileSync(f, s);
}
console.log('written to', out);
