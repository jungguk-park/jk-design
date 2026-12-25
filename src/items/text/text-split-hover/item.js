import G from '@gyeol/core';
import { params } from './item.json';
import { split } from '../_split.js';
G.behavior('text-split-hover', {
  params,
  mount(el, o) {
    const s = split(el, 'char'), host = el.closest('a, button') || el;
    host.classList.add('gy-split-hover');
    s.units.forEach((u, i) => { u.classList.add('gy-roll-c'); u.style.setProperty('--_d', `${i * o.stagger}ms`); const c = u.textContent; u.replaceChildren(G.h('span', { 'data-c': c }, c)); });
    if (o.color) el.style.setProperty('--_roll', `var(--gy-${o.color})`);
    return () => { host.classList.remove('gy-split-hover'); el.style.removeProperty('--_roll'); s.restore(); };
  },
});
