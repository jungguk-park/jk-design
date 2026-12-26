import G from '@gyeol/core';
import { place } from '../place.js';
import { wireMenu } from '../menu-core.js';
G.element('gy-context-menu', class extends G.Element {
  setup() {
    const [area, panel] = this.children;
    if (!panel.hasAttribute('popover')) panel.popover = 'manual';
    let stop, back, target, press;
    const isOpen = () => panel.matches(':popover-open');
    const close = (refocus = true) => { if (!isOpen()) return; stop(); panel.hidePopover(); if (refocus) back?.focus({ preventScroll: true }); };
    const open = (at, el, key) => {
      if (!this.emit('gy-open', { target: el })) return;
      if (isOpen()) stop(); else back = document.activeElement;
      target = el; panel.showPopover(); stop = place(panel, at, { side: 'bottom', align: 'start', gap: 2 });
      key ? menu.first() : panel.focus({ preventScroll: true });
    };
    const menu = wireMenu(this, panel, close);
    this.on(this, 'gy-select', (e) => { e.detail.target = target; }, { capture: true });
    this.on(area, 'contextmenu', (e) => {
      e.preventDefault(); clearTimeout(press);
      const key = e.button !== 2 && e.pointerType !== 'touch'; // keyboard-made events are not from the right button
      open(key ? e.target : { x: e.clientX, y: e.clientY }, e.target, key);
    });
    /* Safari has no keyboard shortcut that sends contextmenu, so the two keys are handled here as well */
    this.on(area, 'keydown', (e) => { if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) { e.preventDefault(); open(e.target, e.target, true); } });
    /* iOS sends no contextmenu event, so a long press is timed here */
    this.on(area, 'touchstart', (e) => { const { clientX: x, clientY: y } = e.touches[0], el = e.target; clearTimeout(press); press = setTimeout(() => { if (!isOpen()) open({ x, y }, el); }, 500); }, { passive: true });
    for (const t of ['touchmove', 'touchend', 'touchcancel']) this.on(area, t, () => clearTimeout(press), { passive: true });
    this.on(panel, 'contextmenu', (e) => e.preventDefault());
    this.on(document, 'pointerdown', (e) => { if (!panel.contains(e.target)) close(false); }, { capture: true });
    this.on(document, 'keydown', (e) => { if (e.key === 'Escape' && isOpen()) { e.preventDefault(); close(); } });
    this.on(window, 'blur', () => close(false));
    this.off(() => { clearTimeout(press); close(false); });
  }
});
