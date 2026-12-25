import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';
import { cols, empty, focus, ground, keyList, num, size, tint } from '../_kit.js';
import { params } from './item.json';
G.chart('waffle', {
  params, height: 270,
  render(c) {
    ground(c);
    const { x, y } = cols(c), all = c.data.map((d, i) => ({ label: String(d[x]), value: Math.max(0, num(d[y[0]]) || 0), color: c.color(i, c.data.length > 6 ? 5 : c.data.length) })), rows = all.length > 6 ? [...all.slice(0, 5), { label: '기타', value: d3.sum(all.slice(5), (d) => d.value), color: 'var(--gy-text-3)' }] : all, sum = Math.max(c.params.total, d3.sum(rows, (d) => d.value)); if (!sum) return empty(c);
    /* largest remainder, so the squares always add up to exactly 100 */
    rows.forEach((d) => { d.share = d.value / sum; d.n = Math.floor(d.share * 100 + 1e-9); }); let left = Math.round(d3.sum(rows, (d) => d.share) * 100) - d3.sum(rows, (d) => d.n); [...rows].sort((a, b) => b.share * 100 - b.n - (a.share * 100 - a.n)).slice(0, left).forEach((d) => d.n++);
    const nr = c.narrow, S = nr ? Math.min(c.W, 260) : 260, cell = S / 10, ox = nr ? (c.W - S) / 2 : 0, gs = rows.map(() => s('g')); let k = 0; const blank = s('g'); c.svg.append(blank);
    const box = (i, f) => s('rect', { x: ox + (i % 10) * cell + 1.5, y: Math.floor(i / 10) * cell + 1.5, width: cell - 3, height: cell - 3, rx: 4, fill: f });
    rows.forEach((d, j) => { for (let q = 0; q < d.n; q++, k++) { const r = box(k, d.color); gs[j].append(r); if (c.animate) { r.style.transformOrigin = `${ox + (k % 10 + 0.5) * cell}px ${(Math.floor(k / 10) + 0.5) * cell}px`; r.animate([{ transform: 'scale(0)' }, { transform: 'none' }], { duration: 380, delay: k * 8, easing: 'cubic-bezier(.2,1.5,.4,1)', fill: 'backwards' }); } } c.inspect(gs[j], () => [d.label, [{ color: d.color, label: `100칸 중 ${d.n}칸`, value: d.value }]]); c.svg.append(gs[j]); });
    for (; k < 100; k++) blank.append(box(k, tint('var(--gy-text-3)', 18)));
    const kx = nr ? 0 : S + 48, ky = nr ? S + 14 : Math.max(0, S / 2 - rows.length * 17), kr = keyList(c, rows, kx, ky, Math.min(440, c.W - kx), nr ? 32 : 34); size(c, c.W, nr ? ky + rows.length * 32 : S);
    focus(c, rows.map((d, j) => ({ key: j, nodes: [gs[j], kr[j]], on: [gs[j], kr[j]] })), false);
  },
});
