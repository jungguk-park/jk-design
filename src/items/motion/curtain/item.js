import G from '@gyeol/core';
import { params } from './item.json';
import { onSeen, paper, reach, refit, scrub, token } from '../_util.js';
G.behavior('curtain', {
  params,
  mount: paper((el, o) => {
    if (G.reduced) return;
    const n = innerWidth < 600 ? Math.ceil(o.panels / 2) : o.panels, col = /^[a-z][\w-]*$/.test(o.color) ? `var(--gy-${o.color})` : o.color;
    const panels = Array.from({ length: n }, () => G.h('i', {})), veil = G.h('span', { class: 'gy-curtain-veil', 'aria-hidden': 'true', style: { '--_c': col } }, panels);
    el.classList.add('gy-curtain'); el.append(veil);
    const lift = { transform: ['translateY(0) scaleY(1)', 'translateY(0) scaleY(0)'] }, easing = token(el, 'ease-inout');
    let offs;
    if (o.on === 'view') {
      const anims = panels.map((p, i) => { const a = p.animate(lift, { duration: 900, delay: 120 + i * 70, easing, fill: 'both' }); a.pause(); return a; });
      offs = [onSeen(el, () => anims.forEach((a) => a.play()))];
    } else {
      offs = [refit(() => {
        const k = Math.min(1, reach(el) * 1.6); // sections near the page end still open fully
        const f = panels.map((p, i) => scrub(p, lift, ['cover', k * (0.24 + (0.14 * i) / n), k * (0.4 + (0.2 * (i + 1)) / n)], { subject: el, easing: 'cubic-bezier(0.5, 0, 0.3, 1)' }));
        return () => f.forEach((x) => x());
      })];
    }
    return () => { offs.forEach((f) => f()); veil.remove(); el.classList.remove('gy-curtain'); };
  }, true),
});
