import G from '@gyeol/core';
import { params } from './item.json';
import { paper, refit, scrub } from '../_util.js';
G.behavior('parallax', {
  params,
  mount: paper((el, o) => {
    if (G.reduced) return;
    return refit(() => {
      const h = innerHeight, r = el.getBoundingClientRect(), top = r.top + scrollY, d = o.depth * 100;
      // already on screen at the top of the page: start from the designed position instead of an offset one
      const p0 = !o.frame && top < h ? G.clamp((h - top) / (h + r.height)) : 0;
      const scale = o.frame ? 1 + 2 * Math.abs(o.depth) : 1;
      return scrub(el, { translate: p0 ? ['0px 0%', `0px ${2 * d * (1 - p0)}%`] : [`0px ${-d}%`, `0px ${d}%`], ...(o.frame && { scale: [scale, scale] }) }, ['cover', p0, 1]);
    });
  }, true),
});
