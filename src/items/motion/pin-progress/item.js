import G from '@gyeol/core';
import { params } from './item.json';
import { paper, progress } from '../_util.js';
const RANGE = { pin: ['contain'], view: ['cover'], enter: ['entry'] };
G.behavior('pin-progress', {
  params,
  mount: paper((el, o) => {
    let step = -1;
    const off = progress(el, RANGE[o.range], (p) => {
      el.style.setProperty('--p', G.reduced ? 1 : p.toFixed(4));
      const s = Math.min(o.steps - 1, Math.floor(p * o.steps));
      if (o.steps && s !== step) { step = s; el.dataset.step = s; el.dispatchEvent(new CustomEvent('gy-step', { bubbles: true, detail: { step: s } })); }
    });
    return () => { off(); el.style.removeProperty('--p'); el.removeAttribute('data-step'); };
  }, true),
});
