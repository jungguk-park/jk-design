import G from '@gyeol/core';
import { params } from './item.json';
import { claim, onSeen, paper, token } from '../../motion/_util.js';
import { split } from '../_split.js';
G.behavior('text-focus', {
  params,
  mount: paper((el, o) => {
    if (claim(el) || G.reduced) return;
    const s = split(el), order = s.units.map((_, i) => i);
    if (o.order === 'random') { const r = G.rand(order.length * 7 + 3); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } }
    const anims = s.units.map((u, i) => { const a = u.animate([{ opacity: 0, filter: `blur(${o.blur}px)`, transform: 'translateY(0.12em) scale(1.04)' }, { opacity: 1, filter: `blur(${o.blur * 0.3}px)`, offset: 0.4 }, { opacity: 1, filter: 'blur(0px)', transform: 'none' }], { duration: o.duration, delay: order[i] * o.stagger, easing: token(el, 'ease'), fill: 'backwards' }); a.pause(); return a; });
    const off = onSeen(el, () => { anims.forEach((a) => a.play()); Promise.all(anims.map((a) => a.finished)).then(s.restore, () => {}); });
    return () => { off(); anims.forEach((a) => a.cancel()); s.restore(); };
  }),
});
