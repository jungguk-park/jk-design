import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';
import { cols, fit, ground, num, size, uid } from '../_kit.js';
import { params } from './item.json';
G.chart('pictogram', {
  params, height: 200,
  render(c) {
    ground(c);
    const { x, y } = cols(c), P = c.params, icon = P.icon, hl = P.highlight, el = c.el;
    if (!G.icons[icon]) G.load(`icons/${icon[0]}.js`).then(() => G.icons[icon] && el.isConnected && c.redraw(), () => {});
    const rows = c.data.map((d) => ({ n: String(d[x]), v: num(d[y[0]]) || 0 })), per = P.per, tot = P.total, most = tot || Math.ceil(d3.max(rows, (d) => d.v) / per), top = c.narrow, L = top ? 0 : Math.min(c.W * 0.3, Math.max(...rows.map((d) => c.measure(d.n, 14))) + 20), R = Math.max(...rows.map((d) => c.measure(tot ? `${tot}${c.unit} 중 ${c.val(d.v)}` : c.val(d.v), 14))) * 1.06 + 16, room = c.W - L - (top ? 0 : R), cell = G.clamp(room / most, 22, 38), nc = Math.max(1, Math.min(most, Math.floor(room / cell))), sz = cell * 0.84; let Y = top ? 0 : 4;
    rows.forEach((d, i) => {
      const n = d.v / per, all = tot || Math.ceil(n), lines = Math.ceil(all / nc), y0 = Y + (top ? 24 : 0), f = hl && hl !== d.n ? 'var(--gy-text-3)' : c.color(0), g = s('g', {}, s('rect', { x: 0, y: Y, width: c.W, height: lines * cell + (top ? 24 : 0), fill: 'transparent' }));
      const one = (k, part, ghost) => { const px = L + (k % nc) * cell, py = y0 + Math.floor(k / nc) * cell + (cell - sz) / 2, col = ghost ? 'color-mix(in oklab, var(--gy-text) 14%, var(--ground))' : f, q = s('g', { transform: `translate(${px},${py}) scale(${sz / 24})`, fill: P.solid ? col : 'none', stroke: col, 'stroke-width': P.solid ? 1.4 : 1.9, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }); q.innerHTML = G.icons[icon] || '<rect x="4" y="4" width="16" height="16" rx="4"/>'; const w = s('g', {}, q); if (part < 1) { const id = uid(); w.append(s('clipPath', { id }, s('rect', { x: px, y: py, width: sz * part, height: sz }))); q.remove(); w.append(s('g', { 'clip-path': `url(#${id})` }, q)); } g.append(w); if (!ghost) c.fade(w, i * 120 + k * 28); };
      for (let k = 0; k < all; k++) { const part = G.clamp(n - k); if (part < 1) one(k, 1, true); if (part > 0.02) one(k, part, false); }
      const val = tot ? `${tot}${c.unit} 중 ${c.val(d.v)}` : c.val(d.v), mid = y0 + (lines * cell) / 2 + 5; g.append(c.text(top ? 0 : L - 16, top ? Y + 14 : mid, fit(c, d.n, top ? c.W - R : L - 16, 14), { 'text-anchor': top ? 'start' : 'end', class: 'gy-ax is-name' }), c.text(top ? c.W : L + Math.min(all, nc) * cell + 10, top ? Y + 14 : mid, val, { 'text-anchor': top ? 'end' : 'start', class: 'gy-ax is-name is-strong' }));
      c.inspect(g, () => [d.n, [{ color: f, label: y[0], value: val }]]); c.svg.append(g); Y = y0 + lines * cell + (top ? 14 : 12);
    });
    if (!tot && per !== 1) { c.svg.append(c.text(L, Y + 12, `그림 하나는 ${c.val(per)}`, { 'text-anchor': 'start' })); Y += 24; }
    size(c, c.W, Y);
  },
});
