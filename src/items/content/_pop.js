/* Shared by footnote, glossary and hotspot: a native popover placed next to its button. */
export default function pop(G, el, btn, panel, { hover = false, gap = 8 } = {}) {
  let stop = null, timer = 0, soft = false;
  panel.popover = 'auto'; btn.popoverTargetElement = panel;
  const place = () => {
    if (!panel.matches(':popover-open')) return;
    const r = btn.getBoundingClientRect(), w = panel.offsetWidth, h = panel.offsetHeight, W = document.documentElement.clientWidth, H = innerHeight;
    if (r.bottom < 0 || r.top > H) { panel.hidePopover(); return; }
    const cx = r.left + r.width / 2, x = G.clamp(cx - w / 2, 12, Math.max(12, W - w - 12)), up = r.bottom + gap + h > H - 8 && r.top - gap - h > 8;
    panel.style.left = x + 'px'; panel.style.top = (up ? r.top - gap - h : r.bottom + gap) + 'px';
    panel.style.transformOrigin = `${cx - x}px ${up ? '100%' : '0'}`;
  };
  el.on(panel, 'beforetoggle', (e) => {
    if (e.newState === 'open') requestAnimationFrame(() => { place(); stop ||= G.onScroll(place); });
    else { soft = false; if (stop) { stop(); stop = null; } }
  });
  el.off(() => { clearTimeout(timer); if (stop) stop(); });
  if (!hover) return;
  const later = (fn, ms) => { clearTimeout(timer); timer = setTimeout(fn, ms); };
  const mouse = (fn) => (e) => e.pointerType === 'mouse' && fn();
  el.on(btn, 'pointerenter', mouse(() => later(() => { if (!panel.matches(':popover-open')) { panel.showPopover(); soft = true; } }, 220)));
  el.on(btn, 'pointerleave', mouse(() => later(() => soft && panel.hidePopover(), 200)));
  el.on(panel, 'pointerenter', () => clearTimeout(timer));
  el.on(panel, 'pointerleave', mouse(() => later(() => soft && panel.hidePopover(), 200)));
  /* a click after a hover pins the panel open instead of closing it */
  el.on(btn, 'click', (e) => { clearTimeout(timer); if (soft) { e.preventDefault(); soft = false; } });
}
