import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';
import { bar, before, cols, ground, ink, num, state } from '../_kit.js';
import { params } from './item.json';
G.chart('race', {
  params, height: (W, d, p) => Math.min(p.top, Object.keys(d[0]).length - 1) * 42 + 30,
  render(c) {
    ground(c);
    const { x, y: ys } = cols(c), P = c.params, rows = c.data, n = rows.length, top = Math.min(P.top, ys.length), st = state(c), T = 24, step = (c.H - T - 4) / top, h = step * 0.7, name = Math.min(c.W * 0.28, Math.max(...ys.map((k) => c.measure(k, 13))) + 14), room = Math.max(...rows.flatMap((d) => ys.map((k) => c.measure(c.val(num(d[k]) || 0), 13)))) * 1.08 + 14, inside = c.narrow;
    const L = inside ? 0 : name, axis = s('g'), when = c.text(c.W, c.H - 10, '', { 'text-anchor': 'end', class: 'gy-ax is-big', style: `font-size:${Math.min(c.narrow ? 34 : 64, (c.W * 0.5) / Math.max(...rows.map((d) => c.measure(String(d[x]), 1))))}px;fill:color-mix(in oklab,var(--gy-text) 22%,transparent)` }); c.svg.append(axis, when); c.svg.style.overflow = 'hidden';
    const items = ys.map((k, j) => { const f = c.color(j), p = s('path', { fill: f }), nm = c.text(inside ? 10 : L - 10, h / 2 + 5, k, { 'text-anchor': inside ? 'start' : 'end', class: 'gy-ax is-strong', style: `font-size:13px${inside ? `;fill:${ink(f)}` : ''}` }), v = c.text(0, h / 2 + 5, '', { 'text-anchor': 'start', class: 'gy-ax is-strong', style: 'font-size:13px' }), g = s('g', {}, p, nm, v); c.svg.append(g); return { k, g, p, v, nm, y: null }; });
    const draw = (t, dt) => {
      const i = Math.min(n - 1, Math.floor(t)), f = t - i, a = rows[i], b = rows[Math.min(n - 1, i + 1)], at = (k) => { const p = num(a[k]) || 0; return p + ((num(b[k]) || 0) - p) * f; }, vals = new Map(ys.map((k) => [k, at(k)])), max = Math.max(0, ...vals.values()) || 1, X = d3.scaleLinear([0, max], [L, c.W - room]);
      let edge = -1e9; axis.replaceChildren(...X.ticks(c.narrow ? 3 : 5).flatMap((q) => { const w = c.measure(c.fmt(q)) / 2, px = Math.max(X(q), w), free = px - w > edge + 8 && px + w <= c.W; if (free) edge = px + w; return [s('line', { x1: X(q), x2: X(q), y1: T - 6, y2: c.H, class: q ? 'gy-grid-line' : 'gy-base' }), ...(free ? [c.text(px, 11, c.fmt(q))] : [])]; }));
      [...items].sort((p, q) => vals.get(q.k) - vals.get(p.k)).forEach((o, r) => { const to = r; o.y = o.y == null || !dt ? to : o.y + (to - o.y) * (1 - Math.exp(-dt / 130)); const w = Math.max(3, X(vals.get(o.k)) - L); o.g.setAttribute('transform', `translate(0,${(T + 4 + o.y * step).toFixed(2)})`); o.g.style.opacity = G.clamp(top - o.y); o.p.setAttribute('d', bar(L, 0, w, h, 4, 'right')); const tight = inside && w < c.measure(o.k, 13) + 22; o.nm.setAttribute('visibility', 'visible'); if (inside) { o.nm.setAttribute('x', tight ? w + 8 : 10); o.nm.style.fill = tight ? 'var(--gy-text)' : ''; } o.v.setAttribute('x', L + w + 8 + (tight ? c.measure(o.k, 13) + 8 : 0)); o.v.textContent = c.val(f && f < 1 ? Math.round(vals.get(o.k)) : num(a[o.k]) || 0); });
      when.textContent = rows[Math.min(n - 1, Math.round(t))][x];
    };
    st.t ??= G.reduced ? n - 1 : 0; st.play ??= !G.reduced; let raf = 0, last = 0, seen = false;
    const range = G.h('input', { type: 'range', min: 0, max: n - 1, step: 'any', 'aria-label': '시점 이동' }), btn = G.h('button', { type: 'button', onclick: () => { st.play = !st.play || st.t >= n - 1; if (st.play && st.t >= n - 1) st.t = 0; sync(); } }), end = G.h('output', { style: 'min-width:4em;max-width:40%;text-align:end;font-variant-numeric:tabular-nums' });
    const show = (dt) => { draw(st.t, dt); range.value = st.t; const t = String(rows[Math.min(n - 1, Math.round(st.t))][x]); if (end.textContent !== t) { end.textContent = t; range.setAttribute('aria-valuetext', t); } };
    const tick = (now) => { const dt = G.clamp(now - last, 0, 64); last = now; if (st.play) { st.t = Math.min(n - 1, st.t + dt / P.step); if (st.t >= n - 1) { st.play = false; sync(); } } show(dt); const settle = items.some((o) => Math.abs(o.y - Math.round(o.y)) > 0.004); raf = seen && (st.play || settle) ? requestAnimationFrame(tick) : 0; };
    const sync = () => { btn.setAttribute('aria-label', st.play ? '멈춤' : '재생'); btn.innerHTML = G.svg(st.play ? 'pause' : 'play'); if (!raf && seen) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    range.addEventListener('input', () => { st.t = +range.value; st.play = false; sync(); if (G.reduced) show(0); }); before(c, G.h('div', { class: 'gy-ch-ctl' }, btn, range, end));
    show(0); sync(); c.off(G.inView(c.svg, (on) => { seen = on; if (on) sync(); }, { both: true, threshold: 0.2 })); c.off(() => { seen = false; cancelAnimationFrame(raf); });
  },
});
