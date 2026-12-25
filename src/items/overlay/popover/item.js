import G from '@gyeol/core';
import { place } from '../place.js';
G.element('gy-popover', class extends G.Element {
  setup() {
    const [btn, panel] = this.children; this.panel = panel;
    if (!panel.hasAttribute('popover')) panel.popover = 'auto';
    if (!btn.hasAttribute('popovertarget')) btn.setAttribute('popovertarget', G.id(panel, 'gy-pop'));
    if (!panel.hasAttribute('role')) panel.setAttribute('role', 'dialog');
    btn.setAttribute('aria-haspopup', 'dialog');
    let stop;
    this.on(panel, 'beforetoggle', (e) => {
      if (e.target !== panel) return;
      if (e.newState === 'open') requestAnimationFrame(() => { if (this.isConnected) { stop?.(); stop = place(panel, btn, { side: this.str('side', 'bottom'), align: this.str('align', 'center'), gap: this.bool('no-arrow') ? 6 : 12 }); } });
      else { stop?.(); stop = null; }
    });
    this.on(panel, 'toggle', (e) => { if (e.target === panel) this.emit('gy-toggle', { open: e.newState === 'open' }); });
    this.off(() => stop?.());
  }
  open() { this.panel.showPopover(); }
  close() { this.panel.hidePopover(); }
});
