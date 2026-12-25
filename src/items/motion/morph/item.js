import G from '@gyeol/core';
import { params } from './item.json';
import { onSeen, progress, reach, refit } from '../_util.js';
const N = 160, NS = 'http://www.w3.org/2000/svg';
/* a path becomes rings of evenly spaced points, one ring per piece */
const rings = (d) => d.split(/(?=M)/).filter((s) => s.trim()).map((s) => {
  const p = document.createElementNS(NS, 'path'); p.setAttribute('d', s);
  const len = p.getTotalLength(), closed = /z\s*$/i.test(s), pts = [];
  for (let i = 0; i < N; i++) { const q = p.getPointAtLength((len * i) / (closed ? N : N - 1)); pts.push([q.x, q.y]); }
  return { pts, closed };
});
const mid = (pts) => pts.reduce((m, p) => [m[0] + p[0] / N, m[1] + p[1] / N], [0, 0]);
/* turn (or reverse) b so its points travel the least from a */
const align = (a, b) => {
  const ca = mid(a.pts), cb = mid(b.pts); let best = Infinity, out = b.pts;
  for (const src of [b.pts, [...b.pts].reverse()]) for (let s = 0; s < (b.closed ? N : 1); s += 2) {
    let sum = 0; for (let i = 0; i < N && sum < best; i += 4) { const p = a.pts[i], q = src[(i + s) % N]; sum += (p[0] - ca[0] - q[0] + cb[0]) ** 2 + (p[1] - ca[1] - q[1] + cb[1]) ** 2; }
    if (sum < best) { best = sum; out = src.map((_, i) => src[(i + s) % N]); }
  }
  return { pts: out, closed: b.closed };
};
const dot = (from) => { const c = mid(from.pts); return { pts: from.pts.map(() => c), closed: from.closed }; };
const link = (a, b) => Array.from({ length: Math.max(a.length, b.length) }, (_, i) => { const x = a[i] || dot(b[i]), y = b[i] || dot(a[i]); return [x, align(x, y)]; });
G.behavior('morph', {
  params,
  mount(el, o) {
    const paths = [...el.children].filter((c) => c.localName === 'path'), main = paths[0], src = paths.map((p) => p.getAttribute('d')), shape = src.map(rings), fills = paths.map((p) => p.getAttribute('fill'));
    const cache = {}, pair = (i, j) => cache[i + '-' + j] ||= link(shape[i], shape[j]);
    let now = 0, run = null, last = { i: 0, j: 0, t: 1 };
    const draw = (i, j, t) => { last = { i, j, t }; main.setAttribute('d', t <= 0 ? src[i] : t >= 1 ? src[j] : pair(i, j).map(([a, b]) => 'M' + a.pts.map((p, k) => `${G.lerp(p[0], b.pts[k][0], t).toFixed(2)} ${G.lerp(p[1], b.pts[k][1], t).toFixed(2)}`).join('L') + (a.closed ? 'Z' : '')).join('')); };
    const paint = (i, ms) => { main.style.transition = `fill ${ms}ms`; if (fills[i]) main.style.fill = fills[i]; };
    const go = (j) => {
      if (j === now) return; if (run) run.cancel();
      const i = now; now = j; paint(j, G.reduced ? 0 : o.duration);
      el.dispatchEvent(new CustomEvent('gy-morph', { bubbles: true, detail: { index: j } }));
      // turning back halfway retraces the same path instead of jumping
      const back = last.t < 1 && last.i === j && last.j === i && last.t, ms = back ? o.duration * back : o.duration;
      return (run = G.tween(ms, (t) => (back ? draw(j, i, back * (1 - t)) : draw(i, j, t)), (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2)));
    };
    const ac = new AbortController(), next = () => go((now + 1) % paths.length); let off = () => {}, timer = 0;
    const host = el.closest('button, a, label, summary') || el, on = (t, f) => host.addEventListener(t, f, { signal: ac.signal });
    if (o.on === 'click') on('click', next);
    else if (o.on === 'hover') { on('pointerenter', () => go(1)); on('pointerleave', () => go(0)); on('focus', () => go(1)); on('blur', () => go(0)); }
    else if (o.on === 'scroll') {
      off = refit(() => { const k = Math.min(1, reach(el) / 0.8); return progress(el, ['cover', 0.25 * k, 0.8 * k], (p) => { const x = (G.reduced ? 1 : p) * (paths.length - 1), i = Math.min(paths.length - 2, Math.floor(x)); if (Math.round(x) !== now) { now = Math.round(x); paint(now, 300); } draw(i, i + 1, G.clamp((x - i) * 1.5 - 0.25)); }); });
    } else if (!G.reduced) off = onSeen(el, () => { let left = paths.length; const tick = () => { if (left-- > 0) { next(); timer = setTimeout(tick, o.duration + o.hold); } }; timer = setTimeout(tick, o.hold); });
    return () => { ac.abort(); off(); clearTimeout(timer); if (run) run.cancel(); main.setAttribute('d', src[0]); main.style.fill = main.style.transition = ''; };
  },
});
