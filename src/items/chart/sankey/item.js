import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';
import { sankey, sankeyJustify, sankeyLinkHorizontal } from 'd3-sankey';
import { empty, fit, ground, links, tint } from '../_kit.js';
import { params } from './item.json';
G.chart('sankey', {
  params, height: (W) => Math.round(G.clamp(W * 0.46, 340, 480)),
  render(c) {
    ground(c);
    const L = links(c).filter((l) => l.value > 0); if (!L.length) return empty(c);
    const names = [...new Set(L.flatMap((l) => [l.source, l.target]))], g = sankey().nodeId((d) => d.id).nodeWidth(c.narrow ? 8 : 12).nodePadding(c.narrow ? 20 : 26).nodeAlign(sankeyJustify).extent([[0, 10], [c.W, c.H - 10]])({ nodes: names.map((id) => ({ id })), links: L.map((l) => ({ ...l })) });
    /* origins own the colours; everything they flow into stays neutral */
    const src = g.nodes.filter((n) => !n.targetLinks.length), deep = d3.max(g.nodes, (n) => n.layer), col = (n) => { const i = src.indexOf(n); return i >= 0 ? c.color(i) : 'var(--gy-text-2)'; }, colW = c.W / deep;
    const pathOfLink = sankeyLinkHorizontal(), LK = s('g', { fill: 'none' }), clip = s('g'); clip.append(LK); c.svg.append(clip); const lk = new Map(), nd = new Map();
    const paint = (keep) => { lk.forEach((p, l) => p.setAttribute('stroke-opacity', !keep ? base(l) : keep.links.has(l) ? 0.62 : 0.07)); nd.forEach((x, n) => x.classList.toggle('is-dim', !!keep && !keep.nodes.has(n))); }, base = (l) => (src.includes(l.source) ? 0.36 : 0.17);
    /* everything upstream and downstream of one node */
    const trace = (n) => { const k = { nodes: new Set([n]), links: new Set() }, up = (q) => q.targetLinks.forEach((l) => { k.links.add(l); k.nodes.add(l.source); up(l.source); }), dn = (q) => q.sourceLinks.forEach((l) => { k.links.add(l); k.nodes.add(l.target); dn(l.target); }); up(n); dn(n); return k; };
    const watch = (el, keep) => { for (const e of ['pointerenter', 'focus']) el.addEventListener(e, () => paint(keep())); for (const e of ['pointerleave', 'blur']) el.addEventListener(e, () => paint()); };
    [...g.links].sort((a, b) => b.width - a.width).forEach((l) => { const p = s('path', { d: pathOfLink(l), stroke: col(l.source), 'stroke-width': Math.max(1, l.width), 'stroke-opacity': base(l), style: 'transition:stroke-opacity 160ms' }); c.inspect(p, () => [`${l.source.id} → ${l.target.id}`, [{ color: col(l.source), label: `${l.source.id}의 ${Math.round((l.value / l.source.value) * 100)}%`, value: l.value }]]); p.style.strokeWidth = Math.max(1, l.width); watch(p, () => ({ nodes: new Set([l.source, l.target]), links: new Set([l]) })); LK.append(p); lk.set(l, p); });
    g.nodes.forEach((n) => {
      const last = n.layer === deep, x = last ? n.x0 - 8 : n.x1 + 8, h = n.y1 - n.y0, two = h > 26, y = (n.y0 + n.y1) / 2, an = last ? 'end' : 'start', o = { 'text-anchor': an, class: 'gy-ax is-strong gy-ch-halo', 'pointer-events': 'none' }, /* names in the last gap come from both sides and share it */
        room = n.layer >= deep - 1 ? colW / 2 - 14 : colW - 26, v = c.val(n.value), one = `${n.id} ${v}`;
      const el = s('g', {}, s('rect', { x: n.x0 - 6, y: n.y0 - 4, width: n.x1 - n.x0 + 12, height: h + 8, fill: 'transparent' }), s('rect', { x: n.x0, y: n.y0, width: n.x1 - n.x0, height: Math.max(2, h), rx: 3, fill: col(n) }), ...(two ? [c.text(x, y - 3, fit(c, n.id, room), o), c.text(x, y + 13, v, { ...o, class: 'gy-ax is-2 gy-ch-halo' })] : [c.text(x, y + 4, c.measure(one) * 1.05 < room ? one : fit(c, n.id, room), o)]));
      c.inspect(el, () => [n.id, [{ color: col(n), label: '합계', value: n.value }]]); watch(el, () => trace(n)); c.svg.append(el); nd.set(n, el); c.fade(el, n.layer * 260);
    });
    if (c.animate) clip.animate([{ clipPath: `inset(-20px ${c.W}px -20px 0)` }, { clipPath: 'inset(-20px 0px -20px 0)' }], { duration: 1300, easing: 'cubic-bezier(.5,0,.2,1)' });
  },
});
