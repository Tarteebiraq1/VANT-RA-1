import Lenis from 'lenis';

export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
export let lenis = null;
if (fine && !calm) { lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 0.95, anchors: { offset: 0 } }); const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }
export const scrollTo = (y) => (lenis ? lenis.scrollTo(y, { duration: 1.4 }) : window.scrollTo({ top: y, behavior: calm ? 'auto' : 'smooth' }));

// progress 0 → 1 while a tall section with a sticky child passes through the viewport
const scrubs = []; let queued = false;
const run = () => { queued = false; const vh = innerHeight; for (const s of scrubs) { const r = s.el.getBoundingClientRect(); if (r.bottom < -80 || r.top > vh + 80) { if (s.on) { s.on = false; s.fn(r.top > 0 ? 0 : 1); } continue; } s.on = true; s.fn(Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - vh)))); } };
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(run); } };
addEventListener('scroll', queue, { passive: true }); addEventListener('resize', queue);
export function scrub(el, fn) { scrubs.push({ el, fn, on: true }); queue(); }
export const span = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
export const smooth = (t) => t * t * (3 - 2 * t);

// headings: split into the lines the browser actually set, reveal, then put the plain text back
function lines(el) {
  const text = el.textContent.trim().split(/[ \n]+/), html = el.innerHTML; el.innerHTML = text.map((w) => `<i style="font-style:inherit">${w}</i>`).join(' '); const rows = []; let y = null;
  for (const w of el.children) { if (y === null || Math.abs(w.offsetTop - y) > 6) { rows.push([]); y = w.offsetTop; } rows.at(-1).push(w.textContent); }
  el.innerHTML = rows.map((r, i) => `<span class="ln" style="--i:${i}"><span>${r.join(' ')}</span></span>`).join(' ');
  return () => setTimeout(() => { el.innerHTML = html; el.removeAttribute('data-lines'); }, 1500 + rows.length * 90);
}
export function reveal(el) { const done = lines(el); void el.offsetWidth; el.classList.add('in'); done(); }
if (!calm) document.fonts.ready.then(() => { const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); reveal(e.target); } }), { rootMargin: '0px 0px -12% 0px' }); document.querySelectorAll('[data-lines]:not([data-wait])').forEach((e) => { if (e.getBoundingClientRect().bottom < 0) e.removeAttribute('data-lines'); else io.observe(e); }); });

// navigation takes its colours from the ground it is over and steps aside while reading down
const nav = document.querySelector('.nav');
if (nav) {
  let last = scrollY; const grounds = [...document.querySelectorAll('[data-ground]')].filter((e) => e !== nav);
  const tick = () => { const y = scrollY, at = 34; let g = 'dark'; for (const e of grounds) { const r = e.getBoundingClientRect(); if (r.top <= at && r.bottom > at) g = e.dataset.over || e.dataset.ground; } nav.dataset.ground = g === 'white' ? 'white' : g; if (Math.abs(y - last) > 6) { nav.classList.toggle('away', y > last && y > innerHeight * 0.6 && !nav.contains(document.activeElement)); last = y; } nav.classList.toggle('top', y < 24); };
  addEventListener('scroll', () => requestAnimationFrame(tick), { passive: true }); nav.addEventListener('focusin', () => nav.classList.remove('away')); tick();
  const d = document.getElementById('menu'); document.getElementById('open-menu')?.addEventListener('click', () => { d.showModal(); lenis?.stop(); }); d?.addEventListener('close', () => lenis?.start()); d?.addEventListener('click', (e) => { if (e.target.closest('a, .shut')) d.close(); });
}

// a quiet label that follows the pointer over pictures that open something
if (fine && !calm) { const c = document.querySelector('.cursor'); if (c) { let x = 0, y = 0, X = 0, Y = 0, on = false, raf = 0; const step = () => { X += (x - X) * 0.2; Y += (y - Y) * 0.2; c.style.translate = `${X}px ${Y}px`; raf = on || Math.abs(x - X) > 0.3 ? requestAnimationFrame(step) : 0; };
  addEventListener('pointermove', (e) => { const t = e.target.closest?.('[data-cursor]'); x = e.clientX; y = e.clientY; if (!!t !== on) { on = !!t; if (on && !raf) { X = x; Y = y; } if (on) c.textContent = t.dataset.cursor; c.classList.toggle('on', on); } if (on && !raf) raf = requestAnimationFrame(step); }, { passive: true }); document.addEventListener('pointerleave', () => { on = false; c.classList.remove('on'); }); } }
