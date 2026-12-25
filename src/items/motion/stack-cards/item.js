import G from '@gyeol/core';
import { params } from './item.json';
import { paper } from '../_util.js';
G.behavior('stack-cards', {
  params,
  mount: paper((el, o) => {
    if (G.reduced) return;
    const cards = [...el.children]; let off = null;
    el.classList.add('gy-stack-cards');
    cards.forEach((c, i) => { c.style.setProperty('--_i', i); });
    el.style.setProperty('--_top', o.top + 'px'); el.style.setProperty('--_gap', o.gap + 'px');
    const draw = () => {
      const r = cards.map((c) => c.getBoundingClientRect());
      const arrived = r.map((b, i) => (i ? G.clamp(1 - (b.top - o.top - i * o.gap) / (r[i - 1].height || 1)) : 0));
      let over = 0;
      for (let i = cards.length - 1; i >= 0; i--) {
        cards[i].style.scale = 1 - o.scale * over;
        cards[i].style.setProperty('--_dim', (o.dim * G.clamp(over)).toFixed(3));
        over += arrived[i];
      }
    };
    const fit = () => {
      const ok = cards.every((c) => c.offsetHeight < innerHeight - o.top - o.gap * cards.length - 8);
      el.classList.toggle('is-flat', !ok);
      if (ok && !off) off = G.onScroll(draw);
      else if (!ok && off) { off(); off = null; cards.forEach((c) => { c.style.scale = ''; c.style.removeProperty('--_dim'); }); }
    };
    const ro = new ResizeObserver(fit); cards.forEach((c) => ro.observe(c)); addEventListener('resize', fit);
    // a link inside a covered card: bring its card back on top
    const focus = (e) => {
      const i = cards.findIndex((c) => c.contains(e.target)); if (!off || i < 0 || !e.target.matches(':focus-visible')) return;
      const gap = parseFloat(getComputedStyle(el).rowGap) || 0, y = cards.slice(0, i).reduce((s, c) => s + c.offsetHeight + gap, 0);
      scrollTo({ top: el.getBoundingClientRect().top + scrollY + y - o.top - i * o.gap });
    };
    el.addEventListener('focusin', focus);
    return () => { el.removeEventListener('focusin', focus); ro.disconnect(); removeEventListener('resize', fit); if (off) off(); el.classList.remove('gy-stack-cards', 'is-flat'); cards.forEach((c) => { c.style.scale = ''; ['--_i', '--_dim'].forEach((p) => c.style.removeProperty(p)); }); };
  }, true),
});
