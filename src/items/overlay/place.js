/* Shared by popover, hover-card, tooltip, menu, tour. Not an item. */
import G from '@gyeol/core';
const OPP = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };
const native = CSS.supports('left: anchor(left)');
/* The name counter lives on G because every item bundles its own copy of this file.
   Keeps a fixed panel next to an element or a point {x, y}. Flips, then shifts to stay on screen.
   With CSS anchor positioning the browser follows scroll itself; otherwise plain pixels. Returns stop(). */
export const place = (panel, anchor, { side = 'bottom', align = 'center', gap = 8 } = {}) => {
  const el = anchor instanceof Element ? anchor : null, css = panel.style;
  if (el && native) { if (!el.style.anchorName) { G._anchor = (G._anchor || 0) + 1; el.style.anchorName = `--gy-a${G._anchor}`; } css.positionAnchor = el.style.anchorName; }
  const run = () => {
    const a = el ? el.getBoundingClientRect() : new DOMRect(anchor.x, anchor.y, 0, 0);
    const w = panel.offsetWidth, h = panel.offsetHeight, vw = document.documentElement.clientWidth, vh = innerHeight, m = 8;
    const room = { top: a.top, bottom: vh - a.bottom, left: a.left, right: vw - a.right };
    let s = side;
    const fits = (k) => room[k] >= (k === 'top' || k === 'bottom' ? h : w) + gap + m;
    if (!fits(s) && (fits(OPP[s]) || room[OPP[s]] > room[s])) s = OPP[s];
    if (!fits(s) && (s === 'left' || s === 'right')) s = room.bottom >= room.top ? 'bottom' : 'top';
    const v = s === 'top' || s === 'bottom';
    const along = (start, size, own, max) => G.clamp(align === 'start' ? start : align === 'end' ? start + size - own : start + (size - own) / 2, m, Math.max(m, max - own - m));
    const x = v ? along(a.left, a.width, w, vw) : s === 'left' ? a.left - gap - w : a.right + gap;
    const y = v ? (s === 'top' ? a.top - gap - h : a.bottom + gap) : along(a.top, a.height, h, vh);
    const follow = el && native, X = follow ? `calc(anchor(left) + ${x - a.left}px)` : x + 'px', Y = follow ? `calc(anchor(top) + ${y - a.top}px)` : y + 'px';
    css.left = X; css.top = Y; css.right = css.bottom = 'auto';
    panel.dataset.side = s;
    css.setProperty('--_arrow', G.clamp(v ? a.left + a.width / 2 - x : a.top + a.height / 2 - y, 16, (v ? w : h) - 16) + 'px');
  };
  const ro = new ResizeObserver(run); ro.observe(panel);
  const stop = G.onScroll(run);
  return () => { ro.disconnect(); stop(); };
};
