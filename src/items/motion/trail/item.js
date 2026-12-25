import G from '@gyeol/core';
import { params } from './item.json';
import { token } from '../_util.js';
G.behavior('trail', {
  params,
  mount(el, o) {
    const box = el.querySelector('[data-trail]');
    if (G.touch || G.reduced) { box.tabIndex = 0; return () => box.removeAttribute('tabindex'); }
    const imgs = [...box.children], ac = new AbortController();
    const ease = token(el, 'ease'), easeIn = token(el, 'ease-in'), r = token(el, 'r-md') || '0px';
    el.classList.add('gy-trail'); el.style.setProperty('--_w', o.size + 'px');
    imgs.forEach((i) => { i.loading = 'eager'; });
    let n = 0, z = 0, last = null;
    const place = (x, y, dx, dy) => {
      const im = imgs[n++ % imgs.length]; im.style.zIndex = ++z;
      im.getAnimations().forEach((a) => a.cancel());
      const turn = G.clamp(dx / 14, -9, 9), at = (px, py, s, a) => `translate(${px}px, ${py}px) translate(-50%, -50%) rotate(${a}deg) scale(${s})`;
      im.animate([
        { transform: at(x - dx * 0.9, y - dy * 0.9, 0.72, turn * 0.2), clipPath: `inset(42% 42% round ${r})`, opacity: 1, easing: ease },
        { transform: at(x, y, 1, turn), clipPath: `inset(0% 0% round ${r})`, opacity: 1, offset: 0.42, easing: easeIn },
        { transform: at(x + dx * 0.15, y + dy * 0.15 + 40, 0.86, turn * 1.5), clipPath: `inset(50% 0% round ${r})`, opacity: 1 },
      ], { duration: o.life });
    };
    el.addEventListener('pointermove', (e) => {
      const b = el.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
      if (!last) { last = [x, y]; return; }
      const dx = x - last[0], dy = y - last[1], d = Math.hypot(dx, dy);
      if (d < o.gap) return;
      place(x, y, (dx / d) * o.gap, (dy / d) * o.gap); last = [x, y];
    }, { passive: true, signal: ac.signal });
    el.addEventListener('pointerleave', () => { last = null; }, { signal: ac.signal });
    return () => { ac.abort(); el.classList.remove('gy-trail'); imgs.forEach((i) => { i.style.zIndex = ''; i.getAnimations().forEach((a) => a.cancel()); }); };
  },
});
