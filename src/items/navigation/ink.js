/* One moving highlight for tabs and glide-nav. Not an item. */
import G from '@gyeol/core';
export const ink = (box, cls) => {
  const el = G.h('span', { class: cls, 'aria-hidden': 'true' }); box.append(el);
  let at;
  const put = () => { if (at) for (const [k, v] of [['x', at.offsetLeft], ['y', at.offsetTop], ['w', at.offsetWidth], ['h', at.offsetHeight]]) el.style.setProperty('--_' + k, v + 'px'); };
  const still = (fn) => { el.style.transition = 'none'; fn(); el.offsetWidth; el.style.transition = ''; };
  const ro = new ResizeObserver(() => still(put)); ro.observe(box);
  return {
    to(t) { const first = !at; at?.removeAttribute('data-ink'); at = t; t?.setAttribute('data-ink', ''); el.toggleAttribute('data-on', !!t); if (t) first ? still(put) : put(); },
    remove() { ro.disconnect(); el.remove(); at?.removeAttribute('data-ink'); },
  };
};
