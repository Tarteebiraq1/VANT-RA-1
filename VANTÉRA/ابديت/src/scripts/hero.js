// The opening shot: one picture with the lights off, one with them on, and a map that says when each window switches.
import { calm, reveal, lenis } from './motion.js';

const hero = document.querySelector('.hero'), cv = hero.querySelector('canvas'), h1 = hero.querySelector('h1');
const root = document.documentElement, gate = root.classList.contains('choosing') && hero.querySelector('.choose'), mirror = document.dir === 'rtl' ? -1 : 1;
let hold = !!gate, peek = 0, wake = () => {};      // hold: lights stay off while a language is being chosen; peek: a few windows answer the pointer
const seen = !gate && (() => { try { const s = sessionStorage.getItem('opened'); sessionStorage.setItem('opened', '1'); return !!s; } catch { return false; } })();
const skip = !gate && (calm || seen || scrollY > 40 || location.hash); let open = !skip; if (open) hero.classList.add('opening'); requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('waiting')));
const settle = () => { if (!open) return; open = false; hero.classList.remove('opening'); if (!calm) setTimeout(() => reveal(h1), 260); };
const begin = () => { if (calm) return settle(); setTimeout(settle, 3300); setTimeout(() => ['wheel', 'touchmove', 'keydown', 'pointerdown'].forEach((e) => addEventListener(e, settle, { once: true, passive: true })), 400); };
if (skip) h1.removeAttribute('data-lines'); else if (!gate) begin(); else {
  gate.showModal(); gate.focus(); lenis?.stop(); gate.querySelector('button').addEventListener('click', () => gate.close());
  for (const c of gate.children) for (const [e, v] of [['pointerenter', 0.36], ['focus', 0.36], ['pointerleave', 0], ['blur', 0]]) c.addEventListener(e, () => { peek = v; wake(); });
  gate.addEventListener('close', () => { hold = false; root.classList.remove('choosing'); try { sessionStorage.setItem('lang', 'en'); sessionStorage.setItem('opened', '1'); } catch {} lenis?.start(); begin(); wake(true); });
}

const tall = matchMedia('(max-aspect-ratio: 1/1)').matches, urls = (tall ? cv.dataset.tall : cv.dataset.wide).split(',');
const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
if (gl) Promise.all(urls.map((u) => new Promise((ok, no) => { const i = new Image(); i.onload = () => i.decode().then(() => ok(i), no); i.onerror = no; i.src = u; }))).then((img) => {
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }, p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a; varying vec2 v; void main(){ v = a * 0.5 + 0.5; gl_Position = vec4(a, 0.0, 1.0); }'));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `precision highp float; varying vec2 v; uniform sampler2D off, on, when; uniform vec4 fit; uniform float t, z, k, c; uniform vec2 m; uniform vec4 q;
    void main(){ vec2 u = vec2(v.x, 1.0 - v.y) * fit.xy + fit.zw; u = (u - vec2(0.62, 0.45)) * z + vec2(0.62, 0.45);
      float w = texture2D(when, u).r; float sky = step(0.4985, w) * step(w, 0.5055); u += m * mix(0.0035, 0.0008, sky);
      vec2 d = (v - q.xy) * vec2(q.w, 1.0); float near = q.z * exp(-dot(d, d) * 26.0) * (1.0 - sky), T = t + near;                       // rooms close to the pointer come home early
      vec3 a = texture2D(off, u).rgb, b = texture2D(on, u).rgb; float s = mix(smoothstep(w - 0.015, w + 0.02, T), smoothstep(0.2, 1.0, t), sky);
      float lum = max(max(b.r - a.r, b.g - a.g), b.b - a.b); float fl = 1.0 + 0.35 * exp(-90.0 * abs(T - w)) * step(0.08, lum) * (1.0 - sky); fl *= 1.0 + 0.045 * sin(c * 1.3 + w * 613.0) * step(0.08, lum) * s * (1.0 - sky);
      gl_FragColor = vec4(mix(a, b, s) * fl * k, 1.0); }`)); gl.linkProgram(p); gl.useProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); const l = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  img.forEach((i, n) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, i); for (const [q, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, q, v); gl.uniform1i(gl.getUniformLocation(p, ['off', 'on', 'when'][n]), n); });
  const U = Object.fromEntries(['fit', 't', 'z', 'm', 'k', 'c', 'q'].map((n) => [n, gl.getUniformLocation(p, n)])), ar = img[0].naturalWidth / img[0].naturalHeight, pos = tall ? [0.5, 0.2] : [0.6, 0.3];
  const size = () => { const d = Math.min(devicePixelRatio || 1, 1.75), w = cv.clientWidth, h = cv.clientHeight; cv.width = w * d; cv.height = h * d; gl.viewport(0, 0, cv.width, cv.height); const c = w / h, sx = Math.min(1, c / ar), sy = Math.min(1, ar / c); gl.uniform4f(U.fit, sx, sy, (1 - sx) * pos[0], (1 - sy) * pos[1]); };
  size(); addEventListener('resize', () => { size(); draw(performance.now()); });
  let px = 0.6, py = 0.5, ps = 0, pw = 0, mx = 0, my = 0, x = 0, y = 0, t0 = 0, glow = 0, vis = true, raf = 0; const LEN = 5200; if (!tall && !calm) addEventListener('pointermove', (e) => { mx = (e.clientX / innerWidth - 0.5) * mirror; my = e.clientY / innerHeight - 0.5; go(); }, { passive: true });
  const point = (e) => { const r = cv.getBoundingClientRect(), u = (e.clientX - r.left) / r.width; px = mirror < 0 ? 1 - u : u; py = 1 - (e.clientY - r.top) / r.height; pw = 0.62; go(); }; if (!calm && !seen) { addEventListener('pointermove', point, { passive: true }); addEventListener('pointerdown', point, { passive: true }); document.addEventListener('pointerleave', () => { pw = 0; }); }
  const draw = (now) => { ps += (pw - ps) * 0.06; gl.uniform4f(U.q, px, py, ps, cv.width / cv.height); gl.uniform1f(U.c, calm ? 0 : now / 1000); const n = t0 && !hold ? now - t0 : 0; if (hold) glow += (peek - glow) * 0.045; const t = hold ? glow : calm || seen ? 1 : Math.min(1, glow + n / LEN); x += (mx - x) * 0.05; y += (my - y) * 0.05; const drift = calm ? 1 : 1 - 0.045 * (1 - Math.exp(-n / 9000)); gl.uniform1f(U.t, 0.02 + 1.02 * t ** 0.85); gl.uniform1f(U.z, drift); gl.uniform2f(U.m, x, y); gl.uniform1f(U.k, 1); gl.drawArrays(gl.TRIANGLES, 0, 3); return n; };
  const loop = (now) => { raf = 0; if (!vis) return; t0 ||= now; const n = draw(now); if ((!hold && n < 30000) || Math.abs(peek - glow) > (hold ? 0.002 : 9) || Math.hypot(mx - x, my - y) > 0.002 || Math.abs(pw - ps) > 0.01) raf = requestAnimationFrame(loop); }; const go = () => { if (!raf && vis) raf = requestAnimationFrame(loop); }; wake = (start) => { if (start) t0 = 0; calm ? draw(0) : go(); };
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis && !calm) go(); }).observe(cv); draw(performance.now()); cv.classList.add('on'); if (!calm) go(); else draw(0);
}).catch(() => {});
