import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';
import { attr, axisX, cols, fit, ground, linTicks, list, num, place } from '../_kit.js';
import { params } from './item.json';
const groupKey = (d) => { const k = Object.keys(d).filter((q) => typeof d[q] !== 'number'); return k[1]; };
G.chart('beeswarm', {
  params, height: (W, data) => { const k = groupKey(data[0]), n = k ? new Set(data.map((d) => d[k])).size : 1; return n * (n > 1 ? 104 : 190) + 34; },
  render(c) {
    ground(c);
    const { x: nk, y } = cols(c), gk = attr(c, 'group') || groupKey(c.data[0]), sk = attr(c, 'size'), vk = y.find((k) => k !== sk), rows = c.data.filter((d) => num(d[vk]) != null), names = gk ? [...new Set(rows.map((d) => String(d[gk])))] : [''], hl = list(c.params.highlight), L = gk ? Math.min(c.W * 0.24, Math.max(...names.map((n) => c.measure(n, 13))) + 18) : 8, B = c.H - 28, step = B / names.length, X = d3.scaleLinear(d3.extent(rows, (d) => d[vk]), [L + 12, c.W - 16]).nice(6), r0 = G.clamp(Math.sqrt((c.W * step * 0.16) / (rows.length / names.length + 6) / 3.14), 3, 9), R = sk ? d3.scaleSqrt([0, d3.max(rows, (d) => d[sk])], [0, r0 * 2]) : () => r0;
    axisX(c, linTicks(c, X, c.W / 90), c.H - 6, { grid: [0, B] }); const labs = [];
    names.forEach((g, j) => {
      const mid = step * (j + 0.5), mine = rows.filter((d) => !gk || String(d[gk]) === g), done = []; if (gk) c.svg.append(c.text(L - 14, mid + 4, fit(c, g, L - 14, 13), { 'text-anchor': 'end', class: 'gy-ax is-2', style: 'font-size:13px' }));
      const med = d3.median(mine, (d) => d[vk]);
      /* each dot takes the free spot nearest the centre line */
      mine.map((d) => ({ d, x: X(d[vk]), r: Math.max(2.5, R(num(d[sk]) || 0)) })).sort((a, b) => a.x - b.x).forEach((p) => { const near = done.filter((q) => p.x - q.x < p.r + q.r + 1.5), opts = [0]; near.forEach((q) => { const k = Math.sqrt(Math.max(0, (p.r + q.r + 1.5) ** 2 - (p.x - q.x) ** 2)); opts.push(q.o + k, q.o - k); }); p.o = opts.sort((a, b) => Math.abs(a) - Math.abs(b)).find((o) => near.every((q) => (p.x - q.x) ** 2 + (o - q.o) ** 2 >= (p.r + q.r + 1.5) ** 2 - 0.01)) ?? 0; done.push(p); });
      const over = Math.max(1, d3.max(done, (p) => Math.abs(p.o) + p.r) / (step / 2 - 6));
      c.svg.append(s('line', { x1: X(med), x2: X(med), y1: mid - step * 0.42, y2: mid + step * 0.42, class: 'gy-ch-ref' }));
      done.forEach((p) => { p.y = mid + p.o / over; const id = String(p.d[nk]), on = !hl.length || hl.includes(id), f = on ? c.color(0) : 'color-mix(in oklab, var(--gy-text-3) 50%, var(--ground))', dot = s('circle', { cx: p.x, cy: p.y, r: p.r, fill: f }), q = s('g', {}, dot, s('circle', { cx: p.x, cy: p.y, r: Math.max(p.r + 2, 7), fill: 'transparent' })); c.inspect(q, () => [id, [{ color: f, label: vk, value: p.d[vk] }, ...(sk ? [{ label: sk, value: c.fmt(p.d[sk]) }] : []), ...(gk ? [{ label: gk, value: g }] : [])]]); c.svg.append(q); if (c.animate) { dot.animate([{ transform: `translateY(${mid - p.y - step * 0.3}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 620, delay: (p.x - L) * 0.7, easing: 'cubic-bezier(.2,1.2,.35,1)', fill: 'backwards' }); } labs.push({ x: p.x, y: p.y, r: p.r + 1, text: hl.includes(id) ? id : '' }); });
      const mt = `중앙값 ${c.val(+med.toFixed(1))}`, flip = X(med) + 7 + c.measure(mt) > c.W; c.svg.append(c.text(X(med) + (flip ? -5 : 5), mid - step * 0.42 + 9, mt, { 'text-anchor': flip ? 'end' : 'start', class: 'gy-ax gy-ch-halo', 'pointer-events': 'none' }));
    });
    const put = place(c, labs, [L, 0, c.W, B], 13);
    /* in a crowd the name steps aside and a line leads back to its dot */
    labs.filter((p) => p.text && !put.some((q) => q.p === p)).forEach((p) => { const w = c.measure(p.text, 13) / 2 + 4, mid = step * (Math.floor(p.y / step) + 0.5), ty = mid + step * 0.42, tx = G.clamp(p.x, L + w, c.W - w); c.svg.append(s('path', { d: `M${p.x},${p.y + p.r}L${tx},${ty - 13}`, class: 'gy-ch-lead' }), c.text(tx, ty, p.text, { class: 'gy-ax is-strong gy-ch-halo', style: 'font-size:13px', 'pointer-events': 'none' })); });
    put.forEach((q) => c.svg.append(c.text(q.x, q.y, q.p.text, { 'text-anchor': q.an, class: 'gy-ax is-strong gy-ch-halo', style: 'font-size:13px', 'pointer-events': 'none' })));
  },
});
