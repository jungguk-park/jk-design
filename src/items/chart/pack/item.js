import G from '@gyeol/core';
import { d3, s } from '@gyeol/chart';
import { pack } from 'd3-hierarchy';
import { empty, fit, focus, ground, ink, pct, tint, uid, wrap } from '../_kit.js';
import { branch, pathOf, tree } from '../_tree.js';
import { params } from './item.json';
G.chart('pack', {
  params, height: (W) => Math.round(G.clamp(W * 0.8, 320, 520)),
  render(c) {
    ground(c);
    const root = tree(c).sort((a, b) => b.value - a.value); if (!root.value) return empty(c); const deep = root.height > 1, S = Math.min(c.W, c.H), many = deep && root.children.length <= 8;
    pack().size([S - 4, S - 4]).padding((n) => (n.depth === 0 && deep ? 20 : 3))(root); const ox = (c.W - S) / 2 + 2, sets = [], late = [];
    root.children.forEach((top) => {
      const col = c.color(many ? branch(root, top) : 0), set = { key: top.data.name, nodes: [], on: [] }; sets.push(set);
      top.each((n) => { if (!n.value) return;
        const x = n.x + ox, y = n.y + 2, leaf = !n.children, f = leaf ? tint(col, deep ? 88 : 100) : tint(col, 10 + n.depth * 6), dot = s('circle', { cx: x, cy: y, r: n.r, fill: f }), g = s('g', {}, dot);
        c.inspect(g, () => [deep ? pathOf(n).slice(1).join(' › ') : n.data.name, [{ color: col, label: pct(n.value / root.value, 1), value: n.value }]]);
        if (c.animate) { dot.style.transformOrigin = `${x}px ${y}px`; dot.animate([{ transform: 'scale(0)' }, { transform: 'none' }], { duration: 700, delay: n.depth * 140 + (n.parent.children.indexOf(n)) * 25, easing: 'cubic-bezier(.2,1.25,.35,1)', fill: 'backwards' }); }
        if (leaf && n.r > 15) { const px = G.clamp(n.r / 3.4, 11, 20), ls = wrap(c, n.data.name, n.r * 1.68, n.r > 34 ? 2 : 1, px), v = c.val(n.value), two = n.r > 26 && c.measure(v) < n.r * 1.5; if (ls[0] && !(ls[0].endsWith('…') && ls[0].length < 3)) { const h = ls.length * (px + 2) + (two ? 15 : 0), t = s('g', { 'pointer-events': 'none' }, ls.map((l, i) => c.text(x, y - h / 2 + px * 0.88 + i * (px + 2), l, { class: 'gy-ax is-strong', style: `font-size:${px}px;fill:${ink(f)}` })), two ? c.text(x, y + h / 2 - 2, v, { style: `fill:${ink(f)};opacity:.85` }) : null); g.append(t); c.fade(t, 600); } }
        /* branch names ride the rim of their circle */
        if (!leaf && n.depth === 1) { const id = uid(), r = n.r + 6; late.push(s('path', { id, d: `M${x - r},${y}A${r},${r} 0 0 1 ${x + r},${y}`, fill: 'none' }), s('text', { class: 'gy-ax is-strong gy-ch-halo', 'text-anchor': 'middle', 'pointer-events': 'none' }, s('textPath', { href: '#' + id, startOffset: '50%' }, fit(c, n.data.name, r * 2.6)))); }
        c.svg.append(g); set.nodes.push(g); if (deep) set.on.push(g);
      });
    });
    c.svg.append(...late); late.forEach((n) => c.fade(n, 500)); if (deep) focus(c, sets, false);
  },
});
