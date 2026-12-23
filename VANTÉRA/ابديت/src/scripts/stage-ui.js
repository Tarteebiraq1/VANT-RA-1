// Wires one <StageView> to one Stage. The engine (three.js) is fetched only when a model is about to be seen or asked for.
import { calm } from './motion.js';
import { quality } from '../stage/quality.js';
import { cone, roomAt } from './plan.js';
const small = matchMedia('(max-width: 900px), (pointer: coarse)').matches, lean = navigator.connection?.saveData, rtl = document.dir === 'rtl', comma = rtl ? '،' : ',';
const clock = (h) => { const m = Math.round((h % 24) * 12) * 5; return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; }, iso = (s) => `\u2066${s}\u2069`;
const WIND = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'], WHY = { gpu: 'chosen from your graphics processor', touch: 'chosen for a touch device', screen: 'chosen for a small screen', memory: 'chosen for the memory of this device', motion: 'chosen because this device asks for less motion', saver: 'chosen to save battery or data', speed: 'lowered to keep movement smooth', choice: 'your choice' }, NAME = { auto: 'Auto', ultra: 'Ultra', mid: 'Mid', low: 'Low' };

document.querySelectorAll('[data-stage]').forEach((root) => {
  const say = JSON.parse(root.dataset.text), names = JSON.parse(root.dataset.names || '{}'), id = root.dataset.stage, $ = (q) => root.querySelector(q), $$ = (q) => [...root.querySelectorAll(q)], press = (list, on) => list.forEach((b) => b.setAttribute('aria-pressed', String(b === on)));
  let stage = null, busy = null, unit = 0, lost = 0, again = false, kept = null, hintT = 0; const dock = $('.dock'), load = $('.load'), fail = $('.fail'), start = $('.gate > [data-start]'), hint = $('.hint'), floor = $('[data-floor]'), hour = $('[data-hour]'), split = $('.split'), scene = $('.scene');
  const showHour = () => { $('[data-hour-out]').textContent = clock(+hour.value); }, tell = (t, ms = 3500) => { hint.textContent = say[t]; hint.classList.add('on'); clearTimeout(hintT); if (ms) hintT = setTimeout(() => hint.classList.remove('on'), ms); }; showHour();

  // ---------- starting, restarting, failing ----------
  const begin = (state) => (busy ??= stage ? Promise.resolve(stage) : (async () => {
    start.hidden = true; fail.hidden = true; load.hidden = false;
    try {
      const [{ Stage }, { sunHours, daylight }] = await Promise.all([import('../stage/stage.js'), import('../stage/study.js')]); const s = new Stage(scene.querySelector('canvas') ?? document.querySelector(`canvas[data-of="${id}"]`), id, { models: root.dataset.models, tier: quality.start().tier, state });
      await s.load((p) => { $('[data-pct]').textContent = Math.round(p * 100) + '%'; $('[data-bar]').style.setProperty('--p', p * 100 + '%'); });
      s.addEventListener('lost', () => restart(++lost < 2 ? 'low' : null)); s.sunHours = sunHours; s.daylight = daylight;
      stage = s; root.stage = s; wire(s); root.classList.add('live'); dock.inert = false; $('.zoom').hidden = false; load.hidden = true; root.dispatchEvent(new CustomEvent('ready')); return s;
    } catch (e) { console.warn('3D model unavailable:', e); load.hidden = true; fail.hidden = false; return null; } finally { busy = null; }
  })());
  // the graphics context is gone (driver reset, memory) or needs other settings: same place, same light, new context
  async function restart(tier) {
    const s = stage; if (!s) return; const { hour: h, season, weather, floor: f, inside, room } = s.state, at = s.camera.position.clone(), to = s.orbit.target.clone(), fov = s.camera.userData.f; stage = root.stage = null; root.classList.remove('live'); dock.inert = true; $('.zoom').hidden = true; ac?.abort(); close(); if (s.state.split != null) night(false, s); s.dispose(); const old = s.canvas, c = old.cloneNode(false); c.removeAttribute('width'); c.removeAttribute('height'); old.replaceWith(c); scene.contains(c) || scene.prepend(c);
    if (tier === null) { kept = { hour: h, season, weather }; fail.hidden = false; return; } const why = tier === 'low' && lost; if (why) quality.drop(); again = true; const n = await begin({ hour: h, season, weather }); again = false; if (!n) return;
    if (inside) await enterAt(room); else { n.camera.position.copy(at); n.orbit.target.copy(to); n.fov(fov ?? 34); if (f != null && floor) { floor.value = f + 1; floor.dispatchEvent(new Event('input')); } n.wake(); } if (why) tell('The graphics driver restarted. Your view was restored.', 5000);
  }
  $$('[data-start]').forEach((b) => b.addEventListener('click', () => { lost = 0; again = !!kept; begin(kept ?? undefined).then((s) => { again = false; kept = null; s?.canvas.focus({ preventScroll: true }); }); })); root.begin = begin;
  if (!lean && !small) new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); if (quality.start().tier !== 'low' || quality.why === 'choice' || !/touch|screen|saver/.test(quality.why)) begin(); } }, { rootMargin: '30% 0px' }).observe(root);

  // ---------- cards ----------
  const cards = $$('[data-card]'), openers = $$('[data-open]'); let playing = 0, ac = null;
  function close(except) { cards.forEach((c) => { if (c !== except) c.hidden = true; }); openers.forEach((b) => b.setAttribute('aria-pressed', String(!!except && b.dataset.open === except.dataset.card))); if (except?.dataset.card !== 'sun') { stop(); stage?.study(false); } }
  const stop = () => { cancelAnimationFrame(playing); playing = 0; const b = $('[data-play]'); b.textContent = say['Play the day']; b.setAttribute('aria-pressed', 'false'); };
  openers.forEach((b) => b.addEventListener('click', () => { const c = cards.find((x) => x.dataset.card === b.dataset.open), v = c.hidden; c.hidden = !v; close(v ? c : null); if (v && c.dataset.card === 'sun' && stage) { stage.study(true); if (stage.L.el < 3) { const a = +hour.value; stage.tween('hour', a > 12 ? a : a + 24, 15 + (a > 12 ? 0 : 24), 1400, (h) => { hour.value = h % 24; showHour(); stage.setHour(h % 24); }); } sun(); } if (v && small) c.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); }));
  $$('[data-close]').forEach((b) => b.addEventListener('click', () => { const k = b.closest('[data-card]').dataset.card; close(); openers.find((o) => o.dataset.open === k).focus(); })); root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && cards.some((c) => !c.hidden)) { const k = cards.find((c) => !c.hidden).dataset.card; close(); openers.find((o) => o.dataset.open === k).focus(); } });
  const span = (h) => `${iso(h.toFixed(1))} ${say.hours}`;
  function sun() {                                             // the figures beside the model, for the hour and season on the controls
    const s = stage, L = s?.L; if (!L || $('.sun').hidden) return; const up = L.el > 0; $('[data-el]').textContent = up ? iso(L.el.toFixed(1) + '°') : say['below the horizon']; $('[data-az]').textContent = up ? `${iso(Math.round(L.az) + '°')}${comma} ${say[WIND[Math.round(L.az / 45) % 8]]}` : say.none;
    const sh = $('[data-sh]'); if (sh) sh.textContent = L.el > 2 ? `${iso(Math.round(s.cfg.height / Math.tan((L.el * Math.PI) / 180)))} ${say.m}` : say.none; const [a, b] = s.daylight(L.season); $('[data-dl]').textContent = `${iso(clock(a) + '–' + clock(b))}`;
    if (sun.season !== L.season) { sun.season = L.season; $$('[data-face]').forEach((li) => { const h = s.sunHours([...li.dataset.face], L.season); li.style.setProperty('--h', (h / (b - a)) * 100 + '%'); li.querySelector('b').textContent = span(h); }); }
  }
  // ---------- quality ----------
  const tiers = $$('[data-tier]'), showQ = () => { press(tiers, tiers.find((b) => b.dataset.tier === quality.mode)); $('[data-now]').textContent = `${say[NAME[quality.tier]]}${comma} ${say[WHY[quality.why]]}`; };
  tiers.forEach((b) => b.addEventListener('click', () => { quality.start().choose(b.dataset.tier); showQ(); }));
  quality.addEventListener('change', ({ detail: { from, tier, why } }) => { showQ(); if (!stage) return; if (tier === 'mid' && from === 'low') return restart('mid'); stage.tune(tier); if (why === 'speed') tell('Detail lowered to keep movement smooth', 4500); if (stage.q.hd && !stage.hd && !stage.cfg.nohd) tell('Loading the full-detail model', 0); });
  // ---------- day beside night ----------
  const bar = $('.bar'), dn = $('[data-dn]'), setX = (x) => { x = Math.min(0.98, Math.max(0.02, x)); split.style.setProperty('--x', x * 100 + '%'); bar.setAttribute('aria-valuenow', Math.round(x * 100)); stage?.setSplit(x); };
  function night(v, s = stage) { split.hidden = !v; dn.setAttribute('aria-pressed', String(v)); hour.disabled = v; if (v) setX(0.5); else s?.setSplit(null); }
  dn.addEventListener('click', () => { const v = split.hidden; stop(); night(v); }); bar.addEventListener('pointerdown', (e) => { bar.setPointerCapture(e.pointerId); e.preventDefault(); bar.focus(); });
  bar.addEventListener('pointermove', (e) => { if (!bar.hasPointerCapture(e.pointerId)) return; const r = scene.getBoundingClientRect(); setX((e.clientX - r.left) / r.width); });
  bar.addEventListener('keydown', (e) => { const d = { ArrowLeft: -0.03, ArrowRight: 0.03, Home: -1, End: 1 }[e.key]; if (d) { e.preventDefault(); setX(+bar.getAttribute('aria-valuenow') / 100 + d); } });

  let enterAt = async () => {};
  function wire(s) {
    ac = new AbortController(); const signal = ac.signal, on = (el, ev, fn, o) => el?.addEventListener(ev, fn, { ...o, signal }), views = $$('[data-view]'), rooms = $$('[data-room]').filter((b) => b.tagName === 'BUTTON'), units = $$('[data-unit]'), weather = $$('[data-weather]'), seasons = $$('[data-season]'), out = $$('.out'), inn = $('.in'), enter = $('[data-enter]'), exit = $('[data-exit]'), plan = $('.plan'), planBtn = $('[data-plan]');
    if (!small) { s.pad = dock.offsetHeight + 22; s.frameUp(); s.fov(s.camera.userData.f); } showQ(); hour.value = s.state.hour; showHour(); press(seasons, seasons.find((b) => b.dataset.season === s.state.season)); if (s.cfg.weather && !again && s.state.weather === 'clear') { s.setWeather(s.cfg.weather); press(weather, weather.find((b) => b.dataset.weather === s.cfg.weather)); }
    on(s, 'touch', () => hint.classList.remove('on')); on(s, 'light', sun); on(s, 'detail', () => hint.classList.remove('on')); on(s, 'slow', () => { if (!quality.drop() && quality.mode !== 'low' && !s.warned) { s.warned = true; tell('This device is working hard. A lower setting will move more smoothly.', 6000); } });
    on(s, 'split', (e) => { if (e.detail) { $('[data-day]').textContent = clock(e.detail[0]); $('[data-dark]').textContent = clock(e.detail[1]); } });
    views.forEach((b) => on(b, 'click', () => { press(views, b); s.view(+b.dataset.view); }));
    on(hour, 'input', () => { stop(); showHour(); s.setHour(+hour.value); });
    weather.forEach((b) => on(b, 'click', () => { press(weather, b); s.setWeather(b.dataset.weather); }));
    seasons.forEach((b) => on(b, 'click', () => { press(seasons, b); s.setSeason(b.dataset.season); sun(); }));
    on($('[data-play]'), 'click', (e) => { if (playing) return stop(); const b = e.currentTarget, [a, z] = s.daylight(s.state.season), from = Math.max(5, a - 0.8), to = Math.min(24, z + 1.4); b.textContent = say.Pause; b.setAttribute('aria-pressed', 'true'); let h = +hour.value >= to - 0.1 || +hour.value < from ? from : +hour.value, last = performance.now(), owed = 0;
      const step = (now) => { const dt = Math.min(200, now - last); last = now; owed += dt; if (owed > (calm ? 900 : 33)) { h += calm ? 1 : (owed / 16000) * (to - from); owed = 0; if (h >= to) { h = to; } hour.value = h; showHour(); s.setHour(h); if (h >= to) return stop(); } playing = requestAnimationFrame(step); }; playing = requestAnimationFrame(step); });
    $$('[data-zoom]').forEach((b) => on(b, 'click', () => s.zoom(+b.dataset.zoom)));

    const m = s.meta, tag = () => { const n = +floor.value; $('[data-floor-out]').textContent = n ? `${n}${comma} ${iso('+' + (m.z0 + (n - 1) * m.fh).toFixed(1))} ${say.m}` : say.All; };
    const choose = () => { const n = +floor.value; tag(); if (m.arms) units.forEach((b, i) => { b.disabled = n > m.arms[i]; }); if (!n) return s.select(null); if (m.arms) { if (n > m.arms[unit]) unit = m.arms.findIndex((t) => t >= n); press(units, units[unit]); } s.select(n - 1, m.arms ? unit : null); };
    if (floor) { on(floor, 'input', choose); units.forEach((b) => on(b, 'click', () => { unit = +b.dataset.unit; if (!+floor.value) floor.value = 41; choose(); })); on(s, 'pick', () => { floor.value = s.state.floor + 1; if (s.state.unit != null) unit = s.state.unit; choose(); }); tag(); }

    if (enter) {
      const me = $('[data-me]'), ray = $('[data-cone]'), dot = $('[data-dot]'), grad = $('#see'), polys = $$('.rp [data-room]'), at = $('[data-at]'); let was = '';
      const track = () => { if (!s.res || !s.state.inside || plan.hidden) return; const c = s.camera, p = s.res.worldToLocal(c.position.clone()), yaw = c.rotation.y - s.res.rotation.y, key = [p.x, p.z, yaw, c.fov].map((v) => v.toFixed(2)).join(); if (key === was) return; was = key; const x = p.x, y = -p.z, wide = 2 * Math.atan(Math.tan((c.fov * Math.PI) / 360) * c.aspect);
        ray.setAttribute('points', cone(x, y, yaw + Math.PI / 2, wide)); dot.setAttribute('cx', x.toFixed(2)); dot.setAttribute('cy', (12 - y).toFixed(2)); grad.setAttribute('cx', x); grad.setAttribute('cy', 12 - y); const r = roomAt(x, y), t = r ? names[r] : at.textContent; if (at.textContent !== t) at.textContent = t; };
      const mark = (r) => { press(rooms, rooms.find((b) => b.dataset.room === r)); polys.forEach((p) => p.classList.toggle('on', p.dataset.room === r)); };
      const showPlan = (v) => { plan.hidden = !v; planBtn.setAttribute('aria-pressed', String(v)); was = ''; track(); };
      const go = async (r = 'living') => { if (s.moving) return; s.moving = true; enter.disabled = true; stop(); if (!split.hidden) night(false); const label = enter.textContent; if (!s.res) enter.textContent = say['Preparing the residence…']; try { if (s.state.inside) await s.go(r); else await s.enter(floor ? Math.max(0, +floor.value - 1) : 0, unit, r); } catch (e) { console.warn(e); enter.textContent = say['The residence could not load. Try again']; enter.disabled = false; s.moving = false; return; } enter.textContent = label; enter.disabled = false; s.moving = false; };
      enterAt = (r) => { if (floor && +floor.value === 0) floor.value = 41; return go(r); };
      on(enter, 'click', () => enterAt()); on(exit, 'click', async () => { if (s.moving) return; s.moving = true; await s.exit(); s.moving = false; if (floor) choose(); });
      rooms.forEach((b) => on(b, 'click', () => enterAt(b.dataset.room))); polys.forEach((p) => on(p, 'click', () => enterAt(p.dataset.room))); on(planBtn, 'click', () => showPlan(plan.hidden));
      on(s, 'inside', (e) => { const v = e.detail; out.forEach((x) => { x.hidden = v; }); inn.hidden = !v; enter.hidden = v; exit.hidden = !v; me.style.display = v ? '' : 'none'; tell(v ? 'Drag to look around' : 'Drag to turn'); if (v && !small) showPlan(true); if (v) close(); if (!v) { mark(null); at.textContent = planBtn.textContent; if (!small) showPlan(false); } });
      on(s, 'room', (e) => mark(e.detail)); on(s, 'frame', track); me.style.display = 'none';
    }
    // one slow turn to show that this is a model and not a picture
    if (!again && !root.lent) { if (!calm && id !== 'signature') { const v = s.cfg.views[0], a = -0.5; s.jump({ ...v, at: [v.at[0] * Math.cos(a) - v.at[1] * Math.sin(a), v.at[0] * Math.sin(a) + v.at[1] * Math.cos(a), v.at[2] * 1.12] }); s.view(0, 3800); } tell('Drag to turn', 6000); }
    if (s.q.hd && !s.hd && !s.cfg.nohd) setTimeout(() => { if (!s.hd && !s.dead) tell('Loading the full-detail model', 0); }, 6100);
  }
});
