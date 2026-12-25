import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';
import { bar, cols, fit, ground, list, num } from '../_kit.js';
import { params } from './item.json';
const flat = (W, n) => W < 520 && n > 5;
G.chart('waterfall', {
  params, height: (W, d) => (flat(W, d.length) ? d.length * 38 + 8 : Math.round(G.clamp(W * 0.42, 260, 380))),
  render(c) {
    ground(c);
    const { x, y } = cols(c), tot = list(c.params.totals), h = flat(c.W, c.data.length); let run = 0;
    const rows = c.data.map((d, i) => { const name = String(d[x]), v = num(d[y[0]]), total = tot.length ? tot.includes(name) : i === 0; if (total) { const t = v ?? run; run = t; return { name, a: 0, b: t, v: t, total }; } const a = run; run += v || 0; return { name, a, b: run, v: v || 0 }; });
    const sg = (d) => (d.total ? c.val(d.v) : (d.v > 0 ? '+' : d.v < 0 ? '−' : '') + c.val(Math.abs(d.v))), v = d3.scaleLinear([Math.min(0, d3.min(rows, (d) => Math.min(d.a, d.b))), d3.max(rows, (d) => Math.max(d.a, d.b))], [0, 1]).nice(5), n = rows.length, names = d3.range(n), up = c.color(0), dn = c.color(1), fill = (d) => (d.total ? 'var(--gy-text-2)' : d.v >= 0 ? up : dn);
    let band;
    if (h) { const L = Math.min(c.W * 0.34, Math.max(...rows.map((d) => c.measure(d.name))) + 10), R = Math.max(...rows.map((d) => c.measure(sg(d)))) + 12; v.range([L, c.W - R]); band = d3.scaleBand(names, [0, c.H]).padding(0.34); rows.forEach((d, i) => c.svg.append(c.text(L - 8, band(i) + band.bandwidth() / 2 + 4, fit(c, d.name, L - 8), { 'text-anchor': 'end', class: d.total ? 'gy-ax is-strong' : 'gy-ax' }))); c.svg.append(s('line', { x1: v(0), x2: v(0), y1: 0, y2: c.H, class: 'gy-base' })); }
    else { v.range([c.H - 28, 24]); const L = c.yPad(v); c.yAxis(v, L, c.W); band = d3.scaleBand(names, [L, c.W]).paddingInner(0.34).paddingOuter(0.15); rows.forEach((d, i) => c.svg.append(c.text(band(i) + band.bandwidth() / 2, c.H - 8, fit(c, d.name, band.step() - 6), { class: d.total ? 'gy-ax is-strong' : 'gy-ax' }))); }
    const bw = Math.min(band.bandwidth(), h ? 24 : 64), off = (band.bandwidth() - bw) / 2;
    rows.forEach((d, i) => {
      const p = band(i) + off, lo = Math.min(v(d.a), v(d.b)), len = Math.max(2, Math.abs(v(d.b) - v(d.a))), pos = d.b >= d.a, node = s('path', { d: h ? bar(lo, p, len, bw, 4, pos ? 'right' : 'left') : bar(p, lo, bw, len, 4, pos ? 'up' : 'down'), fill: fill(d) });
      if (i < n - 1) { const e = v(d.b), q = band(i + 1) + off; c.svg.append(h ? s('line', { x1: e, x2: e, y1: p + bw, y2: q, class: 'gy-ch-lead' }) : s('line', { x1: p + bw, x2: q, y1: e, y2: e, class: 'gy-ch-lead' })); }
      c.inspect(node, () => [d.name, [{ color: fill(d), label: d.total ? '합계' : d.v >= 0 ? '늘어남' : '줄어듦', value: sg(d) }, ...(d.total ? [] : [{ label: '지금까지', value: d.b }])]]); c.svg.append(node); c.grow(node, h ? 'x' : 'y', v(d.a), i * 90);
      const txt = sg(d), t = h ? c.text(Math.max(v(d.a), v(d.b)) + 7, p + bw / 2 + 4, txt, { 'text-anchor': 'start', class: 'gy-ax is-strong gy-ch-halo' }) : c.measure(txt) < band.step() ? c.text(p + bw / 2, lo - 7, txt, { class: 'gy-ax is-strong' }) : null; if (t) { c.svg.append(t); c.fade(t, 250 + i * 90); }
    });
    if (rows.some((d) => !d.total && d.v > 0) && rows.some((d) => !d.total && d.v < 0)) c.legend([{ label: '늘어남', color: up }, { label: '줄어듦', color: dn }, { label: '합계', color: 'var(--gy-text-2)' }]);
  },
});
