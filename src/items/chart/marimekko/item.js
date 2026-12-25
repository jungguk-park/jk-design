import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';
import { before, cols, empty, focus, ground, ink, num, pct } from '../_kit.js';
import { params } from './item.json';
G.chart('marimekko', {
  params, height: (W) => Math.round(G.clamp(W * 0.48, 300, 420)),
  render(c) {
    ground(c);
    const { x, y: ys } = cols(c), rows = c.data.map((d) => ({ n: String(d[x]), v: ys.map((k) => Math.max(0, num(d[k]) || 0)) })).map((d) => ({ ...d, sum: d3.sum(d.v) })).filter((d) => d.sum), total = d3.sum(rows, (d) => d.sum), gap = 3, room = c.W - gap * (rows.length - 1), T = 38, B = c.H - 24, H = B - T, sets = ys.map((k) => ({ key: k, nodes: [], on: [] })); let X = 0; if (!total) return empty(c);
    /* when one name does not fit over its column, all columns get a number and the names stand in a row above */
    const coded = rows.some((d) => c.measure(d.n, 13) * 1.06 > (d.sum / total) * room);
    if (coded) before(c, G.h('ol', { class: 'gy-ch-cols' }, rows.map((d, i) => G.h('li', {}, G.h('b', {}, String(i + 1)), d.n, G.h('span', {}, c.val(d.sum))))));
    rows.forEach((d, i) => {
      const w = (d.sum / total) * room; let Y = B; const share = pct(d.sum / total), col = s('g'); c.svg.append(col);
      c.svg.append(c.text(X, coded ? 29 : 13, coded ? String(i + 1) : d.n, { 'text-anchor': 'start', class: 'gy-ax is-strong', style: 'font-size:13px' }), c.text(X, 29, !coded && c.measure(c.val(d.sum)) < w ? c.val(d.sum) : '', { 'text-anchor': 'start' })); if (c.measure(share) < w) c.svg.append(c.text(X + w / 2, c.H - 6, share));
      d.v.forEach((v, j) => { if (!v) return; const h = (v / d.sum) * H, y1 = Y - h, f = c.color(j, ys.length), g = s('g', {}, s('rect', { x: X, y: y1, width: w, height: Math.max(1, h - 2), rx: 3, fill: f })), t = pct(v / d.sum); if (h > 24 && c.measure(t) + 14 < w) g.append(c.text(X + 8, y1 + 17, t, { 'text-anchor': 'start', class: 'gy-ax is-strong', style: `fill:${ink(f)}` })); c.inspect(g, () => [d.n, [{ color: f, label: ys[j], value: v }, { label: '이 열에서', value: pct(v / d.sum, 1) }, { label: '전체에서', value: pct(v / total, 1) }]]); col.append(g); sets[j].nodes.push(g); Y = y1; });
      c.grow(col, 'y', B, i * 90); X += w + gap;
    });
    c.legend(ys.map((k, j) => ({ label: k, color: c.color(j, ys.length) }))); focus(c, sets);
  },
});
