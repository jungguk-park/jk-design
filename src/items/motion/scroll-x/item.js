import G from '@gyeol/core';
import { params } from './item.json';
import { paper, scrub } from '../_util.js';
G.behavior('scroll-x', {
  params,
  mount: paper((el, o) => {
    const row = el.firstElementChild;
    if (G.touch || G.reduced) { row.tabIndex = 0; return () => row.removeAttribute('tabindex'); }
    const items = [...row.children]; let max = 0, offs = [];
    const fit = () => {
      offs.forEach((f) => f()); offs = [];
      // an item taller than the window would be cut off by the pinned stage: swipe the row instead
      el.classList.add('gy-scroll-pin');
      if (items.some((c) => c.offsetHeight > innerHeight)) { el.classList.remove('gy-scroll-pin'); el.style.height = ''; row.tabIndex = 0; max = 0; return; } row.removeAttribute('tabindex');
      // not scrollWidth: only Firefox counts the end padding of a clipped row, so elsewhere the last item stopped flush against the edge
      const last = items.at(-1); max = last ? Math.max(0, Math.round(last.offsetLeft + last.offsetWidth + parseFloat(getComputedStyle(row).paddingInlineEnd) - row.clientWidth)) : 0;
      el.style.height = `calc(100dvh + ${Math.round(max / o.speed)}px)`;
      offs = items.map((c) => scrub(c, { translate: ['0px', `${-max}px`] }, ['contain'], { subject: el }));
    };
    fit(); const ro = new ResizeObserver(fit); ro.observe(row); addEventListener('resize', fit);
    // keyboard: bring a focused item into view by moving the page, not the row
    const focus = (e) => {
      const c = items.find((i) => i.contains(e.target)); if (!c || !max || !e.target.matches(':focus-visible')) return;
      const x = G.clamp(c.offsetLeft + c.offsetWidth / 2 - row.clientWidth / 2, 0, max);
      scrollTo({ top: el.getBoundingClientRect().top + scrollY + x / o.speed, behavior: 'smooth' });
    };
    row.addEventListener('focusin', focus);
    return () => { ro.disconnect(); removeEventListener('resize', fit); row.removeAttribute('tabindex'); offs.forEach((f) => f()); row.removeEventListener('focusin', focus); el.style.height = ''; el.classList.remove('gy-scroll-pin'); };
  }, true),
});
