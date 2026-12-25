import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';
import { axisX, bar, enter, ground, kde, linTicks, values } from '../_kit.js';
import { params } from './item.json';
G.chart('histogram', {
  params,
  render(c) {
    ground(c);
    const v = values(c), P = c.params, [lo, hi] = d3.extent(v), dom = lo === hi ? [lo - 1, hi + 1] : [lo, hi], k = P.bins || Math.min(c.narrow ? 14 : 30, d3.thresholdFreedmanDiaconis(v, ...dom) || 10), x = d3.scaleLinear(dom, [0, 1]).nice(k), bins = d3.bin().domain(x.domain()).thresholds(x.ticks(k))(v).filter((b) => b.x1 > b.x0);
    const B = c.H - 28, T = P.mark === 'none' ? 10 : 28, y = d3.scaleLinear([0, d3.max(bins, (b) => b.length)], [B, T]).nice(5), L = c.yPad(y); x.range([L + 6, c.W - 8]);
    c.yAxis(y, L, c.W); axisX(c, linTicks(c, x, c.W / 80), c.H - 8);
    bins.forEach((b, i) => { const a = x(b.x0) + 1, w = Math.max(1, x(b.x1) - x(b.x0) - 2), h = B - y(b.length), hit = s('rect', { x: a - 1, y: T, width: w + 2, height: B - T, fill: 'transparent' }), p = s('path', { d: bar(a, y(b.length), w, h, 4, 'up'), fill: P.density ? `color-mix(in oklab, ${c.color(0)} 45%, var(--ground))` : c.color(0) }), g = s('g', {}, hit, h > 0 ? p : null);
      c.inspect(g, () => [`${c.fmt(b.x0)}~${c.val(b.x1)}`, [{ color: c.color(0), label: P.count, value: c.fmt(b.length) + '건' }, { label: '비중', value: ((b.length / v.length) * 100).toFixed(1) + '%' }]]); c.svg.append(g); c.grow(p, 'y', B, i * 22); });
    if (P.density) { const grid = d3.range(121).map((i) => x.domain()[0] + (x.domain()[1] - x.domain()[0]) * i / 120), d = kde(v, grid, 0.55), step = bins[1] ? bins[1].x1 - bins[1].x0 : 1, p = s('path', { d: d3.line().x((_, i) => x(grid[i])).y((q) => Math.max(T - 6, y(q * v.length * step))).curve(d3.curveBasis)(d), fill: 'none', stroke: c.color(0), 'stroke-width': 2.5, 'stroke-linecap': 'round', 'pointer-events': 'none' }); c.svg.append(p); c.draw(p, 400); }
    if (P.mark !== 'none') { const m = P.mark === 'mean' ? d3.mean(v) : d3.median(v), px = x(m), t = `${P.mark === 'mean' ? '평균' : '중앙값'} ${c.val(+m.toFixed(1))}`, w = c.measure(t) / 2, g = s('g', { 'pointer-events': 'none' }, s('line', { x1: px, x2: px, y1: 20, y2: B, class: 'gy-ch-ref' }), c.text(G.clamp(px, L + w, c.W - w - 6), 12, t, { class: 'gy-ax is-strong' })); c.svg.append(g); c.fade(g, 700); }
  },
});
