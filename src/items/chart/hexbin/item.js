import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';
import { attr, axisX, cols, ground, linTicks, list, ramp } from '../_kit.js';
import { params } from './item.json';
G.chart('hexbin', {
  params, height: (W) => Math.round(G.clamp(W * 0.58, 300, 460)),
  render(c) {
    ground(c);
    const pair = Array.isArray(c.data[0]), k = pair ? null : cols(c), xk = pair ? attr(c, 'x', '가로') : attr(c, 'x', k.y[0]), yk = pair ? attr(c, 'y', '세로') : list(attr(c, 'y'))[0] || k.y.find((q) => q !== xk), pts = c.data.map((d) => (pair ? d : [+d[xk], +d[yk]])).filter((p) => p.every(Number.isFinite)), B = c.H - 46, T = 26, y = d3.scaleLinear(d3.extent(pts, (p) => p[1]), [B, T]).nice(5), L = c.yPad(y), x = d3.scaleLinear(d3.extent(pts, (p) => p[0]), [L + 6, c.W - 6]).nice(6);
    const r = c.params.radius || G.clamp(c.W / 62, 8, 15), dx = r * Math.sqrt(3), dy = r * 1.5, bins = new Map();
    pts.forEach((p) => { const px = x(p[0]), py = y(p[1]), j = Math.round(py / dy); let best; for (const jj of [j - 1, j, j + 1]) { const off = jj & 1 ? 0.5 : 0, i = Math.round(px / dx - off), cx = (i + off) * dx, cy = jj * dy, d = (cx - px) ** 2 + (cy - py) ** 2; if (!best || d < best.d) best = { d, cx, cy, id: i + ',' + jj }; } const b = bins.get(best.id); b ? b.n++ : bins.set(best.id, { ...best, n: 1 }); });
    const all = [...bins.values()], max = d3.max(all, (b) => b.n), hex = (q) => 'M' + d3.range(6).map((i) => `${(Math.sin((i * Math.PI) / 3) * q).toFixed(2)},${(Math.cos((i * Math.PI) / 3) * q).toFixed(2)}`).join('L') + 'Z', id = 'gyhx' + Math.round(Math.random() * 1e9);
    ramp(c, '1건', c.fmt(max) + '건'); c.yAxis(y, L, c.W); axisX(c, linTicks(c, x, c.W / 90), B + 20, { grid: [T, B] }); c.svg.append(c.text(0, 11, yk, { 'text-anchor': 'start', class: 'gy-ax is-2' }), c.text(c.W, c.H - 4, xk + ' →', { 'text-anchor': 'end', class: 'gy-ax is-2' }), s('clipPath', { id }, s('rect', { x: L, y: T - 8, width: c.W - L, height: B - T + 8 })));
    const g = s('g', { 'clip-path': `url(#${id})` }); c.svg.append(g); const [mx, my] = [d3.mean(all, (b) => b.cx * b.n) / d3.mean(all, (b) => b.n), d3.mean(all, (b) => b.cy * b.n) / d3.mean(all, (b) => b.n)];
    all.sort((a, b) => a.cy - b.cy || a.cx - b.cx).forEach((b) => { const f = c.seq(0.06 + 0.94 * Math.sqrt((b.n - 1) / (max - 1 || 1))), p = s('path', { d: hex(r - 0.8), fill: f }), n = s('g', { transform: `translate(${b.cx.toFixed(1)},${b.cy.toFixed(1)})` }, p); c.inspect(n, () => ['', [{ color: f, label: '개수', value: c.fmt(b.n) + '건' }, { label: xk, value: c.fmt(+x.invert(b.cx).toPrecision(3)) }, { label: yk, value: c.fmt(+y.invert(b.cy).toPrecision(3)) }]]); g.append(n); if (c.animate) p.animate([{ transform: 'scale(0)' }, { transform: 'none' }], { duration: 460, delay: Math.hypot(b.cx - mx, b.cy - my) * 1.5, easing: 'cubic-bezier(.22,.8,.24,1)', fill: 'backwards' }); });
  },
});
