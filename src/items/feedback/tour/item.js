import G from '@gyeol/core';
import { place } from '../../overlay/place.js';
G.element('gy-tour', class extends G.Element {
  setup() {
    if (!this.dialog) {
      this.steps = [...this.children];
      const b = (cls, text, fn) => G.h('button', { type: 'button', class: cls, onclick: fn }, text);
      this.hole = G.h('div', { class: 'gy-tour-hole', 'aria-hidden': 'true' });
      this.body = G.h('div', { class: 'gy-tour-body', 'aria-live': 'polite' }); this.count = G.h('span', { class: 'gy-tour-count' });
      this.prev = b('gy-tour-btn', '이전', () => this.go(this.at - 1, -1)); this.next = b('gy-tour-btn gy-tour-next', '다음', () => this.go(this.at + 1));
      this.card = G.h('div', { class: 'gy-tour-card' }, this.body, G.h('div', { class: 'gy-tour-foot' }, this.count, this.prev, this.next),
        G.h('button', { type: 'button', class: 'gy-tour-x', 'aria-label': '안내 닫기', html: G.svg('x'), onclick: () => this.end() }));
      this.append(this.dialog = G.h('dialog', { class: 'gy-tour', 'aria-label': '화면 안내' }, this.hole, this.card));
    }
    this.on(this, 'command', (e) => { if (e.command === '--start') this.start(); });
    this.on(this.dialog, 'keydown', (e) => { if (e.key === 'ArrowRight') this.go(this.at + 1); else if (e.key === 'ArrowLeft' && !this.prev.hidden) this.go(this.at - 1, -1); });
    this.on(this.dialog, 'close', () => { this.free(); this.append(...this.steps); try { if (this.key) localStorage.setItem(this.key, '1'); } catch { /* storage blocked */ } this.emit('gy-end', { done: this.done }); });
    this.off(() => { this.free(); if (this.dialog.open) this.dialog.close(); });
    let seen; try { seen = this.key && localStorage.getItem(this.key); } catch { /* storage blocked */ }
    if (this.bool('auto') && !seen) this.start();
  }
  get key() { return this.hasAttribute('remember') && 'gy-tour:' + this.str('remember'); }
  target(i) { const s = this.steps[i].dataset.target, el = s && document.querySelector(s); return !s ? null : el && el.checkVisibility() ? el : undefined; }
  free() { this.unplace?.(); this.unhole?.(); clearTimeout(this.t); this.unplace = this.unhole = null; }
  start(i = 0) { if (this.dialog.open) return; this.done = false; this.hole.removeAttribute('data-on'); this.dialog.showModal(); this.go(i); }
  end() { this.dialog.close(); }
  go(i, dir = 1) {
    while (this.steps[i] && this.target(i) === undefined) i += dir;
    if (i >= this.steps.length) { this.done = true; return this.end(); }
    if (i < 0) return;
    this.free(); this.at = i; const el = this.target(i), { hole, card } = this;
    this.body.replaceChildren(this.steps[i]);
    this.count.textContent = `${i + 1} / ${this.steps.length}`;
    this.prev.hidden = !this.steps.slice(0, i).some((_, k) => this.target(k) !== undefined);
    this.next.textContent = this.steps.slice(i + 1).some((_, k) => this.target(i + 1 + k) !== undefined) ? '다음' : '마치기';
    this.next.focus({ preventScroll: true });
    card.toggleAttribute('data-center', !el);
    if (el) {
      const r = el.getBoundingClientRect(); if (r.top < 80 || r.bottom > innerHeight - 80) el.scrollIntoView({ block: 'center', behavior: 'instant' });
      const pad = 8, was = hole.hasAttribute('data-on');
      hole.toggleAttribute('data-glide', was); this.t = setTimeout(() => hole.removeAttribute('data-glide'), 460);
      const draw = () => { const b = el.getBoundingClientRect(); for (const [k, v] of [['x', b.left - pad], ['y', b.top - pad], ['w', b.width + pad * 2], ['h', b.height + pad * 2]]) hole.style.setProperty('--_' + k, v + 'px'); };
      hole.toggleAttribute('data-on', true); this.unhole = G.onScroll(draw); this.unplace = place(card, el, { side: 'bottom', gap: pad + 12 });
    } else { hole.removeAttribute('data-on'); card.style.cssText = ''; }
    this.emit('gy-step', { index: i });
  }
});
