import G from '@gyeol/core';
import { params } from './item.json';
import { claim, onSeen, paper, token } from '../../motion/_util.js';
import { split } from '../_split.js';
G.behavior('text-lines', {
  params,
  mount: paper((el, o) => {
    if (claim(el) || G.reduced) return;
    const s = split(el, o.by === 'char' ? 'char' : 'word');
    // every word carries its own mask, so lines may re-wrap at any width while it runs
    const inner = s.units.map((u) => { const i = G.h('span', { class: 'gy-text-lines-in' }, ...u.childNodes); u.append(i); u.classList.add('gy-text-lines-mask'); return i; });
    let anims = [];
    el.classList.add('is-held');
    const off = onSeen(el, () => {
      const easing = token(el, 'ease'); let line = -1, y = -1e9;
      const rank = s.units.map((u, i) => { if (u.offsetTop > y + 4) { y = u.offsetTop; line++; } return o.by === 'line' ? line : i; });
      el.classList.remove('is-held');
      anims = inner.map((n, i) => n.animate({ transform: [`translateY(125%) rotate(${o.turn}deg)`, 'translateY(0) rotate(0deg)'] }, { duration: o.duration, delay: o.delay + rank[i] * o.stagger, easing, fill: 'backwards' }));
      Promise.all(anims.map((a) => a.finished)).then(s.restore, () => {});
    });
    return () => { off(); anims.forEach((a) => a.cancel()); el.classList.remove('is-held'); s.restore(); };
  }),
});
