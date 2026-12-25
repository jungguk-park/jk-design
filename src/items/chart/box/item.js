import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';
import { attr, axisX, cols, fit, ground, kde, linTicks, num, tint } from '../_kit.js';
import { params } from './item.json';
const groupsOf = (data, gk) => new Set(data.map((d) => d[gk])).size;
G.chart('box', {
  params, height: (W, data, p) => groupsOf(data, Object.keys(data[0]).find((k) => typeof data[0][k] !== 'number')) * (p.points || p.mode === 'violin' ? 76 : 56) + 34,
  render(c) {
    ground(c);
    const { x: gk, y } = cols(c), vk = y[0], P = c.params, names = [...new Set(c.data.map((d) => String(d[gk])))], G2 = names.map((n) => c.data.filter((d) => String(d[gk]) === n).map((d) => num(d[vk])).filter((v) => v != null).sort(d3.ascending));
    const all = G2.flat(), lbl = Math.min(c.W * 0.3, Math.max(...names.map((n) => c.measure(n))) + 14), B = c.H - 30, x = d3.scaleLinear(d3.extent(all), [lbl + 8, c.W - 14]).nice(6), step = B / names.length, col = c.color(0), rnd = G.rand(7);
    axisX(c, linTicks(c, x, c.W / 90), c.H - 8, { grid: [0, B] });
    const peak = P.mode === 'violin' ? G2.map((v) => { const pad = (x.domain()[1] - x.domain()[0]) * 0.04, grid = d3.range(61).map((i) => Math.max(x.domain()[0], v[0] - pad) + (Math.min(x.domain()[1], v[v.length - 1] + pad) - Math.max(x.domain()[0], v[0] - pad)) * i / 60); return { grid, d: kde(v, grid) }; }) : [], mx = d3.max(peak, (p) => d3.max(p.d));
    G2.forEach((v, i) => {
      const q = [0.25, 0.5, 0.75].map((p) => d3.quantileSorted(v, p)), iqr = q[2] - q[0], lo = v.find((a) => a >= q[0] - 1.5 * iqr), hi = v.findLast((a) => a <= q[2] + 1.5 * iqr), out = v.filter((a) => a < lo || a > hi), dim = attr(c, 'highlight') && attr(c, 'highlight') !== names[i], f = dim ? 'var(--gy-text-3)' : col;
      const rain = P.points || P.mode === 'violin', cy = step * i + step * (rain ? 0.46 : 0.5), h = P.mode === 'violin' ? 7 : Math.min(24, step * 0.42), g = s('g', {}, s('rect', { x: 0, y: step * i, width: c.W, height: step, fill: 'transparent' }));
      if (P.mode === 'violin') { const k = peak[i], up = step * 0.36, a = s('path', { d: d3.area().x((_, j) => x(k.grid[j])).y0(cy - 5).y1((d) => cy - 5 - (d / mx) * up).curve(d3.curveBasis)(k.d), fill: tint(f, 55) }); g.append(a); c.grow(a, 'y', cy - 5, i * 80); }
      const by = P.mode === 'violin' ? cy + 2 : cy, box = s('g', {}, s('path', { d: `M${x(lo)},${by}H${x(hi)}${P.mode === 'violin' ? '' : `M${x(lo)},${by - 6}v12M${x(hi)},${by - 6}v12`}`, stroke: f, 'stroke-width': 2, 'stroke-linecap': 'round' }), s('rect', { x: x(q[0]), y: by - h / 2, width: Math.max(2, x(q[2]) - x(q[0])), height: h, rx: Math.min(4, h / 2), fill: P.mode === 'violin' ? f : tint(f, 45) }), P.mode === 'violin' ? s('circle', { cx: x(q[1]), cy: by, r: 5, fill: 'var(--ground)', stroke: f, 'stroke-width': 2.5 }) : s('line', { x1: x(q[1]), x2: x(q[1]), y1: by - h / 2, y2: by + h / 2, stroke: f, 'stroke-width': 3 }));
      g.append(box); c.grow(box, 'x', x(q[1]), i * 80);
      if (rain) { const dots = s('g', { fill: f, 'fill-opacity': 0.5 }); v.forEach((a) => dots.append(s('circle', { cx: x(a), cy: by + h / 2 + 8 + rnd() * step * 0.17, r: 2 }))); g.append(dots); c.fade(dots, 300 + i * 80); }
      else g.append(...out.map((a) => s('circle', { cx: x(a), cy, r: 4, fill: 'none', stroke: f, 'stroke-width': 1.5 })));
      g.append(c.text(lbl - 6, cy + 4, fit(c, names[i], lbl - 8), { 'text-anchor': 'end', class: 'gy-ax is-2' }));
      c.inspect(g, () => [`${names[i]} (${v.length}건)`, [{ label: '중앙값', value: q[1] }, { label: '가운데 절반', value: `${c.fmt(q[0])}~${c.val(q[2])}` }, { label: '일반 범위', value: `${c.fmt(lo)}~${c.val(hi)}` }, { label: '벗어난 값', value: out.length + '건' }]]); c.svg.append(g);
    });
  },
});
