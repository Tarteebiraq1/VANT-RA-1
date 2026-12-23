// Wires one <StageView> to one Stage. The engine (three.js) is fetched only when a model is about to be seen or asked for.
import { calm } from './motion.js';
const small = matchMedia('(max-width: 900px), (pointer: coarse)').matches, lean = navigator.connection?.saveData;
const clock = (h) => { const m = Math.round((h % 24) * 12) * 5; return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };

document.querySelectorAll('[data-stage]').forEach((root) => {
  const say = JSON.parse(root.dataset.text), id = root.dataset.stage, $ = (q) => root.querySelector(q), $$ = (q) => [...root.querySelectorAll(q)], press = (list, on) => list.forEach((b) => b.setAttribute('aria-pressed', String(b === on)));
  let stage = null, busy = false, unit = 0; const panel = $('.panel'), load = $('.load'), fail = $('.fail'), start = $('.gate > [data-start]'), floor = $('[data-floor]'), hour = $('[data-hour]');
  const showHour = () => { $('[data-hour-out]').textContent = clock(+hour.value); }; showHour();

  async function begin() {
    if (busy || stage) return; busy = true; start.hidden = true; fail.hidden = true; load.hidden = false;
    try {
      const { Stage } = await import('../stage/stage.js'); const s = new Stage($('canvas'), id, { models: root.dataset.models, small });
      await s.load((p) => { $('[data-pct]').textContent = Math.round(p * 100) + '%'; });
      s.addEventListener('lost', () => { root.classList.remove('live'); load.hidden = true; fail.hidden = false; panel.inert = true; s.dispose(); stage = null; busy = false; });
      stage = s; root.stage = s; wire(s); root.classList.add('live'); panel.inert = false; $('.zoom').hidden = false; $('.hint').hidden = false;
    } catch (e) { console.warn('3D model unavailable:', e); load.hidden = true; fail.hidden = false; }
    busy = false;
  }
  $$('[data-start]').forEach((b) => b.addEventListener('click', begin));
  if (!lean && !small) new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); begin(); } }, { rootMargin: '30% 0px' }).observe(root);

  function wire(s) {
    const views = $$('[data-view]'), rooms = $$('[data-room]').filter((b) => b.tagName === 'BUTTON'), units = $$('[data-unit]'), weather = $$('[data-weather]'), out = $$('.out'), inn = $('.in'), enter = $('[data-enter]'), exit = $('[data-exit]'), plan = $('.plan'), planBtn = $('[data-plan]');
    if (s.cfg.weather) s.setWeather(s.cfg.weather);
    s.addEventListener('touch', () => { $('.hint').style.opacity = 0; }, { once: true });
    views.forEach((b) => b.addEventListener('click', () => { press(views, b); s.view(+b.dataset.view); }));
    hour.addEventListener('input', () => { showHour(); s.setHour(+hour.value); });
    weather.forEach((b) => b.addEventListener('click', () => { press(weather, b); s.setWeather(b.dataset.weather); }));
    $$('[data-zoom]').forEach((b) => b.addEventListener('click', () => s.zoom(+b.dataset.zoom)));

    const m = s.meta, tag = () => { const n = +floor.value; $('[data-floor-out]').textContent = n ? `${n}${document.dir === 'rtl' ? '،' : ','} \u2066+${(m.z0 + (n - 1) * m.fh).toFixed(1)}\u2069 ${say.m}` : say.All; };
    const choose = () => { const n = +floor.value; tag(); if (!n) return s.select(null); if (m.arms) { units.forEach((b, i) => { b.disabled = n > m.arms[i]; }); if (n > m.arms[unit]) unit = m.arms.findIndex((t) => t >= n); press(units, units[unit]); } s.select(n - 1, m.arms ? unit : null); };
    if (floor) { floor.addEventListener('input', choose); units.forEach((b) => b.addEventListener('click', () => { unit = +b.dataset.unit; choose(); })); s.addEventListener('pick', () => { floor.value = s.state.floor + 1; if (s.state.unit != null) unit = s.state.unit; choose(); }); if (m.arms) { units.forEach((b, i) => { b.disabled = +floor.value > m.arms[i]; }); } tag(); }

    if (enter) {
      const me = $('[data-me]'), polys = $$('.rp [data-room]'), track = () => { if (!s.res || !me) return; const c = s.camera, p = s.res.worldToLocal(c.position.clone()), yaw = c.rotation.y - s.res.rotation.y; if (s.state.inside) me.setAttribute('transform', `translate(${p.x.toFixed(2)} ${(12 + p.z).toFixed(2)}) rotate(${((-s.look.yaw + s.res.rotation.y) * 180 / Math.PI).toFixed(1)})`); };
      const mark = (r) => { press(rooms, rooms.find((b) => b.dataset.room === r)); polys.forEach((p) => p.classList.toggle('on', p.dataset.room === r)); };
      const showPlan = (v) => { plan.hidden = !v; planBtn.setAttribute('aria-expanded', String(v)); };
      const go = async (r = 'living') => { if (s.moving) return; s.moving = true; enter.disabled = true; const label = enter.textContent; if (!s.res) enter.textContent = say['Preparing the residence…']; try { if (s.state.inside) await s.go(r); else await s.enter(floor ? Math.max(0, +floor.value - 1) : 0, unit, r); } catch (e) { console.warn(e); enter.textContent = say['The residence could not load. Try again']; enter.disabled = false; s.moving = false; return; } enter.textContent = label; enter.disabled = false; s.moving = false; };
      if (floor && +floor.value === 0) floor.value = 41;
      enter.addEventListener('click', () => { if (floor && +floor.value === 0) { floor.value = 41; choose(); } go(); }); exit.addEventListener('click', async () => { if (s.moving) return; s.moving = true; await s.exit(); s.moving = false; if (floor) choose(); });
      rooms.forEach((b) => b.addEventListener('click', () => go(b.dataset.room))); polys.forEach((p) => p.addEventListener('click', () => go(p.dataset.room))); planBtn.addEventListener('click', () => showPlan(plan.hidden));
      s.addEventListener('inside', (e) => { const v = e.detail; out.forEach((x) => { x.hidden = v; }); inn.hidden = !v; enter.hidden = v; exit.hidden = !v; me.style.display = v ? '' : 'none'; $('.hint').textContent = say[v ? 'Drag to look around' : 'Drag to turn']; $('.hint').style.opacity = 1; setTimeout(() => { $('.hint').style.opacity = 0; }, 3500); if (v && !small) showPlan(true); if (!v) mark(null); });
      s.addEventListener('room', (e) => mark(e.detail)); s.addEventListener('frame', track); me.style.display = 'none';
    }
    // one slow turn to show that this is a model and not a picture
    if (!calm && s.cfg.views.length && id !== 'signature') { const v = s.cfg.views[0], a = -0.5; s.jump({ ...v, at: [v.at[0] * Math.cos(a) - v.at[1] * Math.sin(a), v.at[0] * Math.sin(a) + v.at[1] * Math.cos(a), v.at[2] * 1.12] }); s.view(0, 3800); }
    if (floor && m.arms) setTimeout(() => { if (!s.state.inside && s.state.floor == null) choose(); }, calm ? 0 : 3900);
  }
});
