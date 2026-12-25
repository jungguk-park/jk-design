import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';
import { treemap } from 'd3-hierarchy';
import { crumbs, empty, enter, fit, ground, ink, pct, press, state, tint, wrap } from '../_kit.js';
import { branch, pathOf, tree, walk } from '../_tree.js';
import { params } from './item.json';
G.chart('treemap', {
  params, height: (W) => Math.round(G.clamp(W * 0.55, 340, 460)),
  render(c) {
    ground(c);
    const root = tree(c).sort((a, b) => b.value - a.value); if (!root.value) return empty(c); const st = state(c), at = walk(root, st.path), H = c.H, W = c.W, many = root.children.some((n) => n.children) && root.children.length <= 8;
    const lay = (n) => treemap().size([W, H]).paddingInner((q) => (q.depth ? 2 : many && q.children?.some((k) => k.children) ? 8 : 2)).paddingTop((q) => (q.depth === 1 && q.children ? 26 : 0)).round(true)(n.copy().sum((d) => (d.children && d.children.length ? 0 : Math.max(0, d.value || 0))).sort((a, b) => b.value - a.value));
    const now = lay(at), go = (path) => { st.from = pathOf(at).slice(1); st.path = path; st.focus = true; c.hideTip(); c.redraw(); };
    if (root.height > 1) { const p = pathOf(at); crumbs(c, p, (i) => go(p.slice(1, i + 1))); }
    /* zoom: the new layout grows out of the box that was pressed, or shrinks back into it */
    let map = (r) => r; const from = st.from; st.from = null;
    if (from) { const inward = pathOf(at).length > from.length + 1, name = inward ? pathOf(at).pop() : from[pathOf(at).length - 1], box = (inward ? lay(walk(root, from)) : now).children?.find((n) => n.data.name === name); if (box) map = inward ? ([a, b, x, y]) => [box.x0 + (a / W) * (box.x1 - box.x0), box.y0 + (b / H) * (box.y1 - box.y0), box.x0 + (x / W) * (box.x1 - box.x0), box.y0 + (y / H) * (box.y1 - box.y0)] : ([a, b, x, y]) => { const kx = W / (box.x1 - box.x0), ky = H / (box.y1 - box.y0); return [(a - box.x0) * kx, (b - box.y0) * ky, (x - box.x0) * kx, (y - box.y0) * ky]; }; }
    const orig = new Map(at.descendants().map((n) => [pathOf(n).slice(at.depth).join(' '), n])), of = (n) => orig.get(pathOf(n).join(' ')), first = c.animate; let k = 0;
    c.svg.style.overflow = 'hidden';
    for (const top of now.children || [now]) {
      const src = of(top), col = c.color(many ? branch(root, src) : 0), kids = top.children || [top];
      if (top.children && top.x1 - top.x0 > 40) { const v = c.val(top.value), w = top.x1 - top.x0, showV = c.measure(top.data.name) + c.measure(v) + 24 < w, t = s('g', {}, s('rect', { x: top.x0, y: top.y0, width: w, height: 24, fill: 'transparent' }), s('rect', { x: top.x0, y: top.y0 + 7, width: 9, height: 9, rx: 2, fill: col }), c.text(top.x0 + 15, top.y0 + 16, fit(c, top.data.name, w - 18), { 'text-anchor': 'start', class: 'gy-ax is-strong' }), showV ? c.text(top.x1 - 2, top.y0 + 16, v, { 'text-anchor': 'end' }) : null); press(c, t, () => go(pathOf(src).slice(1))); c.inspect(t, () => [top.data.name, [{ color: col, label: pct(top.value / now.value, 1), value: top.value }]]); c.svg.append(t); c.fade(t, 300); }
      kids.forEach((n) => {
        const src2 = of(n), sib = src2.depth > 1 ? src2.parent.children : [src2], f = sib.length > 1 ? tint(col, 100 - 42 * (sib.indexOf(src2) / (sib.length - 1))) : col, w = n.x1 - n.x0, h = n.y1 - n.y0; if (w < 1 || h < 1) return;
        const r = s('rect', { rx: Math.min(4, w / 4, h / 4), fill: f }), g = s('g', {}, r), txt = s('g', { 'pointer-events': 'none' }), px = w > 150 && h > 80 ? 15 : 12, ls = h > px + 12 ? wrap(c, n.data.name, w - 16, h > 62 ? 2 : 1, px).filter(Boolean) : [], v = c.val(n.value), roomy = ls.length && !(ls[0].length < 3 && ls[0].endsWith('…'));
        if (roomy) { ls.forEach((t, q) => txt.append(c.text(n.x0 + 9, n.y0 + 8 + px + q * (px + 3), t, { 'text-anchor': 'start', class: 'gy-ax is-strong', style: `font-size:${px}px;fill:${ink(f)}` }))); if (h > ls.length * (px + 3) + 34 && c.measure(v) < w - 16) txt.append(c.text(n.x0 + 9, n.y0 + 10 + px + ls.length * (px + 3), v, { 'text-anchor': 'start', style: `fill:${ink(f)};opacity:.85` })); }
        const to = [n.x0, n.y0, n.x1, n.y1], a = map(to), set = (t) => { const b = a.map((q, z) => q + (to[z] - q) * t); r.setAttribute('x', b[0]); r.setAttribute('y', b[1]); r.setAttribute('width', Math.max(0, b[2] - b[0])); r.setAttribute('height', Math.max(0, b[3] - b[1])); }; enter(c, 620, set, !!from);
        if (from && !G.reduced) txt.animate([{ opacity: 0 }, { opacity: 0, offset: 0.6 }, { opacity: 1 }], 760);
        if (first) g.animate([{ opacity: 0, transform: 'scale(.86)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: k++ * 22, easing: 'cubic-bezier(.22,.8,.24,1)', fill: 'backwards' }), (g.style.transformOrigin = `${(n.x0 + n.x1) / 2}px ${(n.y0 + n.y1) / 2}px`);
        const deep = src2.children ? src2 : top.children ? src : null; if (deep) press(c, g, () => go(pathOf(deep).slice(1)));
        c.inspect(g, () => [n.data.name, [{ color: f, label: pct(n.value / now.value, 1), value: n.value }]]); g.append(txt); c.svg.append(g);
      });
    }
    if (st.focus) { st.focus = false; setTimeout(() => (c.svg.parentNode?.querySelector('.gy-ch-crumbs button') || c.svg.querySelector('.gy-mark'))?.focus({ preventScroll: true })); }
  },
});
