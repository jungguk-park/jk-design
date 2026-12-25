import G from '@gyeol/core';
import { params } from './item.json';
import { paper } from '../../motion/_util.js';
import { split } from '../_split.js';
G.behavior('text-read', {
  params,
  mount: paper((el, o) => {
    if (G.reduced) return;
    const { units, restore } = split(el), n = units.length, soft = 5, shown = units.map(() => -1), ink = getComputedStyle(el).color;
    // a word in its own colour has less contrast to lose, so it starts nearer to full
    const dim = units.map((u) => (getComputedStyle(u).color === ink ? o.dim : o.dim + (1 - o.dim) * 0.4));
    const off = G.onScroll(() => {
      const r = el.getBoundingClientRect(), h = innerHeight; if (r.bottom < -h || r.top > 2 * h) return;
      const left = document.documentElement.scrollHeight - h - scrollY; // near the page end, finish by the time scrolling stops
      const a = r.top - o.start * h, span = r.height + (o.start - o.end) * h, p = Math.max(-a / span, left < 1 ? 1 : 0, -a / Math.max(1, Math.min(span, left - a)));
      const head = G.clamp(p) * (n + soft);
      units.forEach((u, i) => { const v = dim[i] + (1 - dim[i]) * G.clamp((head - i) / soft); if (Math.abs(v - shown[i]) > 0.004) { shown[i] = v; u.style.opacity = v.toFixed(3); } });
    });
    return () => { off(); restore(); };
  }, true),
});
