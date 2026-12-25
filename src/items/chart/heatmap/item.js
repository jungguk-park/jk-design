import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';
import { attr, axisX, cols, fit, ground, ink, num, ramp } from '../_kit.js';
import { params } from './item.json';
/* wide rows, or long rows when the value attribute names a column */
const shape = (el, data) => {
  const v = el.getAttribute('value');
  if (v) { const k = Object.keys(data[0]), x = el.getAttribute('x') || k.find((q) => q !== v), y = el.getAttribute('y') || k.find((q) => q !== v && q !== x), xs = [...new Set(data.map((d) => String(d[x])))], ys = [...new Set(data.map((d) => String(d[y])))], m = new Map(data.map((d) => [d[y] + ' ' + d[x], num(d[v])])); return { xs, ys, get: (i, j) => m.get(ys[j] + ' ' + xs[i]) ?? null }; }
  const { x, y } = cols({ el, data }); return { xs: y, ys: data.map((d) => String(d[x])), get: (i, j) => num(data[j][y[i]]) };
};
G.chart('heatmap', {
  params, height: 300,
  render(c) {
    ground(c);
    const { xs, ys, get } = shape(c.el, c.data), P = c.params, L = Math.min(c.W * 0.28, Math.max(...ys.map((t) => c.measure(t))) + 12), cw = (c.W - L) / xs.length, fixed = parseFloat(attr(c, 'height')), ch = fixed ? Math.max(20, (fixed - 26) / ys.length) : Math.round(G.clamp(cw * 0.72, 24, 40)), H = ys.length * ch + 26;
    c.H = H; c.svg.setAttribute('viewBox', `0 0 ${c.W} ${H}`); c.svg.setAttribute('height', H);
    const all = ys.flatMap((_, j) => xs.map((_, i) => get(i, j))).filter((v) => v != null), [lo, hi] = d3.extent(all), div = P.scale === 'div', far = Math.max(hi - P.mid, P.mid - lo) || 1, col = (v) => (div ? c.div((v - P.mid) / far) : c.seq(0.04 + 0.96 * (v - lo) / (hi - lo || 1)));
    ramp(c, c.val(div ? P.mid - far : lo), c.val(div ? P.mid + far : hi), P.scale);
    const gap = cw < 12 ? 1 : 2, shown = P.values && Math.max(c.measure(c.fmt(lo)), c.measure(c.fmt(hi))) + 8 < cw;
    ys.forEach((row, j) => { c.svg.append(c.text(L - 10, j * ch + ch / 2 + 4, fit(c, row, L - 12), { 'text-anchor': 'end' })); xs.forEach((q, i) => {
      const v = get(i, j), x = L + i * cw, y = j * ch, f = v == null ? 'transparent' : col(v), g = s('g', {}, s('rect', { x: x + gap / 2, y: y + gap / 2, width: cw - gap, height: ch - gap, rx: Math.min(4, cw / 5), fill: f, stroke: v == null ? 'var(--gy-line)' : null, 'stroke-dasharray': '2 3' }), shown && v != null ? c.text(x + cw / 2, y + ch / 2 + 4, c.fmt(v), { style: `fill:${ink(f)}` }) : null);
      c.inspect(g, () => [`${row}, ${q}`, [{ color: v == null ? null : f, label: attr(c, 'measure', '값'), value: v ?? '값 없음' }]]); c.svg.append(g); c.fade(g, (i + j) * 10);
    }); });
    axisX(c, xs.map((t, i) => ({ x: L + (i + 0.5) * cw, t })), H - 6);
  },
});
