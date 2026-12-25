import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';
import { cols, focus, ground, ink, num, pct, xScale } from '../_kit.js';
import { params } from './item.json';
G.chart('area', {
  params,
  render(c) {
    ground(c);
    const { x: xk, y: ys } = cols(c), { mode } = c.params, rows = c.data, n = rows.length, stream = mode === 'stream';
    const raw = d3.stack().keys(ys).value((d, k) => num(d[k]) || 0).order(stream ? d3.stackOrderInsideOut : d3.stackOrderNone).offset({ stack: d3.stackOffsetNone, percent: d3.stackOffsetExpand, stream: d3.stackOffsetWiggle }[mode])(rows);
    const B = c.H - 28, y = d3.scaleLinear([d3.min(raw, (l) => d3.min(l, (p) => p[0])), d3.max(raw, (l) => d3.max(l, (p) => p[1])) || 1], [B, 14]);
    let L = 0;
    if (mode === 'stack') { y.nice(5); L = c.yPad(y); c.yAxis(y, L, c.W); }
    if (mode === 'percent') { L = 44; [0, 0.25, 0.5, 0.75, 1].forEach((t) => c.svg.append(s('line', { x1: L, x2: c.W, y1: y(t), y2: y(t), class: t ? 'gy-grid-line' : 'gy-base' }), c.text(L - 8, y(t) + 4, pct(t), { 'text-anchor': 'end' }))); }
    const X = xScale(c, rows.map((d) => String(d[xk])), L, c.W); X.axis(c.H - 8);
    /* a single row becomes a column, since an area needs width */
    const x = X.pos, alone = n === 1, smooth = c.params.curve === 'smooth', cv = smooth ? (stream ? d3.curveCatmullRom.alpha(0.5) : d3.curveMonotoneX) : d3.curveLinear;
    const g = s('g'), sets = []; c.svg.append(g); let named = 0;
    raw.forEach((l) => {
      const j = ys.indexOf(l.key), first = !stream && l.index === 0, fill = c.color(j, ys.length), gap = (p) => Math.min(1, (y(p[0]) - y(p[1])) / 5), y0 = (p) => y(p[0]) - (first ? 0 : gap(p)), y1 = (p) => y(p[1]) + gap(p);
      const node = s('path', { d: alone ? `M${x(0) - 28},${y0(l[0])}h56V${y1(l[0])}h-56Z` : d3.area().x((_, i) => x(i)).y0(y0).y1(y1).curve(cv)(l), fill }); g.append(node); const set = { key: l.key, nodes: [node] }; sets[j] = set;
      /* name the band where it is thickest, if the word really fits there */
      const w = c.measure(l.key) * 1.06 + 12; let best = null;
      for (let i = 0; i < n; i++) { const px = x(i); if (px - w / 2 < L || px + w / 2 > c.W) continue; const near = l.filter((_, k) => k === i || Math.abs(x(k) - px) < w / 2 + 14), t = Math.max(...near.map(y1)), b = Math.min(...near.map(y0)); if (b - t > 19 && (!best || b - t > best.h)) best = { h: b - t, x: px, y: (t + b) / 2 }; }
      if (best) { named++; const t = c.text(best.x, best.y + 4, l.key, { class: 'gy-ax is-strong', style: `fill:${ink(fill)}` }); set.nodes.push(t); }
    });
    sets.forEach((x) => x.nodes[1] && c.svg.append(x.nodes[1]) && c.fade(x.nodes[1], 700));
    if (c.animate) g.animate([{ clipPath: `inset(0 ${c.W}px 0 0)` }, { clipPath: 'inset(0 0px 0 0)' }], { duration: 1100, easing: 'cubic-bezier(.5,0,.2,1)' });
    if (named < ys.length) c.legend(ys.map((k, j) => ({ label: k, color: c.color(j, ys.length) })));
    focus(c, sets);
    c.crosshair({ n, pos: x, x0: L, x1: c.W, y0: 6, y1: B, info: (i) => { const sum = d3.sum(ys, (k) => num(rows[i][k]) || 0); return [X.name(i), [...ys.map((k, j) => ({ color: c.color(j, ys.length), label: k, value: mode === 'percent' ? `${pct((num(rows[i][k]) || 0) / (sum || 1), 1)} (${c.val(num(rows[i][k]) || 0)})` : num(rows[i][k]) || 0 })), { label: '합계', value: sum }]]; } });
  },
});
