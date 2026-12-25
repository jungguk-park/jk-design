import G from '@gyeol/core';
import { place } from '../place.js';
import { wireMenu } from '../menu-core.js';
G.element('gy-menu', class extends G.Element {
  setup() {
    const [btn, panel] = this.children; this.btn = btn; this.panel = panel;
    if (!panel.hasAttribute('popover')) panel.popover = 'auto';
    if (!btn.hasAttribute('popovertarget')) btn.setAttribute('popovertarget', G.id(panel, 'gy-menu'));
    btn.setAttribute('aria-haspopup', 'menu');
    const menu = wireMenu(this, panel, () => this.close());
    let stop, start = 'panel';
    this.on(btn, 'keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') start = 'first';
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); start = e.key === 'ArrowUp' ? 'last' : 'first'; this.open(); }
    });
    this.on(btn, 'pointerdown', () => { start = 'panel'; });
    this.on(panel, 'beforetoggle', (e) => {
      if (e.newState === 'open') requestAnimationFrame(() => {
        stop?.(); stop = place(panel, btn, { side: this.str('side', 'bottom'), align: this.str('align', 'start'), gap: 6 });
        start === 'panel' ? panel.focus({ preventScroll: true }) : menu[start]();
      });
      else { stop?.(); stop = null; }
    });
    this.off(() => stop?.());
  }
  open() { this.panel.showPopover(); }
  close() { this.panel.hidePopover(); this.btn.focus({ preventScroll: true }); }
});
