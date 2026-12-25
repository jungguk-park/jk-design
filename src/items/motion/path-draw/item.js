import G from '@gyeol/core';
import { params } from './item.json';
import { claim, onSeen, paper, reach, refit, scrub, token } from '../_util.js';
G.behavior('path-draw', {
  params,
  mount: paper((el, o) => {
    if (claim(el) || G.reduced) return;
    const shapes = [...el.querySelectorAll('path,line,polyline,polygon,circle,ellipse,rect,text,image')].filter((s) => !s.closest('[data-static],defs,clipPath,mask'));
    const plan = shapes.map((s, i) => {
      const cs = getComputedStyle(s), line = cs.stroke !== 'none' && cs.strokeDasharray === 'none' && s.getTotalLength;
      if (line && !s.hasAttribute('pathLength')) s.setAttribute('pathLength', 1);
      const len = line ? +s.getAttribute('pathLength') : 0;
      // the short opacity ramp hides the dot a round cap leaves at zero length
      const frames = line ? [{ strokeDasharray: `${len} ${len}`, strokeDashoffset: len, opacity: 0, ...(cs.fill !== 'none' && { fillOpacity: 0 }) }, { opacity: cs.opacity, offset: 0.02 }, ...(cs.fill !== 'none' ? [{ fillOpacity: 0, offset: 0.7 }] : []), { strokeDasharray: `${len} ${len}`, strokeDashoffset: 0, opacity: cs.opacity, ...(cs.fill !== 'none' && { fillOpacity: cs.fillOpacity }) }]
        : [{ opacity: 0 }, { opacity: cs.opacity }];
      return [s, frames, i, line];
    });
    if (o.on === 'scroll') {
      return refit(() => {
        const n = plan.length, k = Math.min(1, reach(el) / 0.74); // finishes even at the end of the page
        const offs = plan.map(([s, f, i]) => scrub(s, f, ['cover', k * (0.2 + (0.35 * i) / n), k * (0.38 + (0.35 * (i + 1)) / n)], { subject: el }));
        return () => offs.forEach((x) => x());
      });
    }
    const anims = plan.map(([s, f, i, line]) => { const a = s.animate(f, { duration: line ? o.duration : o.duration / 2, delay: i * o.stagger, easing: token(el, 'ease-inout'), fill: 'backwards' }); a.pause(); return a; });
    const off = onSeen(el, () => anims.forEach((a) => a.play()));
    return () => { off(); anims.forEach((a) => a.cancel()); };
  }),
});
