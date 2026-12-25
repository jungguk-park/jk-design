import G from '@gyeol/core';
import { params } from './item.json';
import { token } from '../_util.js';
let current = null; // a second press skips the first transition, which must not clean up after the second
G.behavior('theme-wipe', {
  params,
  mount(el, o) {
    const root = document.documentElement, toggle = !o.theme && o.mode === 'toggle';
    const sync = () => el.setAttribute('aria-pressed', o.theme ? G.theme().theme === o.theme : G.isDark() === (o.mode !== 'light'));
    const click = async () => {
      const next = o.theme ? { theme: o.theme === 'gyeol' ? '' : o.theme } : { mode: toggle ? (G.isDark() ? 'light' : 'dark') : o.mode };
      const apply = () => { const now = G.theme(next); sync(); el.dispatchEvent(new CustomEvent('gy-change', { bubbles: true, detail: now })); };
      if (!document.startViewTransition || G.reduced) return apply();
      const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      const easing = token(el, 'ease-inout'); root.classList.add('gy-wiping');
      const vt = document.startViewTransition(apply);
      current = vt; vt.finished.finally(() => { if (current === vt) root.classList.remove('gy-wiping'); });
      try { await vt.ready; } catch { return; }
      root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${R + 2}px at ${x}px ${y}px)`] }, { duration: o.duration, easing, fill: 'both', pseudoElement: '::view-transition-new(root)' });
      root.animate({ filter: ['brightness(1)', 'brightness(0.86)'] }, { duration: o.duration, easing, fill: 'both', pseudoElement: '::view-transition-old(root)' });
    };
    el.addEventListener('click', click); document.addEventListener('gy:theme', sync); sync();
    return () => { el.removeEventListener('click', click); document.removeEventListener('gy:theme', sync); el.removeAttribute('aria-pressed'); };
  },
});
