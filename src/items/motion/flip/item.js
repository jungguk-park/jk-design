import G from '@gyeol/core';
import { params } from './item.json';
import { token } from '../_util.js';
G.behavior('flip', {
  params,
  mount(el, o) {
    el.classList.add('gy-flip');
    let seen = new Map();
    const kids = () => [...el.children].filter((c) => !c.hasAttribute('data-ghost'));
    const box = (c) => (c.offsetWidth ? { x: c.offsetLeft, y: c.offsetTop, w: c.offsetWidth, h: c.offsetHeight } : null);
    const read = () => new Map(kids().map((c) => [c, box(c)]));
    const drift = (c) => { const t = getComputedStyle(c).transform; if (t === 'none') return [0, 0]; const m = new DOMMatrix(t); return [m.e, m.f]; };
    const opts = { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class', 'style', 'data-view', 'data-order'] };
    const run = () => {
      const was = seen, from = new Map(kids().map((c) => [c, c._flip ? drift(c) : [0, 0]]));
      seen = read();
      if (G.reduced) return;
      const easing = token(el, 'ease'), t = (i) => ({ duration: o.duration, delay: Math.min(i, 24) * o.stagger, easing, fill: 'backwards' });
      let i = 0;
      seen.forEach((b, c) => {
        const a = was.get(c); if (!b) return;
        if (!a) { c.animate({ opacity: [0, 1], scale: ['0.92', '1'] }, t(i++)); return; }
        const [mx, my] = from.get(c), dx = a.x + mx - b.x, dy = a.y + my - b.y, sx = a.w / b.w, sy = a.h / b.h, grow = Math.abs(sx - 1) > 0.01 || Math.abs(sy - 1) > 0.01;
        if (Math.abs(dx) + Math.abs(dy) < 1 && !grow) return;
        if (c._flip) c._flip.cancel();
        // text never stretches: a size change is shown as an opening edge
        const an = c._flip = c.animate({ transform: [`translate(${dx}px, ${dy}px)`, 'translate(0, 0)'], ...(grow && { clipPath: [`inset(0 ${Math.max(0, 100 - sx * 100)}% ${Math.max(0, 100 - sy * 100)}% 0)`, 'inset(0 0% 0% 0)'] }) }, t(i++));
        an.onfinish = an.oncancel = () => { if (c._flip === an) c._flip = null; };
      });
      // leaving items fade where they stood
      was.forEach((a, c) => {
        if (!a || seen.get(c)) return;
        const g = c.cloneNode(true); g.hidden = false; g.dataset.ghost = ''; g.inert = true; g.setAttribute('aria-hidden', 'true'); g.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id')); g.removeAttribute('id');
        g.style.cssText += `;position:absolute;margin:0;left:${a.x}px;top:${a.y}px;width:${a.w}px;height:${a.h}px;z-index:-1;pointer-events:none`;
        el.append(g); g.animate({ opacity: [1, 0], scale: ['1', '0.94'] }, { duration: o.duration * 0.5, easing, fill: 'forwards' }).finished.finally(() => g.remove());
      });
    };
    const mo = new MutationObserver((ms) => {
      const own = ms.some((m) => (m.type === 'childList' ? m.target === el && [...m.addedNodes, ...m.removedNodes].some((n) => n.nodeType === 1 && !n.hasAttribute('data-ghost')) : m.target === el || m.target.parentNode === el && !m.target.hasAttribute('data-ghost')));
      if (own) { run(); mo.takeRecords(); }
    });
    mo.observe(el, opts);
    seen = read();
    const ro = new ResizeObserver(() => { seen = read(); }); ro.observe(el);
    return () => { mo.disconnect(); ro.disconnect(); el.querySelectorAll(':scope > [data-ghost]').forEach((g) => g.remove()); kids().forEach((c) => c._flip && c._flip.cancel()); el.classList.remove('gy-flip'); };
  },
});
