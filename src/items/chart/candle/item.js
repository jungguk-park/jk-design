import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';
import { attr, axisX, empty, ground, ink, list, num } from '../_kit.js';
import { params } from './item.json';
G.chart('candle', {
  params, height: (W) => Math.round(G.clamp(W * 0.46, 320, 440)),
  render(c) {
    ground(c);
    const K = Object.keys(c.data[0]), [dk, ok, hk, lk, ck, vk] = [attr(c, 'x', K[0]), ...(list(attr(c, 'y')).length ? list(attr(c, 'y')) : K.slice(1, 6))], rows = c.data.map((d) => ({ d: String(d[dk]), o: num(d[ok]), h: num(d[hk]), l: num(d[lk]), c: num(d[ck]), v: Math.max(0, num(d[vk]) || 0) })).filter((r) => [r.o, r.h, r.l, r.c].every((v) => v != null)), n = rows.length, own = attr(c, 'colors', '').split(','), /* the series colours are not red and blue in every theme */ up = own[0] || 'var(--gy-danger)', dn = own[1] || 'var(--gy-info)', col = (r) => (r.c >= r.o ? up : dn), vol = vk && rows.some((r) => r.v); if (!n) return empty(c);
    const B = c.H - 26, volH = vol ? Math.round(c.H * 0.17) : 0, pb = B - (vol ? volH + 18 : 0), y = d3.scaleLinear([d3.min(rows, (r) => r.l), d3.max(rows, (r) => r.h)], [pb - 4, 14]).nice(5), R = c.yPad(y) + 2, x = d3.scaleBand(d3.range(n), [0, c.W - R]).paddingInner(0.3).paddingOuter(0.3), w = Math.min(14, Math.max(1, x.bandwidth())), mid = (i) => x(i) + x.bandwidth() / 2;
    y.ticks(Math.max(3, pb / 56)).forEach((t) => c.svg.append(s('line', { x1: 0, x2: c.W - R, y1: y(t), y2: y(t), class: 'gy-grid-line' }), c.text(c.W, y(t) + 4, Math.abs(y(t) - y(rows[n - 1].c)) < 17 ? '' : c.fmt(t), { 'text-anchor': 'end' })));
    const mo = rows.map((r, i) => ({ i, m: r.d.slice(0, 7) })).filter((q, i, a) => i && q.m !== a[i - 1].m), long = mo.length > 1; axisX(c, long ? mo.map((q) => ({ x: mid(q.i), t: q.m.endsWith('-01') ? q.m.slice(0, 4) + '년' : +q.m.slice(5) + '월' })) : rows.map((r, i) => ({ x: mid(i), t: r.d.slice(5).replace('-', '/') })), c.H - 6);
    if (vol) { const vy = d3.scaleLinear([0, d3.max(rows, (r) => r.v)], [0, volH]); c.svg.append(s('line', { x1: 0, x2: c.W - R, y1: B, y2: B, class: 'gy-base' }), c.text(0, B - volH - 7, vk, { 'text-anchor': 'start' })); rows.forEach((r, i) => c.svg.append(s('rect', { x: mid(i) - w / 2, y: B - vy(r.v), width: w, height: vy(r.v), fill: col(r), opacity: 0.42 }))); }
    const body = s('g'); c.svg.append(body);
    rows.forEach((r, i) => { const m = Math.round(mid(i)) + 0.5, a = y(Math.max(r.o, r.c)), b = y(Math.min(r.o, r.c)), g = s('g', { fill: col(r), stroke: col(r) }, s('line', { x1: m, x2: m, y1: y(r.h), y2: y(r.l), 'stroke-width': w < 4 ? 1 : 1.5 }), s('rect', { x: m - w / 2, y: a, width: w, height: Math.max(1.5, b - a), rx: w > 6 ? 1.5 : 0, stroke: 'none' })); body.append(g); c.grow(g, 'y', (a + b) / 2, i * (700 / n)); });
    const mas = list(c.params.ma).map(Number).filter((m) => m < n), mc = (j) => `var(--gy-c${[7, 5, 8][j]})`, sma = mas.map((m) => rows.map((_, i) => (i < m - 1 ? null : d3.mean(rows.slice(i - m + 1, i + 1), (r) => r.c))));
    sma.forEach((a, j) => { const p = s('path', { d: d3.line().defined((v) => v != null).x((_, i) => mid(i)).y((v) => y(v))(a), fill: 'none', stroke: mc(j), 'stroke-width': 1.75, 'stroke-linejoin': 'round' }); c.svg.append(p); c.draw(p, 500 + j * 150); });
    const L = rows[n - 1], tag = c.fmt(L.c), tw = c.measure(tag) + 12, tagY = y(L.c); c.svg.append(s('line', { x1: 0, x2: c.W - tw - 2, y1: tagY, y2: tagY, class: 'gy-ch-ref', style: `stroke:${col(L)};stroke-width:1;stroke-dasharray:3 3` }), s('rect', { x: c.W - tw, y: tagY - 10, width: tw, height: 20, rx: 4, fill: col(L) }), c.text(c.W - 6, tagY + 4, tag, { 'text-anchor': 'end', class: 'gy-ax is-strong', style: `fill:${ink(col(L))}` }));
    c.legend([{ label: '상승', color: up }, { label: '하락', color: dn }, ...mas.map((m, j) => ({ label: `${m}일 평균`, color: mc(j), kind: 'line' }))]);
    c.crosshair({ n, pos: mid, x0: 0, x1: c.W - R, y0: 8, y1: B, info: (i) => { const r = rows[i], pv = rows[i - 1], ch = pv ? ((r.c - pv.c) / pv.c) * 100 : 0; return [r.d, [{ color: col(r), label: '종가', value: r.c }, ...(pv ? [{ label: '전일 대비', value: `${ch >= 0 ? '▲' : '▼'} ${Math.abs(ch).toFixed(2)}%` }] : []), { label: '시가', value: r.o }, { label: '고가', value: r.h }, { label: '저가', value: r.l }, ...sma.map((a, j) => ({ color: mc(j), label: `${mas[j]}일 평균`, value: a[i] == null ? '–' : +a[i].toFixed(0) })), ...(vol ? [{ label: vk, value: c.fmt(r.v) }] : [])]]; } });
  },
});
