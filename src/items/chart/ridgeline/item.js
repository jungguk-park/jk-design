import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';
import { axisX, cols, fit, ground, kde, linTicks, num, uid } from '../_kit.js';
import { params } from './item.json';
G.chart('ridgeline', {
  params, height: (W, data) => { const k = Object.keys(data[0]).find((q) => typeof data[0][q] !== 'number'); return new Set(data.map((d) => d[k])).size * 40 + 84; },
  render(c) {
    ground(c);
    const { x: gk, y } = cols(c), names = [...new Set(c.data.map((d) => String(d[gk])))], V = names.map((n) => c.data.filter((d) => String(d[gk]) === n).map((d) => num(d[y[0]])).filter((v) => v != null)), all = V.flat(), pad = (d3.max(all) - d3.min(all)) * 0.06 || 1, L = Math.min(c.W * 0.26, Math.max(...names.map((n) => c.measure(n))) + 16), x = d3.scaleLinear([d3.min(all) - pad, d3.max(all) + pad], [L, c.W]), B = c.H - 28, step = 40, up = step * (1 + c.params.overlap), grid = d3.range(101).map((i) => x.domain()[0] + (x.domain()[1] - x.domain()[0]) * i / 100), D = V.map((v) => kde(v, grid, 0.8)), mx = d3.max(D, (d) => d3.max(d)), id = uid();
    c.svg.append(s('linearGradient', { id, gradientUnits: 'userSpaceOnUse', x1: L, x2: c.W, y1: 0, y2: 0 }, d3.range(6).map((i) => s('stop', { offset: i / 5, 'stop-color': c.seq(0.12 + 0.88 * i / 5) }))));
    axisX(c, linTicks(c, x, (c.W - L) / 80), c.H - 6, { grid: [16, B] });
    D.forEach((d, i) => {
      const base = B - (names.length - 1 - i) * step - 6, yy = (v) => base - (v / mx) * up, A = d3.area().x((_, j) => x(grid[j])).y0(base).y1(yy).curve(d3.curveBasis), ln = d3.line().x((_, j) => x(grid[j])).y(yy).curve(d3.curveBasis), med = d3.median(V[i]), body = s('g', {}, s('path', { d: A(d), fill: 'var(--ground)' }), s('path', { d: A(d), fill: `url(#${id})`, 'fill-opacity': 0.9 }), s('path', { d: ln(d), fill: 'none', stroke: 'var(--ground)', 'stroke-width': 2.5 })), g = s('g', {}, body, s('line', { x1: x(med), x2: x(med), y1: base, y2: yy(d[d3.leastIndex(grid, (q) => Math.abs(q - med))]), stroke: 'var(--ground)', 'stroke-width': 2, 'stroke-opacity': 0.85 }), c.text(L - 14, base - 5, fit(c, names[i], L - 14), { 'text-anchor': 'end', class: 'gy-ax is-2' }));
      c.inspect(g, () => [names[i], [{ label: '중앙값', value: +med.toFixed(1) }, { label: '가운데 절반', value: `${c.fmt(+d3.quantile(V[i], 0.25).toFixed(1))}~${c.val(+d3.quantile(V[i], 0.75).toFixed(1))}` }, { label: '범위', value: `${c.fmt(d3.min(V[i]))}~${c.val(d3.max(V[i]))}` }]]); c.svg.append(g); c.grow(body, 'y', base, i * 60);
    });
  },
});
