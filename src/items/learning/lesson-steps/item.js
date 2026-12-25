import G from '@gyeol/core';
const h = G.h;
G.element('gy-lesson-steps', class extends G.Element {
  setup() {
    this._ui?.forEach((n) => n.remove());
    this._s = this.$$(':scope > section'); if (!this._s.length) return; this._ok = this._ok || new Set(); this._max = this._max || 0;
    this._dots = this._s.map((s, i) => h('button', { type: 'button', 'aria-label': `${i + 1}단계${s.querySelector('h2,h3,h4') ? ', ' + s.querySelector('h2,h3,h4').textContent.trim() : ''}`, onclick: () => this.go(i) }));
    this._count = h('span'); this._note = h('p', { 'aria-live': 'polite' });
    this._prev = h('button', { type: 'button', 'data-quiet': '', onclick: () => this.go(this._i - 1) }, '이전');
    this._next = h('button', { type: 'button', onclick: () => (this._i + 1 < this._s.length ? this.go(this._i + 1) : this.finish()) });
    this._ui = [h('div', { class: 'gy-lesson-steps-bar' }, h('div', null, this._dots), this._count), h('div', { class: 'gy-lesson-steps-acts' }, this._prev, this._next, this._note)];
    this.prepend(this._ui[0]); this.append(this._ui[1]);
    this._s.forEach((s, i) => { s.tabIndex = -1; if (s.dataset.wait) this.on(s, s.dataset.wait, () => { this._ok.add(i); this.draw(); }); });
    this._i = this._max; this.draw();
  }
  get single() { return this.str('mode') === 'single'; }
  locked(i) { return this._s[i].dataset.wait && !this._ok.has(i); }
  go(i) {
    if (i < 0 || i >= this._s.length || (i > this._max && this.locked(this._max))) return;
    const fresh = i > this._max; this._i = this.single ? i : Math.max(i, this._max); this._max = Math.max(this._max, i); this._done = false; this.draw();
    const s = this._s[i];
    if (fresh) { s.toggleAttribute('data-new', true); s.addEventListener('animationend', () => s.removeAttribute('data-new'), { once: true }); }
    s.focus({ preventScroll: true });
    if (!this.single || s.getBoundingClientRect().top < 0) s.scrollIntoView({ behavior: G.reduced ? 'auto' : 'smooth', block: fresh ? 'nearest' : 'start' });
    if (fresh) this.emit('gy-change', { index: i });
  }
  finish() { this._done = true; this.draw(); this.emit('gy-complete', {}); }
  draw() {
    const i = this._i, n = this._s.length, last = i === n - 1, wait = this.locked(i);
    this._s.forEach((s, k) => { s.toggleAttribute('data-off', this.single ? k !== i : k > i); });
    this._dots.forEach((d, k) => { d.disabled = k > this._max; k === i ? d.setAttribute('aria-current', 'step') : d.removeAttribute('aria-current'); });
    this._count.textContent = `${i + 1} / ${n}`; this._prev.hidden = !this.single || i === 0;
    this._next.disabled = !!wait || !!this._done; this._next.innerHTML = this._done ? G.svg('check') + '마쳤습니다' : G.esc(this._s[i].dataset.next || (last ? '마치기' : '계속')) + (last ? '' : G.svg(this.single ? 'arrow-right' : 'arrow-down'));
    this._note.textContent = wait ? '위 문제를 풀면 다음이 열립니다.' : '';
  }
});
