import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';
import { axisX, cols, fit, focus, ground, ink, list, num } from '../_kit.js';
import { params } from './item.json';
G.chart('bump', {
  params, height: (W, d) => Math.max(220, (Object.keys(d[0]).length - 1) * 42 + 40),
  render(c) {
    ground(c);
    const { x, y: ys } = cols(c), P = c.params, hl = list(P.highlight), rows = c.data, n = rows.length, on = (k) => !hl.length || hl.includes(k);
    const rank = rows.map((d) => { if (P.input === 'rank') return Object.fromEntries(ys.map((k) => [k, num(d[k])])); const o = ys.filter((k) => num(d[k]) != null).sort((a, b) => d[b] - d[a]); return Object.fromEntries(ys.map((k) => [k, o.includes(k) ? o.indexOf(k) + 1 : null])); }), top = d3.max(rank, (r) => d3.max(ys, (k) => r[k]));
    const R = Math.min(c.W * 0.34, Math.max(...ys.map((k) => c.measure(k, 13))) * 1.06 + 26), r = c.narrow ? 9 : 12, x0 = r + 2, X = d3.scalePoint(d3.range(n), [x0, c.W - R]), Y = d3.scaleLinear([1, top], [r + 8, c.H - 30 - r]), col = (k) => { const h = hl.indexOf(k); return hl.length ? (h < 0 ? 'var(--gy-text-3)' : c.color(h)) : c.color(ys.indexOf(k)); };
    axisX(c, rows.map((d, i) => ({ x: X(i), t: String(d[x]) })), c.H - 6); const sets = [];
    [...ys].sort((a, b) => on(a) - on(b)).forEach((k) => {
      const f = col(k), pts = rank.map((q, i) => [X(i), q[k] == null ? null : Y(q[k])]), ln = s('path', { d: d3.line().defined((p) => p[1] != null).curve(d3.curveBumpX)(pts), fill: 'none', stroke: f, 'stroke-width': on(k) ? 4 : 2.5, 'stroke-linecap': 'round', 'stroke-opacity': on(k) ? 1 : 0.35 }), g = s('g', {}, ln), last = rank[n - 1][k];
      const dots = pts.map((p, i) => { if (p[1] == null) return null; const d = s('g', {}, s('circle', { cx: p[0], cy: p[1], r: on(k) ? r : r - 4, fill: on(k) ? f : 'color-mix(in oklab, var(--gy-text-3) 45%, var(--ground))', class: 'gy-ch-ring' }), on(k) ? c.text(p[0], p[1] + 4, String(rank[i][k]), { class: 'gy-ax is-strong', style: `fill:${ink(f)};font-size:${c.narrow ? 10 : 12}px` }) : null); c.inspect(d, () => [`${rows[i][x]}, ${k}`, [{ color: f, label: '순위', value: rank[i][k] + '위' }, ...(P.input === 'value' ? [{ label: '값', value: num(rows[i][k]) }] : [])]]); c.fade(d, 200 + i * (700 / n)); return d; }).filter(Boolean);
      g.append(...dots); if (last != null) g.append(c.text(X(n - 1) + r + 8, Y(last) + 4.5, fit(c, k, R - r - 10, 13), { 'text-anchor': 'start', class: on(k) ? 'gy-ax is-strong' : 'gy-ax', style: 'font-size:13px' })); c.svg.append(g); c.draw(ln); sets.push({ key: k, nodes: [g], on: [g, ...dots] });
    });
    focus(c, sets, false);
  },
});
