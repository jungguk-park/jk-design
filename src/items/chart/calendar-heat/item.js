import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';
import { cols, before, ground, num, size } from '../_kit.js';
import { params } from './item.json';
const day = (d) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5), key = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
G.chart('calendar-heat', {
  params, height: 160,
  render(c) {
    ground(c);
    const { x, y } = cols(c), m = new Map(c.data.map((d) => [String(d[x]).slice(0, 10), num(d[y[0]])])), year = c.params.year || +[...m.keys()].sort().pop().slice(0, 4), max = c.params.max || d3.quantile([...m.values()].filter(Boolean).sort(d3.ascending), 0.95) || 1;
    /* a whole year needs about 55 columns; narrow places get two or four stacked rows of months */
    const parts = c.W < 420 ? 2 : c.W < 640 ? 2 : 1, per = 12 / parts, L = 26, weeks = Math.max(...d3.range(parts).map((p) => { const a = new Date(year, p * per, 1), b = new Date(year, (p + 1) * per, 0); return Math.floor((day(b) - day(a) + a.getDay()) / 7) + 1; })), cell = Math.min(22, (c.W - L) / weeks), gap = cell > 13 ? 3 : 2, bh = 7 * cell + 30;
    size(c, c.W, bh * parts - 6);
    const step = (v) => (v ? Math.min(4, Math.ceil((v / max) * 4)) : 0), fill = (k) => (k ? c.seq(0.14 + k * 0.215) : 'color-mix(in oklab, var(--gy-text) 7%, var(--ground))');
    d3.range(parts).forEach((p) => {
      const a = new Date(year, p * per, 1), off = a.getDay(), top = p * bh + 20;
      ['일', '월', '화', '수', '목', '금', '토'].forEach((t, i) => i % 2 && c.svg.append(c.text(0, top + (i + 0.5) * cell + 3, t, { 'text-anchor': 'start' })));
      for (let mo = p * per; mo < (p + 1) * per; mo++) { const col = Math.floor((day(new Date(year, mo, 1)) - day(a) + off + 6) / 7); c.svg.append(c.text(L + col * cell, p * bh + 11, mo + 1 + '월', { 'text-anchor': 'start' })); }
      for (let d = new Date(a); d.getFullYear() === year && d.getMonth() < (p + 1) * per; d = new Date(year, d.getMonth(), d.getDate() + 1)) {
        const n = day(d) - day(a) + off, v = m.get(key(d)) ?? 0, k = step(v), q = new Date(d), w = Math.floor(n / 7), r = s('rect', { x: L + w * cell, y: top + (n % 7) * cell, width: cell - gap, height: cell - gap, rx: Math.min(4, cell / 5), fill: fill(k) });
        c.inspect(r, () => [q.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' }), [{ color: k ? fill(k) : null, label: y[0], value: v }]]); c.svg.append(r); if (k) c.fade(r, w * 14);
      }
    });
    before(c, G.h('div', { class: 'gy-ch-ramp' }, G.h('strong', { style: 'color:var(--gy-text);margin-inline-end:auto' }, `${year}년 ${y[0]} ${c.val(d3.sum([...m].filter(([k]) => k.startsWith(year)), (d) => d[1]))}`), '적음', G.h('span', { style: 'display:flex;gap:3px' }, d3.range(5).map((k) => G.h('b', { style: `width:11px;height:11px;border-radius:3px;background:${fill(k)}` }))), '많음'));
  },
});
