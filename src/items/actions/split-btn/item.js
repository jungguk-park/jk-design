import G from '@gyeol/core';
import { place } from '../../inputs/_lib/pop.js';
G.element('gy-split-btn', class extends G.Element {
  setup() {
    const menu = this.$(':scope > [popover]'), btn = this.$(':scope > [popovertarget]');
    const items = () => this.$$('[role=menuitem]:not(:disabled, [aria-disabled=true])');
    btn.setAttribute('aria-haspopup', 'menu'); btn.setAttribute('aria-expanded', 'false');
    if (!menu.hasAttribute('aria-label')) menu.setAttribute('aria-labelledby', G.id(btn));
    this.$$('[role=menuitem]').forEach((i) => (i.tabIndex = -1));
    let stop = null, last = false; this.off(() => stop && stop());
    const show = (toEnd) => { last = toEnd; menu.showPopover(); };
    this.on(menu, 'toggle', (e) => {
      const open = e.newState === 'open';
      btn.setAttribute('aria-expanded', open); this.toggleAttribute('open', open);
      stop && stop(); stop = null;
      if (open) { stop = G.onScroll(() => place(this, menu)); items().at(last ? -1 : 0)?.focus(); last = false; }
    });
    this.on(btn, 'keydown', (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); show(e.key === 'ArrowUp'); } });
    this.on(menu, 'keydown', (e) => {
      const l = items(), i = l.indexOf(document.activeElement);
      const to = { ArrowDown: (i + 1) % l.length, ArrowUp: (i - 1 + l.length) % l.length, Home: 0, End: l.length - 1 }[e.key];
      if (to != null) { e.preventDefault(); l[to].focus(); }
      else if (e.key === 'Tab') menu.hidePopover();
      else if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey) { const hit = [...l.slice(i + 1), ...l].find((x) => x.textContent.trim().toLowerCase().startsWith(e.key.toLowerCase())); hit && hit.focus(); }
    });
    this.on(menu, 'click', (e) => {
      const it = e.target.closest('[role=menuitem]'); if (!it) return;
      menu.hidePopover(); btn.focus();
      this.emit('gy-select', { value: it.value ?? '', item: it });
    });
  }
});
