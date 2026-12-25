import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';
import { tree as tidy } from 'd3-hierarchy';
import { attr, enter, fit, ground, press, size, state } from '../_kit.js';
import { pathOf, tree } from '../_tree.js';
import { params } from './item.json';
G.chart('tree-diagram', {
  params, height: 300,
  render(c) {
    ground(c);
    const root = tree(c, true), st = state(c), org = c.params.layout === 'org', id = (n) => pathOf(n).join(' '), keys = Array.isArray(c.data) ? Object.keys(c.data[0]) : [], dk = attr(c, 'detail') || (keys.length > 2 ? keys.find((k, i) => i > 1 && typeof c.data[0][k] === 'string') : 'detail'), sub = (n) => (n.data.row ? n.data.row[dk] : n.data[dk]) || '';
    if (!st.closed) st.closed = new Set(c.params.depth ? root.descendants().filter((n) => n.children && n.depth >= c.params.depth).map(id) : []);
    root.each((n) => { n.id = id(n); n.under = n.descendants().length - 1; }); root.each((n) => { if (st.closed.has(n.id)) { n.hid = true; } }); (function cut(n) { if (n.hid) n.children = null; n.children?.forEach(cut); })(root);
    /* cards need about 108px per leaf; without that room both layouts become an indented list */
    const leaves = root.leaves().length, gap = 14, cw = Math.min(160, (c.W - gap * (leaves - 1)) / leaves), list = c.W < 480 || (org && cw < 104), all = root.descendants(), CH = 62;
    let H, link; const mid = (d) => d3.linkHorizontal()({ source: d.a, target: d.b });
    if (list) { let i = 0; const ind = Math.min(26, (c.W * 0.4) / Math.max(1, root.height)); root.eachBefore((n) => { n.px = n.depth * ind; n.py = i++ * 52 + 24; }); H = i * 52; link = (a, b) => `M${a[0] + 12},${a[1] + 22}V${b[1] - 8}q0,8 8,8H${b[0]}`; }
    else if (org) { tidy().nodeSize([cw + gap, CH + 50]).separation(() => 1)(root); const x0 = d3.min(all, (n) => n.x), x1 = d3.max(all, (n) => n.x), off = (c.W - (x1 - x0)) / 2 - x0; all.forEach((n) => { n.px = n.x + off; n.py = n.y + CH / 2 + 2; }); H = root.height * (CH + 50) + CH + 18; link = (a, b) => { const y0 = a[1] + CH / 2, y1 = b[1] - CH / 2, m = (y0 + y1) / 2 + 4, r = Math.min(8, Math.abs(b[0] - a[0]) / 2), k = Math.sign(b[0] - a[0]); return `M${a[0]},${y0}V${m - r}q0,${r} ${k * r},${r}H${b[0] - k * r}q${k * r},0 ${k * r},${r}V${y1}`; }; }
    else { const cap = (c.W / (root.height + 1)) * 0.72; all.forEach((n) => (n.short = fit(c, n.data.name, cap, 13))); const lw = Math.max(...all.filter((n) => !n.children).map((n) => c.measure(n.short + (n.hid ? ` +${n.under}` : ''), 13))) + 28, first = c.measure(root.short, 13) + 24; tidy().nodeSize([34, 1]).separation((a, b) => (a.parent === b.parent ? 1 : 1.25))(root); const y0 = d3.min(all, (n) => n.x), y1 = d3.max(all, (n) => n.x), dx = (c.W - lw - first) / Math.max(1, root.height); H = y1 - y0 + 40; all.forEach((n) => { n.px = first + n.depth * dx; n.py = n.x - y0 + 20; }); link = (a, b) => mid({ a, b }); }
    size(c, c.W, H);
    const old = st.pos, from = (n) => old?.get(n.id) || (n.parent && old?.get(n.parent.id)) || (n.parent ? null : [n.px, n.py]); st.pos = new Map(all.map((n) => [n.id, [n.px, n.py]]));
    const L = root.links().map((l) => { const p = s('path', { fill: 'none', stroke: 'var(--gy-line-2)', 'stroke-width': 1.25 }); c.svg.append(p); return { ...l, p }; }), top = (n) => c.color(0);
    const nodes = all.map((n) => {
      const kids = n.children || n.hid, g = s('g'), name = n.data.name, d = sub(n); n.g = g;
      if (list || org) {
        const w = list ? c.W - n.px : cw, x = list ? 0 : -cw / 2, h = list ? 44 : CH, lead = !n.depth;
        g.append(s('rect', { x, y: -h / 2, width: w, height: h, rx: 8, fill: lead ? top() : 'var(--gy-surface)', stroke: lead ? 'none' : 'var(--gy-line-2)', 'stroke-width': 1 }));
        const f = lead ? `fill:lch(from ${top()} calc((52 - l) * infinity) 0 0)` : '', tx = list ? 14 : 0, an = list ? 'start' : 'middle', room = w - 20 - (list && kids ? 34 : 0);
        g.append(c.text(tx, d ? (list ? -4 : -9) : 5, fit(c, name, room, 14), { 'text-anchor': an, class: 'gy-ax is-name is-strong', style: f })); if (d) g.append(c.text(tx, list ? 14 : 9, fit(c, d, room), { 'text-anchor': an, style: f && f + ';opacity:.85' }));
        if (kids) { const bx = list ? w - 22 : 0, by = list ? 0 : h / 2; g.append(s('circle', { cx: bx, cy: by, r: 11, fill: 'var(--gy-surface)', stroke: 'var(--gy-line-2)' }), s('path', { d: `M${bx - 4},${by}h8${n.hid ? `M${bx},${by - 4}v8` : ''}`, stroke: 'var(--gy-text)', 'stroke-width': 1.75, 'stroke-linecap': 'round' })); }
      } else {
        const inner = n.children; g.append(s('rect', { x: inner ? -c.measure(n.short, 13) - 20 : -10, y: -15, width: c.measure(n.short, 13) + 32, height: 30, fill: 'transparent' }), s('circle', { r: kids ? 6 : 4, fill: n.hid ? top() : 'var(--ground)', stroke: top(), 'stroke-width': 2 }), c.text(inner ? -12 : 12, 4.5, n.short + (n.hid ? ` +${n.under}` : ''), { 'text-anchor': inner ? 'end' : 'start', class: 'gy-ax gy-ch-halo' + (inner || n.hid ? ' is-strong' : ' is-2'), style: 'font-size:13px' }));
      }
      c.inspect(g, () => [name, [...(d ? [{ label: dk, value: d }] : []), ...(n.under ? [{ label: '아래', value: `${n.under}개${n.hid ? ' (접힘)' : ''}` }] : [])]]);
      if (kids) press(c, g, () => { n.hid ? st.closed.delete(n.id) : st.closed.add(n.id); st.last = n.id; c.hideTip(); c.redraw(); });
      c.svg.append(g); return n;
    });
    enter(c, old ? 420 : 700, (t) => { nodes.forEach((n) => { const a = from(n) || (old || list || org ? null : [n.parent.px, n.parent.py]) || [n.px, n.py]; n.now = [a[0] + (n.px - a[0]) * t, a[1] + (n.py - a[1]) * t]; n.g.setAttribute('transform', `translate(${n.now[0].toFixed(1)},${n.now[1].toFixed(1)})`); if (!old ? n.depth : !old.has(n.id)) n.g.style.opacity = old ? t : G.clamp(t * (n.depth + 1.6) - n.depth * 0.8); }); L.forEach((l) => { l.p.setAttribute('d', link(l.source.now, l.target.now)); l.p.style.opacity = t; }); }, c.animate || !!old);
    if (st.last) { const n = nodes.find((q) => q.id === st.last); st.last = null; setTimeout(() => n && n.g.focus({ preventScroll: true })); }
  },
});
