// node --test: the decisions that would be hard to notice if they went wrong.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { classify, decide, Pace, TIERS } from '../src/stage/quality.js'; import { solar, daylight } from '../src/stage/sky.js'; import { lightAt } from '../src/stage/light.js'; import { sunHours } from '../src/stage/study.js'; import { rules, send } from '../src/scripts/send.js';
const near = (a, b, d) => assert.ok(Math.abs(a - b) <= d, `${a} is not within ${d} of ${b}`);

test('graphics names map to a tier', () => {
  for (const [n, t] of [['ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Direct3D11)', 'ultra'], ['ANGLE (Apple, ANGLE Metal Renderer: Apple M3 Pro)', 'ultra'], ['Apple GPU', 'mid'], ['ANGLE (Intel, Intel(R) Iris(R) Xe Graphics)', 'mid'], ['ANGLE (Intel, Intel(R) HD Graphics 4000)', 'low'], ['Adreno (TM) 740', 'low'], ['Google SwiftShader', 'low'], ['', 'low']]) assert.equal(classify(n), t, n);
});
test('the device can only lower the tier, never raise it', () => {
  const gpu = 'NVIDIA GeForce RTX 4080'; assert.equal(decide({ gpu }).tier, 'ultra'); assert.equal(decide({ gpu, width: 700 }).tier, 'low'); assert.equal(decide({ gpu, touch: true, width: 1200 }).tier, 'mid'); assert.equal(decide({ gpu, cores: 4 }).tier, 'mid'); assert.equal(decide({ gpu, calm: true }).tier, 'mid'); assert.deepEqual(decide({ gpu, saver: true }), { tier: 'low', why: 'saver' }); assert.equal(decide({ gpu: 'Intel HD Graphics 3000', cores: 32, memory: 64 }).tier, 'low');
});
test('a slow model first gets softer, then drops a tier; one bad second does neither', () => {
  const run = (fps, s, p = new Pace()) => { const out = []; for (let t = 0; t < s; t += 1 / fps) { const r = p.tick(1 / fps, 24); r && out.push(r); } return out; };
  assert.deepEqual(run(60, 12), []); const slow = run(12, 8); assert.equal(slow[0], 'softer'); assert.ok(slow.includes('drop')); const p = new Pace(); run(60, 3, p); assert.deepEqual(run(12, 1, p), []); assert.deepEqual(run(60, 4, p), []);
  const q = new Pace(0); q.reset(0); assert.equal(q.tick(1.4, 24), null); assert.equal(run(60, 2, q).length, 0); assert.deepEqual([q.tick(0.9, 24), q.tick(0.9, 24), q.tick(0.9, 24)], [null, null, 'drop']);
});
test('tiers get cheaper in order', () => { for (const k of ['dpr', 'shadow', 'rain', 'trees', 'clouds', 'mirror']) assert.ok(TIERS.ultra[k] >= TIERS.mid[k] && TIERS.mid[k] >= TIERS.low[k], k); assert.ok(TIERS.ultra.dpr <= 2 && TIERS.mid.dpr <= 1.5 && TIERS.low.dpr <= 1); });
test('the sun stands where it should over Baghdad', () => {
  near(solar(12, 'winter').el, 33.26, 0.1); near(solar(12, 'equinox').el, 56.7, 0.1); near(solar(12, 'summer').el, 80.14, 0.1); near(solar(12).az, 180, 0.01); assert.ok(solar(8).az < 180 && solar(16).az > 180); const [a, b] = daylight('equinox'); near(a, 6, 0.01); near(b, 18, 0.01); assert.ok(solar(20).el < 0);
});
test('light is finite at every hour, season and weather', () => { for (const s of ['winter', 'equinox', 'summer']) for (let h = 5; h <= 24; h += 0.25) for (const [c, r] of [[0, 0], [1, 0], [0, 1]]) { const L = lightAt(h, s, c, r); for (const v of [L.gain, L.night, L.sunI, L.duskGain, ...L.zenith.toArray(), ...L.horizon.toArray(), ...L.sunC.toArray()]) assert.ok(Number.isFinite(v) && v >= 0, `${s} ${h} ${c}${r}: ${v}`); } });
test('façades get the hours their direction allows', () => { near(sunHours(['s'], 'equinox'), 12, 0.3); near(sunHours(['e'], 'equinox'), 6, 0.3); assert.ok(sunHours(['n'], 'winter') < 0.1); assert.ok(sunHours(['n'], 'summer') > 2); assert.ok(sunHours(['s', 'w'], 'winter') >= sunHours(['s'], 'winter')); });
test('the enquiry form accepts real answers and keeps the text when sending fails', async () => {
  assert.ok(rules.email('a@b.co') && !rules.email('a@b') && !rules.email('a b@c.co')); assert.ok(rules.phone('') && rules.phone('+964 772 000 0000') && !rules.phone('12') && !rules.phone('call me')); assert.ok(!rules.name(' '));
  assert.equal(await send({ name: 'x' }), 'prepared'); let got; assert.equal(await send({ name: 'x', website: '' }, { endpoint: '/f', post: async (u, o) => { got = [u, JSON.parse(o.body)]; return { ok: true }; } }), 'sent'); assert.deepEqual(got, ['/f', { name: 'x' }]); await assert.rejects(send({ name: 'x' }, { endpoint: '/f', post: async () => ({ ok: false, status: 500 }) }));
});
