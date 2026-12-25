import G from '@gyeol/core';
import { params } from './item.json';
import { onSeen } from '../../motion/_util.js';
import { split } from '../_split.js';
G.behavior('text-wave', {
  params,
  mount(el, o) {
    if (G.reduced) return;
    const s = split(el, 'char'), ac = new AbortController(), host = el.closest('a, button') || el; let busy = false;
    const run = () => {
      if (busy) return; busy = true;
      const all = s.units.map((u, i) => u.animate({ transform: ['translateY(0) scaleY(1)', `translateY(0) scaleY(0.9)`, `translateY(${-o.height}em) scaleY(1.06)`, `translateY(${o.height * 0.14}em) scaleY(0.96)`, 'translateY(0) scaleY(1)'], offset: [0, 0.14, 0.42, 0.78, 1] }, { duration: 820, delay: i * o.stagger, easing: 'ease-in-out' }));
      Promise.all(all.map((a) => a.finished)).then(() => { busy = false; }, () => {});
    };
    s.units.forEach((u) => { u.style.transformOrigin = '50% 90%'; });
    for (const t of ['pointerenter', 'focus']) host.addEventListener(t, run, { signal: ac.signal });
    const off = o.on === 'view' ? onSeen(el, run) : () => {};
    return () => { ac.abort(); off(); s.units.forEach((u) => u.getAnimations().forEach((a) => a.cancel())); s.restore(); };
  },
});
