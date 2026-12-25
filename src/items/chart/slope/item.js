import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';
import { axisX, cols, dodge, fit, focus, ground, linTicks, num } from '../_kit.js';
import { params } from './item.json';
G.chart('slope', {
  params, height: (W, d, p) => (p.mode === 'dumbbell' ? d.length * 42 + 30 : Math.max(280, d.length * 34 + 60)),
  render(c) {
    ground(c);
    const { x, y } = cols(c), [a, b] = y, P = c.params, hl = P.highlight, rows = c.data.map((d) => ({ name: String(d[x]), a: num(d[a]), b: num(d[b]) })).filter((d) => d.a != null && d.b != null), col = (d) => (hl ? (d.name === hl ? c.color(0) : 'var(--gy-text-3)') : d.b >= d.a ? c.color(0) : c.color(1)), on = (d) => !hl || d.name === hl, info = (d) => [d.name, [{ label: a, value: d.a }, { color: col(d), label: b, value: d.b }, { label: '변화', value: `${d.b >= d.a ? '+' : '−'}${c.val(Math.abs(+(d.b - d.a).toFixed(4)))}` }]];
    if (P.mode === 'dumbbell') {
      if (P.sort) rows.sort((p, q) => (q.b - q.a) - (p.b - p.a));
      const L = Math.min(c.W * 0.32, Math.max(...rows.map((d) => c.measure(d.name))) + 14), all = rows.flatMap((d) => [d.a, d.b]), B = c.H - 26, /* the value label hangs off the new end, so both margins hold it */
        lab = (up) => Math.max(14, ...rows.filter((d) => (d.b >= d.a) === up).map((d) => c.measure(c.fmt(d.b)) * 1.06 + 22)), X = d3.scaleLinear(d3.extent(all), [L + lab(false), c.W - lab(true)]).nice(5), step = B / rows.length; axisX(c, linTicks(c, X, c.W / 90), c.H - 6, { grid: [0, B] });
      rows.forEach((d, i) => { const cy = step * (i + 0.5), dir = d.b >= d.a ? 1 : -1, f = col(d), g = s('g', { opacity: on(d) ? 1 : 0.55 }, s('rect', { x: 0, y: step * i, width: c.W, height: step, fill: 'transparent' }), c.text(L, cy + 4, fit(c, d.name, L - 4), { 'text-anchor': 'end', class: 'gy-ax is-2' })), ln = s('line', { x1: X(d.a), x2: X(d.b), y1: cy, y2: cy, stroke: f, 'stroke-width': 3, 'stroke-opacity': 0.45 }); g.append(ln, s('circle', { cx: X(d.a), cy, r: 5, fill: 'var(--ground)', stroke: f, 'stroke-width': 2 }), s('circle', { cx: X(d.b), cy, r: 6.5, fill: f }), c.text(X(d.b) + dir * 13, cy + 4, c.fmt(d.b), { 'text-anchor': dir > 0 ? 'start' : 'end', class: 'gy-ax is-strong gy-ch-halo' })); c.inspect(g, () => info(d)); c.svg.append(g); c.grow(ln, 'x', X(d.a), i * 60); });
      c.legend([{ label: a, color: 'var(--gy-text-2)', kind: 'ring' }, { label: b, color: 'var(--gy-text-2)' }], 'dot'); return;
    }
    const B = c.H - 12, T = 44, [lo, hi] = d3.extent(rows.flatMap((d) => [d.a, d.b])),
      /* a small change must not look like a cliff: the axis spans at least a quarter of the largest value */
      room = Math.max(0, Math.max(Math.abs(lo), Math.abs(hi)) * 0.25 - (hi - lo)) / 2, Y = d3.scaleLinear([lo - room, hi + room], [B - 4, T + 4]), nw = Math.max(...rows.map((d) => c.measure(d.name) * 1.06)), vw = Math.max(...rows.flatMap((d) => [d.a, d.b]).map((v) => c.measure(c.fmt(v)))), side = c.narrow ? vw + 14 : Math.min(c.W * 0.34, nw + vw + 26), rs = Math.min(c.W * 0.42, nw + vw + 26), w = c.W - side - rs, mw = Math.min(w, 460), x0 = side + (w - mw) / 2, x1 = x0 + mw;
    [[x0, a], [x1, b]].forEach(([q, t]) => c.svg.append(s('line', { x1: q, x2: q, y1: T - 12, y2: B + 8, class: 'gy-grid-line' }), c.text(q, 16, t, { class: 'gy-ax is-strong' })));
    const lft = dodge(rows.map((d) => ({ d, y: Y(d.a) })), 17, T, B), rgt = dodge(rows.map((d) => ({ d, y: Y(d.b) })), 17, T, B), sets = [];
    [...rows.keys()].sort((p, q) => on(rows[p]) - on(rows[q])).forEach((i) => { const d = rows[i], f = col(d), l = lft[i], r = rgt[i], cls = on(d) ? 'gy-ax is-strong' : 'gy-ax', ln = s('line', { x1: x0, y1: l.y, x2: x1, y2: r.y, stroke: f, 'stroke-width': hl && on(d) ? 3 : 2, 'stroke-opacity': on(d) ? 1 : 0.5 }), g = s('g', {}, s('line', { x1: x0, y1: l.y, x2: x1, y2: r.y, stroke: 'transparent', 'stroke-width': 16 }), ln, s('circle', { cx: x0, cy: l.y, r: 4.5, fill: f, class: 'gy-ch-ring' }), s('circle', { cx: x1, cy: r.y, r: 4.5, fill: f, class: 'gy-ch-ring' }), c.text(x0 - 12, l.ly + 4, c.narrow ? c.fmt(d.a) : `${fit(c, d.name, x0 - vw - 24)}  ${c.fmt(d.a)}`, { 'text-anchor': 'end', class: 'gy-ax is-2' }), c.text(x1 + 12, r.ly + 4, fit(c, `${c.fmt(d.b)}  ${d.name}`, rs - 14), { 'text-anchor': 'start', class: cls }), [[x0, l, -1], [x1, r, 1]].map(([q, o, k]) => (Math.abs(o.ly - o.y) > 4 ? s('path', { d: `M${q + k * 5},${o.y}L${q + k * 10},${o.ly}`, class: 'gy-ch-lead' }) : null))); c.inspect(g, () => info(d)); c.svg.append(g); c.draw(ln, i * 60); sets.push({ key: d.name, nodes: [g], on: [g] }); });
    if (!hl) c.legend([{ label: '늘어남', color: c.color(0) }, { label: '줄어듦', color: c.color(1) }], 'line'); focus(c, sets, false);
  },
});
