import G from '@gyeol/core';
import { ink } from '../ink.js';
const HIDE = 'onbeforematch' in HTMLElement.prototype ? 'until-found' : '';
G.element('gy-tabs', class extends G.Element {
  setup() {
    const list = this.list = this.firstElementChild;
    this.tabs = [...list.querySelectorAll('a')];
    this.panels = this.tabs.map((t) => document.getElementById(decodeURIComponent(t.hash.slice(1))));
    list.setAttribute('role', 'tablist');
    this.ink = ink(list, 'gy-tabs-ink'); this.off(() => this.ink.remove());
    this.tabs.forEach((t, i) => {
      const p = this.panels[i];
      t.setAttribute('role', 'tab'); t.setAttribute('aria-controls', p.id);
      p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', G.id(t, 'gy-tab')); p.tabIndex = 0;
      this.on(t, 'click', (e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); this.select(i); });
      this.on(p, 'beforematch', () => this.select(i));
    });
    this.on(list, 'keydown', (e) => {
      const at = this.tabs.indexOf(document.activeElement); if (at < 0) return;
      const col = getComputedStyle(list).flexDirection === 'column';
      const to = { [col ? 'ArrowDown' : 'ArrowRight']: at + 1, [col ? 'ArrowUp' : 'ArrowLeft']: at - 1, Home: 0, End: this.tabs.length - 1, ' ': at }[e.key];
      if (to == null) return;
      e.preventDefault(); const i = (to + this.tabs.length) % this.tabs.length; this.select(i); this.tabs[i].focus();
    });
    const start = this.index ?? this.panels.findIndex((p) => location.hash && p.id === decodeURIComponent(location.hash.slice(1)));
    this.index = null; this.select(Math.max(0, start));
  }
  select(to) {
    const i = typeof to === 'number' ? to : this.panels.findIndex((p) => p.id === to);
    if (i === this.index || !this.tabs[i]) return;
    const first = this.index == null; this.index = i;
    this.tabs.forEach((t, k) => { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; });
    this.panels.forEach((p, k) => { if (k === i) p.removeAttribute('hidden'); else p.setAttribute('hidden', HIDE); });
    this.ink.to(this.tabs[i]);
    if (first) return;
    const l = this.list, t = this.tabs[i]; l.scrollTo({ left: t.offsetLeft - (l.clientWidth - t.offsetWidth) / 2, behavior: G.reduced ? 'auto' : 'smooth' });
    this.emit('gy-change', { id: this.panels[i].id, index: i });
  }
});
