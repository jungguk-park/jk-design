import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';
import { attr, axisX, cols, ground, linTicks, list, num, place } from '../_kit.js';
import { params } from './item.json';
G.chart('scatter', {
  params, height: (W) => Math.round(G.clamp(W * 0.6, 300, 440)),
  render(c) {
    ground(c);
    const k = cols(c), P = c.params, nameK = attr(c, 'name', k.x), xk = attr(c, 'x', k.y[0]), yk = list(attr(c, 'y'))[0] || k.y.find((q) => q !== xk), sk = attr(c, 'size'), gk = attr(c, 'group');
    const rows = c.data.filter((d) => num(d[xk]) != null && num(d[yk]) != null), groups = gk ? [...new Set(rows.map((d) => String(d[gk])))] : [''], B = c.H - 46, T = 26;
    const span = (k) => { const [a, b] = d3.extent(rows, (d) => d[k]), p = (b - a || 1) * (sk ? 0.09 : 0.04); return [a >= 0 ? Math.max(0, a - p) : a - p, b + p]; };
    const x = d3.scaleLinear(span(xk), [0, 1]), y = d3.scaleLinear(span(yk), [B, T]).nice(5), L = c.yPad(y);
    x.range([L + 8, c.W - 14]); c.yAxis(y, L, c.W); axisX(c, linTicks(c, x, c.W / 90), B + 20, { grid: [T, B] });
    c.svg.append(c.text(0, 11, yk, { 'text-anchor': 'start', class: 'gy-ax is-2' }), c.text(c.W, c.H - 4, xk + ' →', { 'text-anchor': 'end', class: 'gy-ax is-2' }));
    const r = sk ? d3.scaleSqrt([0, Math.max(0, d3.max(rows, (d) => num(d[sk]) || 0)) || 1], [0, c.narrow ? 18 : 28]) : null, quad = list(P.quadrants), taken = [];
    if (quad.length === 4) {
      const mid = list(attr(c, 'mid')).map(Number), mx = x(mid[0] ?? d3.median(rows, (d) => d[xk])), my = y(mid[1] ?? d3.median(rows, (d) => d[yk]));
      c.svg.append(s('line', { x1: mx, x2: mx, y1: T, y2: B, class: 'gy-ch-lead' }), s('line', { x1: L, x2: c.W, y1: my, y2: my, class: 'gy-ch-lead' }), ...quad.map((t, i) => c.text(i % 2 ? c.W - 6 : L + 8, i < 2 ? T + 16 : B - 9, t, { 'text-anchor': i % 2 ? 'end' : 'start', class: 'gy-ax is-strong gy-ch-halo', style: 'fill:var(--gy-text-3)' })));
      quad.forEach((t, i) => { const w = c.measure(t) * 1.06, a = i % 2 ? c.W - 6 - w : L + 8, b = i < 2 ? T + 16 : B - 9; taken.push([a, b - 12, a + w, b + 4]); });
    }
    if (P.trend && rows.length > 2 && d3.deviation(rows, (d) => d[xk])) {
      const ax = d3.mean(rows, (d) => d[xk]), ay = d3.mean(rows, (d) => d[yk]), b = d3.sum(rows, (d) => (d[xk] - ax) * (d[yk] - ay)) / d3.sum(rows, (d) => (d[xk] - ax) ** 2), a = ay - b * ax, r2 = d3.sum(rows, (d) => (a + b * d[xk] - ay) ** 2) / d3.sum(rows, (d) => (d[yk] - ay) ** 2);
      const e = d3.extent(rows, (d) => d[xk]).map((v) => Math.min(Math.max(v, b ? Math.min((y.domain()[0] - a) / b, (y.domain()[1] - a) / b) : v), b ? Math.max((y.domain()[0] - a) / b, (y.domain()[1] - a) / b) : v)), ln = s('line', { x1: x(e[0]), y1: y(a + b * e[0]), x2: x(e[1]), y2: y(a + b * e[1]), class: 'gy-ch-ref' });
      c.svg.append(ln, c.text(c.W, 11, `추세선 설명력 ${Math.round(r2 * 100)}%`, { 'text-anchor': 'end', class: 'gy-ax is-2' })); c.fade(ln, 700);
    }
    const pts = rows.map((d) => ({ d, x: x(d[xk]), y: y(d[yk]), r: r ? Math.max(4, r(Math.max(0, num(d[sk]) || 0))) : 5, j: groups.indexOf(gk ? String(d[gk]) : '') })).sort((a, b) => b.r - a.r), many = rows.length > 60;
    pts.forEach((p, i) => {
      const f = c.color(p.j), dot = s('circle', { cx: p.x, cy: p.y, r: p.r, fill: f, 'fill-opacity': r ? 0.72 : many ? 0.6 : 0.92, class: many ? '' : 'gy-ch-ring', style: many ? '' : 'stroke-width:1.5' }), g = s('g', {}, dot, s('circle', { cx: p.x, cy: p.y, r: Math.max(12, p.r), fill: 'transparent' }));
      c.inspect(g, () => [typeof p.d[nameK] === 'number' ? '' : p.d[nameK], [...(gk ? [{ color: f, label: gk, value: String(p.d[gk]) }] : []), ...[xk, yk, sk].filter(Boolean).map((q) => ({ label: q, value: c.fmt(p.d[q]) }))]]);
      if (c.animate) { dot.style.transformOrigin = `${p.x}px ${p.y}px`; dot.animate([{ transform: 'scale(0)' }, { transform: 'none' }], { duration: 500, delay: Math.min(600, (p.x - L) * 0.8), easing: 'cubic-bezier(.2,1.4,.4,1)', fill: 'backwards' }); }
      c.svg.append(g);
    });
    const want = P.labels === 'none' ? [] : P.labels === 'auto' ? (many ? [] : rows.map((d) => String(d[nameK]))) : list(P.labels);
    if (typeof rows[0]?.[nameK] === 'string') place(c, pts.map((p) => ({ ...p, text: want.includes(String(p.d[nameK])) ? String(p.d[nameK]) : '' })), [L, T, c.W, B], 12, taken).forEach((q) => { const t = c.text(q.x, q.y, q.p.text, { 'text-anchor': q.an, class: 'gy-ax is-2 gy-ch-halo', 'pointer-events': 'none' }); c.svg.append(t); c.fade(t, 700); });
    c.legend(groups.map((g, j) => ({ label: g, color: c.color(j) })), 'dot');
  },
});
