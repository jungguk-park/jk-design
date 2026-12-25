import G from '@gyeol/core';
import { score } from '../hangul.js';
G.element('gy-command', class extends G.Element {
  setup() {
    if (!this.dialog) this.build();
    const { input, dialog, list } = this; this.off(() => dialog.close());
    this.on(this, 'command', (e) => { if (e.command === '--open') this.open(); });
    this.on(document, 'keydown', (e) => {
      const k = this.str('hotkey', 'k');
      if (k && (e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.code === 'Key' + k.toUpperCase()) { e.preventDefault(); dialog.open ? this.close() : this.open(); }
    });
    this.on(input, 'input', () => this.filter());
    this.on(input, 'keydown', (e) => {
      if (e.isComposing) return;
      const vis = this.visible(), at = vis.indexOf(this.active), go = (i) => { e.preventDefault(); this.mark(vis[(i + vis.length) % vis.length], true); };
      if (e.key === 'ArrowDown') go(at + 1); else if (e.key === 'ArrowUp') go(at - 1);
      else if (e.key === 'PageDown') go(Math.min(vis.length - 1, at + 5)); else if (e.key === 'PageUp') go(Math.max(0, at - 5));
      else if (e.key === 'Enter') { e.preventDefault(); this.active?.click(); }
    });
    this.on(list, 'pointermove', (e) => { const o = e.target.closest('[role="option"]'); if (o && o !== this.active) this.mark(o); });
    this.on(list, 'click', (e) => {
      const o = e.target.closest('[role="option"]'); if (!o) return;
      if (o._src) { e.preventDefault(); o._src.click(); return; }
      this.remember(o); this.close(); this.emit('gy-select', { value: o.dataset.value ?? this.text(o), item: o });
    });
    this.on(dialog, 'click', (e) => { if (e.target === dialog) this.close(); });
  }
  build() {
    const id = G.id(this, 'gy-cmd'), label = this.str('label', '빠른 실행');
    this.input = G.h('input', { type: 'text', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': id + '-list', 'aria-autocomplete': 'list', 'aria-label': label + ' 검색', placeholder: this.str('placeholder', '찾기'), autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'go', autofocus: true });
    this.list = G.h('div', { class: 'gy-command-list', role: 'listbox', id: id + '-list', 'aria-label': label });
    this.none = G.h('p', { class: 'gy-command-none', hidden: true });
    this.status = G.h('p', { class: 'gy-sr', role: 'status' });
    this.recents = G.h('section', { 'aria-label': '최근' });
    this.list.append(this.recents, ...this.$$(':scope > section'));
    this.list.querySelectorAll('section').forEach((s) => { s.setAttribute('role', 'group'); s.prepend(G.h('div', { class: 'gy-command-label', 'aria-hidden': 'true' }, s.getAttribute('aria-label'))); });
    this.list.querySelectorAll('a, button').forEach((o, i) => this.option(o, `${id}-${i}`));
    this.dialog = G.h('dialog', { class: 'gy-command', 'aria-label': label },
      G.h('div', { class: 'gy-command-head' }, G.h('span', { html: G.svg('search') }), this.input, G.h('button', { type: 'button', 'aria-label': '닫기', onclick: () => this.close() }, G.h('kbd', null, 'Esc'))),
      this.list, this.none, this.status,
      G.h('div', { class: 'gy-command-foot', 'aria-hidden': 'true' }, G.h('span', null, G.h('kbd', null, '↑'), G.h('kbd', null, '↓'), ' 이동'), G.h('span', null, G.h('kbd', null, 'Enter'), ' 실행')));
    this.append(this.dialog);
  }
  option(o, id) { o.id ||= id; o.setAttribute('role', 'option'); o.tabIndex = -1; }
  text(o) { return (o.querySelector('span') || o).textContent.trim(); }
  visible() { return [...this.list.querySelectorAll('[role="option"]')].filter((o) => !o.hidden && !o.parentNode.hidden); }
  mark(o, scroll) { this.active?.setAttribute('aria-selected', 'false'); this.active = o; o?.setAttribute('aria-selected', 'true'); if (o) this.input.setAttribute('aria-activedescendant', o.id); else this.input.removeAttribute('aria-activedescendant'); if (scroll) o?.scrollIntoView({ block: 'nearest' }); }
  filter() {
    const q = this.input.value.trim(); let n = 0, best = 0, top;
    for (const s of this.list.children) {
      const scored = [...s.querySelectorAll('[role="option"]')].map((o, i) => [o, Math.max(score(this.text(o), q), q ? score(o.dataset.keywords || '', q) * 0.5 : 0), o._i ??= i]);
      const off = s === this.recents && !!q;
      scored.sort((a, b) => b[1] - a[1] || a[2] - b[2]).forEach(([o, v]) => { o.hidden = !v; s.append(o); if (v && !off) { n++; if (v > best) { best = v; top = o; } } });
      s.hidden = off || !scored.some(([, v]) => v);
    }
    this.none.hidden = n > 0; this.none.textContent = `‘${q}’에 맞는 항목이 없습니다.`;
    this.status.textContent = q ? (n ? `결과 ${n}개` : '결과 없음') : '';
    this.list.scrollTop = 0; this.mark(top, !!q);
  }
  get store() { return this.hasAttribute('recent') ? 'gy-command:' + this.str('recent') : ''; }
  read() { try { return JSON.parse(localStorage.getItem(this.store)) || []; } catch { return []; } }
  remember(o) { if (this.store) try { localStorage.setItem(this.store, JSON.stringify([this.text(o), ...this.read().filter((x) => x !== this.text(o))].slice(0, 5))); } catch { /* storage blocked */ } }
  open() {
    if (this.dialog.open) return;
    const src = [...this.list.querySelectorAll('section:not(:first-child) [role="option"]')];
    this.recents.querySelectorAll('[role="option"]').forEach((o) => o.remove());
    if (this.store) this.read().forEach((t, i) => { const s = src.find((o) => this.text(o) === t); if (!s) return; const c = s.cloneNode(true); c.removeAttribute('onclick'); c.id = `${this.id}-r${i}`; c._src = s; this.recents.append(c); });
    this.input.value = ''; this.filter(); this.dialog.showModal();
  }
  close() { this.dialog.close(); }
});
