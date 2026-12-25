import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';
import { cols, enter, focus, ground, num, wrap } from '../_kit.js';
import { params } from './item.json';
G.chart('radar', {
  params, height: (W) => Math.min(420, Math.max(290, W * 0.8)),
  render(c) {
    ground(c);
    const { x: xk, y } = cols(c), ys = y.slice(0, 3), rows = c.data, n = rows.length, max = c.params.max || (Math.max(0, d3.max(ys, (k) => d3.max(rows, (d) => num(d[k])))) || 1), cx = c.W / 2, cy = c.H / 2 + 4, R = Math.min(c.H / 2 - (rows.some((d) => c.measure(d[xk]) > 120) ? 46 : 34), c.W / 2 - 62), an = (i) => (i / n) * 2 * Math.PI, at = (i, r) => [cx + Math.sin(an(i)) * r, cy - Math.cos(an(i)) * r], poly = (f) => 'M' + rows.map((_, i) => at(i, f(i)).map((v) => v.toFixed(1)).join(',')).join('L') + 'Z';
    [0.25, 0.5, 0.75, 1].forEach((t) => c.svg.append(s('path', { d: poly(() => R * t), fill: t === 1 ? 'color-mix(in oklab, var(--gy-text) 3%, transparent)' : 'none', class: 'gy-grid-line' })));
    rows.forEach((d, i) => { const [a, b] = at(i, R), [lx, ly] = at(i, R + 14), sx = Math.sin(an(i)), anc = Math.abs(sx) < 0.15 ? 'middle' : sx > 0 ? 'start' : 'end', room = Math.min(120, anc === 'middle' ? 120 : (sx > 0 ? c.W - lx : lx)), ls = wrap(c, d[xk], room), up = Math.cos(an(i)); c.svg.append(s('line', { x1: cx, y1: cy, x2: a, y2: b, class: 'gy-grid-line' }), ...ls.map((t, k) => c.text(lx, ly + 4 + k * 15 - (up > 0.5 ? (ls.length - 1) * 15 : Math.abs(up) <= 0.5 ? (ls.length - 1) * 7.5 : -4), t, { 'text-anchor': anc, class: 'gy-ax is-2' }))); });
    [0.5, 1].forEach((t) => c.svg.append(c.text(cx + 9, cy - R * t + 14, c.fmt(max * t), { 'text-anchor': 'start', class: 'gy-ax gy-ch-halo' })));
    const r = (d, k) => (G.clamp((num(d[k]) || 0) / max)) * R;
    const sets = ys.map((k, j) => { const a = s('path', { fill: c.color(j), 'fill-opacity': ys.length === 1 ? 0.2 : 0.1, stroke: c.color(j), 'stroke-width': 2.25, 'stroke-linejoin': 'round' }), dots = s('g', {}, rows.map((d, i) => { const [x, y] = at(i, r(d, k)), g = s('g', {}, s('circle', { cx: x, cy: y, r: 4.5, fill: c.color(j), class: 'gy-ch-ring' }), s('circle', { cx: x, cy: y, r: 13, fill: 'transparent' })); c.inspect(g, () => [d[xk], ys.map((q, z) => ({ color: c.color(z), label: q, value: num(d[q]) ?? '값 없음' }))]); return g; })); c.svg.append(a); enter(c, 900 + j * 120, (t) => a.setAttribute('d', poly((i) => r(rows[i], k) * t))); return { key: k, nodes: [a, dots] }; });
    sets.forEach((x) => { c.svg.append(x.nodes[1]); c.fade(x.nodes[1], 650); });
    c.legend(ys.map((k, j) => ({ label: k, color: c.color(j) })), 'line'); focus(c, sets);
  },
});
