import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';
import { attr, bar, clearSpot, fit, ground, ink, pairs, tint } from '../_kit.js';
import { params } from './item.json';
G.chart('bar', {
  params,
  height: (W, data, p) => p.orient === 'h' ? data.length * (p.stack ? 40 : 44) + 24 : Math.round(G.clamp(W * 0.5, 220, 380)),
  render(c) {
    ground(c);
    const { x: xk, y: ys } = c.series(), h = c.params.orient === 'h', st = c.params.stack && ys.length > 1, hl = c.params.highlight, limits = pairs(attr(c, 'limit')).map(([t, v]) => [t, +v]), lv = limits.map((l) => l[1]), color = (j) => c.color(ys.length > 1 ? j : 0, ys.length), shapes = [], texts = [];
    const rows = c.params.sort ? [...c.data].sort((a, b) => d3.sum(ys, (k) => b[k]) - d3.sum(ys, (k) => a[k])) : c.data;
    const pos = (d) => d3.sum(ys, (k) => Math.max(0, d[k])), neg = (d) => d3.sum(ys, (k) => Math.min(0, d[k]));
    const max = Math.max(...lv, d3.max(rows, st ? pos : (d) => d3.max(ys, (k) => d[k]))), min = Math.min(0, ...lv, d3.min(rows, st ? neg : (d) => d3.min(ys, (k) => d[k])));
    const names = rows.map((d) => String(d[xk])), direct = ys.length === 1 && rows.length <= 12;
    const v = d3.scaleLinear([min, Math.max(0, max) || (min ? 0 : 1)], [0, 1]).nice(5);
    let band, base, v0 = 0, lines = 0; const ups = []; const at = d3.range(rows.length); /* placed by row, so repeated names stay apart */
    if (h) { const L = Math.min(c.W * 0.4, Math.max(...names.map((n) => c.measure(n, 12))) + 12), lft = direct && min < 0 ? Math.max(...rows.map((d) => (d[ys[0]] < 0 ? c.measure(c.val(d[ys[0]])) : 0))) + 14 : 0, R = direct ? Math.max(...rows.map((d) => c.measure(c.val(d[ys[0]])))) + 14 : st ? Math.max(...rows.map((d) => c.measure(c.val(pos(d))))) + 14 : 12; v.range([L + lft, c.W - R]); /* names of the limits stand above the bars, on a second line when they would meet */ let end = -1e9; [...limits].sort((a, b) => a[1] - b[1]).forEach(([n, a]) => { const str = `${n} ${c.val(a)}`, w = c.measure(str) / 2, x = G.clamp(v(a), w, c.W - w), row = x - w < end + 10 ? 1 : 0; end = Math.max(end, x + w); lines = Math.max(lines, row + 1); ups.push([a, 17 * row]); texts.push(c.text(x, 12 + 17 * row, str, { class: 'gy-ax is-2' })); }); band = d3.scaleBand(at, [lines * 17 + (lines ? 4 : 0), c.H - (direct ? 0 : 22)]).paddingInner(0.32).paddingOuter(0.12); names.forEach((n, i) => c.svg.append(c.text(L - 10, band(i) + band.bandwidth() / 2 + 4, fit(c, n, L - 10), { 'text-anchor': 'end' }))); if (!direct) v.ticks(5).forEach((t) => c.svg.append(s('line', { x1: v(t), x2: v(t), y1: 0, y2: c.H - 22, class: 'gy-grid-line' }), c.text(v(t), c.H - 6, c.fmt(t)))); base = v(0); c.svg.append(s('line', { x1: base, x2: base, y1: 0, y2: c.H - (direct ? 0 : 22), class: 'gy-base' })); }
    else { const top = direct || st ? 22 : 8; v.range([c.H - 28, top]); const L = v0 = c.yPad(v); c.yAxis(v, L, c.W); band = d3.scaleBand(at, [L, c.W]).paddingInner(ys.length > 1 && !st ? 0.24 : 0.38).paddingOuter(0.16); c.xAxis(names.map((n) => fit(c, n, Math.max(48, band.step() - 10))), (i) => band(i) + band.bandwidth() / 2, c.H - 8, band.step()); base = v(0); }
    const whole = rows.every((d) => Math.abs(pos(d) - 100) < 0.6 && !neg(d)); /* shares: a column of 100% says nothing */
    const full = band.bandwidth(), cap = st || ys.length === 1 ? Math.min(full, h ? 26 : 56) : full, off = (full - cap) / 2, sub = st || ys.length === 1 ? cap : cap / ys.length;
    rows.forEach((d, i) => { let up = 0, dn = 0; ys.forEach((k, j) => {
      const val = +d[k] || 0, a = st ? (val >= 0 ? up : dn) : 0, b = a + val; if (st) val >= 0 ? (up = b) : (dn = b);
      const p0 = band(i) + off + (st || ys.length === 1 ? 0 : j * sub), size = sub - (ys.length > 1 && !st ? 2 : 0), gap = st && a ? 2 : 0, len = Math.max(0, Math.abs(v(b) - v(a)) - gap), lo = Math.min(v(a), v(b)) + ((h ? val >= 0 : val < 0) ? gap : 0);
      const last = !st || j === ys.length - 1, dir = !last ? '' : h ? (val >= 0 ? 'right' : 'left') : val >= 0 ? 'up' : 'down';
      const path = s('path', { d: h ? bar(lo, p0, len, size, 4, dir) : bar(p0, lo, size, len, 4, dir), fill: hl && names[i] !== hl ? tint(color(j), 34) : color(j) }); shapes.push(h ? [lo, p0, lo + len, p0 + size] : [p0, lo, p0 + size, lo + len]);
      c.inspect(path, () => [names[i], [{ color: color(j), label: k, value: val }]]); c.svg.append(path); c.grow(path, h ? 'x' : 'y', base, i * 30);
      if (direct) { const t = h ? c.text(val >= 0 ? v(b) + 8 : v(b) - 8, p0 + size / 2 + 4, c.val(val), { 'text-anchor': val >= 0 ? 'start' : 'end', class: 'gy-ax is-strong' }) : (c.measure(c.val(val)) < band.step() ? c.text(p0 + size / 2, val >= 0 ? v(b) - 8 : v(b) + 16, c.val(val), { class: 'gy-ax is-strong' }) : null); if (t) { c.svg.append(t); texts.push(t); c.fade(t, 350 + i * 30); } }
      if (st && rows.length <= 12 && (h ? len > c.measure(c.val(val)) + 12 : len > 20 && size > c.measure(c.val(val)) + 6)) { const f = hl && names[i] !== hl ? tint(color(j), 34) : color(j), t = c.text(h ? lo + len / 2 : p0 + size / 2, h ? p0 + size / 2 + 4 : lo + len / 2 + 4, c.val(val), { style: `fill:${ink(f)}`, 'pointer-events': 'none' }); c.svg.append(t); c.fade(t, 350 + i * 30); }
    });
      if (st && rows.length <= 12 && !whole) { const sum = c.val(up + dn), t = h ? c.text(v(up) + 8, band(i) + full / 2 + 4, sum, { 'text-anchor': 'start', class: 'gy-ax is-strong' }) : c.measure(sum) < band.step() ? c.text(band(i) + full / 2, v(up) - 8, sum, { class: 'gy-ax is-strong' }) : null; if (t) { c.svg.append(t); texts.push(t); c.fade(t, 350 + i * 30); } }
    });
    c.legend(ys.map((k, j) => ({ label: k, color: color(j) })));
    if (!limits.length) return;
    /* the line lies over the bars and under the numbers. Its name stands in an empty spot, or in the legend */
    if (h) ups.forEach(([a, up]) => c.svg.append(s('line', { x1: v(a), x2: v(a), y1: 17 + up, y2: c.H - (direct ? 0 : 22), class: 'gy-ch-ref' }))); else limits.forEach(([, a]) => { const p = v(a); c.svg.append(s('line', { x1: v0, x2: c.W, y1: p, y2: p, class: 'gy-ch-ref' })); });
    texts.forEach((t) => { t.classList.add('gy-ch-halo'); c.svg.append(t); const m = c.measure(t.textContent, 13) / 2, x = +t.getAttribute('x'), y = +t.getAttribute('y'); shapes.push([x - m, y - 12, x + m, y + 4]); });
    if (h) return; const extra = []; limits.forEach(([t, a]) => { const str = `${t} ${c.val(a)}`, w = c.measure(str), at = clearSpot(v0 + 4, c.W, v(a), w, (l, p, r, q) => shapes.some((u) => l < u[2] && r > u[0] && p - 3 < u[3] && q + 3 > u[1]) || lv.some((o) => o !== a && v(o) > p && v(o) < q), 0, c.H - 28); if (at) { shapes.push([at.x, at.y - 12, at.x + w, at.y + 4]); c.svg.append(c.text(at.x, at.y, str, { 'text-anchor': 'start', class: 'gy-ax is-2 gy-ch-halo' })); } else extra.push({ label: str, color: 'var(--gy-text-2)', kind: 'dash' }); });
    if (extra.length) c.legend(Object.assign(extra, { force: true }));
  },
});
