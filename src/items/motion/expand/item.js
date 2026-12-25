import G from '@gyeol/core';
import { params } from './item.json';
import { paper, scrub, token } from '../_util.js';
G.behavior('expand', {
  params,
  mount: paper((el, o) => {
    if (G.reduced) return;
    const stage = el.firstElementChild, media = stage.querySelector(':scope > :is(img, video, gy-fx, gy-media, picture)'), rest = [...stage.children].filter((c) => c !== media);
    el.classList.add('gy-expand'); el.style.height = `${(1 + o.length) * 100}dvh`;
    const x = (100 - Math.max(o.from, innerWidth < 600 ? 78 : 0)) / 2, y = innerWidth < 600 ? 30 : Math.min(30, x), r = token(el, 'r-xl') || '0px', opt = { subject: el };
    const offs = [
      scrub(media, { clipPath: [`inset(${y}% ${x}% round ${r})`, 'inset(0% 0% round 0px)'] }, ['contain', 0, 0.72], { ...opt, easing: 'cubic-bezier(0.45, 0, 0.35, 1)' }),
      ...(media.matches('gy-fx') ? [] : [scrub(media, { scale: ['1.18', '1'] }, ['contain', 0, 1], opt)]),
      ...rest.map((c) => scrub(c, { opacity: [0, 1], translate: ['0px 48px', '0px 0px'] }, ['contain', 0.62, 0.9], opt)),
    ];
    // a link reached by keyboard must not stay behind the closed picture
    const focus = (e) => { if (rest.some((c) => c.contains(e.target)) && e.target.matches(':focus-visible')) scrollTo({ top: el.getBoundingClientRect().bottom + scrollY - innerHeight }); };
    el.addEventListener('focusin', focus);
    return () => { el.removeEventListener('focusin', focus); offs.forEach((f) => f()); el.style.height = ''; el.classList.remove('gy-expand'); };
  }, true),
});
