/* Anchored top-layer panel: opens under its anchor, flips above when there is no room, stays inside the viewport.
   Dismisses on outside press, Escape, and when focus leaves the host. */
import G from '@gyeol/core';

export const place = (anchor, panel, { match = false, end = false } = {}) => {
  const vv = window.visualViewport, vw = document.documentElement.clientWidth, top = vv ? vv.offsetTop : 0, vh = vv ? vv.height : innerHeight;
  const a = anchor.getBoundingClientRect(), gap = 6, edge = 8;
  Object.assign(panel.style, { position: 'fixed', margin: 0, inset: 'auto', maxHeight: '', maxWidth: vw - edge * 2 + 'px', width: match ? a.width + 'px' : '' });
  const w = panel.offsetWidth, h = panel.offsetHeight, below = top + vh - a.bottom - gap - edge, above = a.top - top - gap - edge;
  const up = h > below && above > below, room = Math.max(up ? above : below, 120);
  panel.style.maxHeight = room + 'px';
  panel.style.left = G.clamp(end || a.left + w > vw - edge ? a.right - w : a.left, edge, Math.max(edge, vw - w - edge)) + 'px';
  panel.style.top = (up ? a.top - gap - Math.min(h, room) : a.bottom + gap) + 'px';
  panel.dataset.side = up ? 'top' : 'bottom';
};

/* panel must have popover="manual". returns {show, hide, open} */
export const popup = (host, anchor, panel, { match, end, onHide } = {}) => {
  let ac = null;
  const pop = {
    get open() { return !!ac; },
    place: () => ac && place(anchor, panel, { match, end }),
    show() {
      if (ac) return pop.place();
      ac = new AbortController(); const o = { signal: ac.signal };
      panel.showPopover(); pop.place();
      const inside = (t) => t instanceof Node && (host.contains(t) || panel.contains(t));
      document.addEventListener('pointerdown', (e) => { if (!inside(e.target)) pop.hide(); }, o);
      host.addEventListener('focusout', (e) => { if (e.relatedTarget && !inside(e.relatedTarget)) pop.hide(); }, o);
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); pop.hide(true); } }, { ...o, capture: true });
      const stop = G.onScroll(pop.place);
      if (window.visualViewport) visualViewport.addEventListener('resize', pop.place, o);
      ac.signal.addEventListener('abort', stop);
      host.toggleAttribute('open', true);
    },
    /* viaKey: closed by Escape, so the caller can give focus back */
    hide(viaKey = false) { if (!ac) return; ac.abort(); ac = null; if (panel.matches(':popover-open')) panel.hidePopover(); host.toggleAttribute('open', false); onHide && onHide(viaKey); },
  };
  host.off(() => pop.hide());
  return pop;
};
