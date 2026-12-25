import G from '@gyeol/core';
const h = G.h;
G.element('gy-flashcard', class extends G.Element {
  setup() {
    this._ui?.forEach((n) => n.remove());
    clearTimeout(this._t); this._card = this._end = null;
    this._cards = this.$$('dl > div').map((d) => [d.querySelector('dt'), d.querySelector('dd')]); if (!this._cards.length) return;
    if (this.str('label')) { this.setAttribute('role', 'group'); this.setAttribute('aria-label', this.str('label')); }
    this._count = h('span', { 'aria-live': 'polite' }); this._track = h('div', { class: 'gy-flashcard-track', 'aria-hidden': 'true' }, h('i'));
    this._deck = h('div', { class: 'gy-flashcard-deck' }); this._acts = h('div', { class: 'gy-flashcard-acts' });
    this._ui = [h('div', { class: 'gy-flashcard-head' }, this._track, this._count), this._deck, this._acts]; this.append(...this._ui);
    this.on(this, 'keydown', (e) => {
      if (!this._card || this._busy) return;
      const k = { ArrowLeft: false, ArrowRight: true }[e.key]; if (k === undefined) return;
      e.preventDefault(); this._back ? this.answer(k) : this.flip();
    });
    this.restart();
  }
  restart(only) {
    this._run = only ? [...only] : this._cards.map((_, i) => i); this._keep = !!only;
    if (this.bool('shuffle')) for (let i = this._run.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [this._run[i], this._run[j]] = [this._run[j], this._run[i]]; }
    this._at = 0; this._known = []; this._unknown = []; this.show(!!this._card || only || this._end);
  }
  show(focus) {
    const n = this._run.length, i = this._run[this._at]; this._back = this._busy = false; this._end = null;
    this._count.textContent = `${this._at + 1} / ${n}`; this._track.firstChild.style.setProperty('--_p', this._at / n);
    const face = (src, hidden) => { const f = h('span', { class: 'gy-flashcard-face', 'aria-hidden': hidden }); f.append(...[...src.childNodes].map((c) => c.cloneNode(true))); return f; };
    const [a, b] = this._cards[i]; this._faces = [face(a, null), face(b, 'true')];
    this._card = h('button', { type: 'button', class: 'gy-flashcard-card' }, this._faces);
    this._tags = [true, false].map((k) => h('span', { class: 'gy-flashcard-verdict', 'data-known': k, 'aria-hidden': 'true' }, k ? '알아요' : '몰라요'));
    this._deck.dataset.left = n - this._at; this._deck.replaceChildren(this._card, ...this._tags);
    this.drag(this._card); this.buttons(); if (focus) this._card.focus({ preventScroll: true });
  }
  buttons() {
    const b = (t, icon, main, fn) => h('button', { type: 'button', 'data-main': main, html: icon + t, onclick: fn });
    this._acts.replaceChildren(...(this._back ? [b('몰라요', G.svg('x'), null, () => this.answer(false)), b('알아요', G.svg('check'), true, () => this.answer(true))] : [b('뒤집어 확인', '', null, () => { this.flip(); this._card.focus(); })]));
  }
  flip() {
    if (this._busy) return;
    this._back = !this._back; this._turn = this._back ? 180 : 0; this._card.style.setProperty('--_r', this._turn + 'deg');
    this._faces.forEach((f, k) => (k === +this._back ? f.removeAttribute('aria-hidden') : f.setAttribute('aria-hidden', 'true')));
    this.buttons(); this.emit('gy-flip', { index: this._run[this._at], back: this._back });
  }
  tilt(x) { const c = this._card.style; c.setProperty('--_x', x + 'px'); c.setProperty('--_t', x * 0.04 + 'deg'); this._tags[0].style.setProperty('--_v', G.clamp(x / 90)); this._tags[1].style.setProperty('--_v', G.clamp(-x / 90)); }
  answer(known) {
    if (this._busy || !this._back) return; this._busy = true;
    const index = this._run[this._at]; (known ? this._known : this._unknown).push(index); this.emit('gy-answer', { index, known });
    const focus = this.contains(document.activeElement); this.tilt(known ? 480 : -480); this._card.style.opacity = 0; this._card.style.transition = 'transform 260ms ease-in, opacity 260ms';
    this._t = setTimeout(() => (++this._at < this._run.length ? this.show(focus) : this.finish(focus)), G.reduced ? 0 : 250);
  }
  finish(focus) {
    this._card = null; const n = this._run.length, u = this._unknown.length, list = [...this._unknown];
    this._track.firstChild.style.setProperty('--_p', 1); this._count.textContent = `${n} / ${n}`; this._deck.dataset.left = 1;
    this._end = h('div', { class: 'gy-flashcard-end', tabindex: '-1' }, h('strong', null, u ? `${n}장 중 ${n - u}장을 알아요` : '모두 알아요'), h('p', null, u ? `${u}장만 다시 보면 됩니다.` : `${n}장을 전부 기억했습니다.`));
    this._deck.replaceChildren(this._end);
    const b = (t, main, fn) => h('button', { type: 'button', 'data-main': main, onclick: fn }, t);
    this._acts.replaceChildren(b('처음부터', !u || null, () => this.restart()), ...(u ? [b(`몰랐던 ${u}장 다시`, true, () => this.restart(list))] : []));
    if (focus) this._end.focus({ preventScroll: true });
    this.emit('gy-complete', { known: this._known, unknown: list });
  }
  drag(card) {
    let x0 = 0, dx = 0, on = false, moved = false;
    card.addEventListener('pointerdown', (e) => { if (e.button || this._busy) return; x0 = e.clientX; dx = 0; on = true; moved = false; });
    card.addEventListener('pointermove', (e) => { if (!on || !this._back) return; dx = e.clientX - x0; if (!moved && Math.abs(dx) > 8) { moved = true; card.setPointerCapture(e.pointerId); card.toggleAttribute('data-drag', true); } if (moved) this.tilt(dx); });
    const end = (e) => { if (!on) return; on = false; card.removeAttribute('data-drag'); if (!moved) return; e.type === 'pointerup' && Math.abs(dx) > 90 ? this.answer(dx > 0) : this.tilt(0); };
    card.addEventListener('pointerup', end); card.addEventListener('pointercancel', end);
    card.addEventListener('click', () => { if (moved) { moved = false; return; } this.flip(); });
  }
  teardown() { clearTimeout(this._t); }
});
