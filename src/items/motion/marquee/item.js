import G from '@gyeol/core';
import { params } from './item.json';
import { paper, whileVisible } from '../_util.js';
G.behavior('marquee', {
  params,
  mount: paper((el, o) => {
    if (G.reduced) { el.tabIndex = 0; return () => el.removeAttribute('tabindex'); }
    const nodes = [...el.childNodes], group = G.h('div', { class: 'gy-marquee-group' }, nodes), track = G.h('div', { class: 'gy-marquee-track' }, group);
    el.classList.add('gy-marquee'); el.dataset.fade = o.fade; el.append(track);
    let anim = null, width = 0, held = false, hover = false, live = false, rate = 1, raf = 0, lastY = scrollY, lastT = 0;
    const state = () => { if (anim) held || hover || !live ? anim.pause() : anim.play(); };
    const fit = () => {
      const w = group.getBoundingClientRect().width; if (!w || (w === width && track.children.length > el.clientWidth / w + 1)) return;
      const at = anim ? anim.effect.getComputedTiming().progress || 0 : 0; width = w;
      while (track.children.length > 1) track.lastChild.remove();
      for (let i = Math.ceil(el.clientWidth / w); i > 0; i--) { const c = group.cloneNode(true); c.inert = true; c.setAttribute('aria-hidden', 'true'); c.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id')); track.append(c); }
      if (anim) anim.cancel();
      const duration = (w / o.speed) * 1000;
      anim = track.animate({ transform: ['translateX(0)', `translateX(${-w}px)`] }, { duration, iterations: Infinity, direction: o.direction === 'right' ? 'reverse' : 'normal' });
      anim.currentTime = at * duration; anim.playbackRate = rate; state();
    };
    const ro = new ResizeObserver(fit); ro.observe(el); ro.observe(group);
    // scroll speed adds to the pace, then eases back
    const settle = () => { rate += (1 - rate) * 0.06; if (Math.abs(rate - 1) < 0.02) rate = 1; if (anim) anim.playbackRate = rate; raf = rate === 1 ? 0 : requestAnimationFrame(settle); };
    const offScroll = G.onScroll(() => {
      const now = performance.now(), v = Math.abs(scrollY - lastY) / Math.max(16, now - lastT); lastY = scrollY; lastT = now;
      if (!live || !o.boost || v < 0.1) return;
      rate = Math.max(rate, Math.min(7, 1 + v * 1.6 * o.boost)); if (!raf) raf = requestAnimationFrame(settle);
    });
    const ac = new AbortController(), on = (t, f) => el.addEventListener(t, f, { signal: ac.signal });
    on('pointerenter', (e) => { if (e.pointerType === 'mouse') { hover = true; state(); } }); on('pointerleave', () => { hover = false; state(); });
    on('focusin', (e) => { if (group.contains(e.target)) { hover = true; el.scrollLeft = 0; state(); } }); on('focusout', () => { hover = false; state(); });
    let btn = null;
    if (o.button) {
      const label = () => { btn.innerHTML = G.svg(held ? 'play' : 'pause'); btn.setAttribute('aria-label', held ? '흐르는 띠 다시 움직이기' : '흐르는 띠 멈추기'); };
      btn = G.h('button', { type: 'button', class: 'gy-marquee-toggle', onclick: () => { held = !held; label(); state(); } }); label(); el.append(btn);
    }
    const offLive = whileVisible(el, () => { live = true; state(); }, () => { live = false; state(); });
    return () => { ac.abort(); ro.disconnect(); offScroll(); offLive(); cancelAnimationFrame(raf); if (anim) anim.cancel(); el.replaceChildren(...nodes); el.classList.remove('gy-marquee'); delete el.dataset.fade; };
  }, true),
});
