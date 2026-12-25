import G from '@gyeol/core';
const h = G.h;
G.element('gy-order-list', class extends G.Element {
  setup() {
    this._ui?.forEach((n) => n.remove());
    const ol = this._ol = this.$('ol'); this._quiz = this.str('mode') !== 'sort'; if (this.str('label')) ol.setAttribute('aria-label', this.str('label'));
    this._src ||= [...ol.children];
    this._src.forEach((li, i) => { li._i = i; li._name ||= li.textContent.trim(); li.querySelector('.gy-order-list-grip')?.remove(); li.append(h('button', { type: 'button', class: 'gy-order-list-grip', html: G.svg('grip-vertical') })); });
    this._say = h('p', { class: 'gy-sr', 'aria-live': 'assertive' }); this._ui = [this._say];
    if (this._quiz) { this._go = h('button', { type: 'button', onclick: () => (this._done ? this.reset(true) : this.check()) }); this._msg = h('p', { 'aria-live': 'polite' }); this._ui.push(h('div', { class: 'gy-order-list-foot' }, this._go, this._msg)); }
    this.append(...this._ui); this.names();
    this.on(ol, 'keydown', (e) => {
      const g = e.target.closest('.gy-order-list-grip'); if (!g) return;
      const li = g.closest('li'), all = [...ol.children], k = all.indexOf(li), to = { ArrowUp: k - 1, ArrowDown: k + 1, Home: 0, End: all.length - 1 }[e.key];
      if (to === undefined) return; e.preventDefault(); if (to < 0 || to >= all.length || to === k) return;
      this.slide(() => { to > k ? all[to].after(li) : all[to].before(li); }); g.focus(); this._say.textContent = `${li._name}, ${to + 1}번째로 옮김`; this.changed();
    });
    this.drag(); if (this._quiz) this.reset();
  }
  names() { [...this._ol.children].forEach((li, k) => li.querySelector('.gy-order-list-grip').setAttribute('aria-label', `${li._name}, ${k + 1}번째. 위아래 방향키로 옮기기`)); }
  changed() { this.names(); this.emit('gy-change', { order: [...this._ol.children].map((li) => li._i) }); }
  /* FLIP: run a DOM move, then glide every other row from its old place */
  slide(move, skip) {
    const all = [...this._ol.children], old = new Map(all.map((li) => [li, li.offsetTop])); move(); if (G.reduced) return;
    for (const li of all) { const d = old.get(li) - li.offsetTop; if (d && li !== skip) li.animate([{ translate: `0 ${d}px` }, { translate: '0 0' }], { duration: 240, easing: 'cubic-bezier(.22,.8,.24,1)' }); }
  }
  drag() {
    let li = null, y0 = 0, top0 = 0, start = '';
    const put = (y) => { li.style.translate = `0 ${y - y0 + top0 - li.offsetTop}px`; };
    this.on(this._ol, 'pointerdown', (e) => { const g = e.target.closest('.gy-order-list-grip'); if (!g || e.button) return; li = g.closest('li'); g.setPointerCapture(e.pointerId); y0 = e.clientY + scrollY; top0 = li.offsetTop; li.toggleAttribute('data-drag', true); start = [...this._ol.children].map((x) => x._i).join(); });
    this.on(this._ol, 'pointermove', (e) => {
      if (!li) return; const y = e.clientY + scrollY, mid = top0 + y - y0 + li.offsetHeight / 2;
      const prev = li.previousElementSibling, next = li.nextElementSibling;
      if (prev && mid < prev.offsetTop + prev.offsetHeight / 2) this.slide(() => prev.before(li), li); else if (next && mid > next.offsetTop + next.offsetHeight / 2) this.slide(() => next.after(li), li);
      put(y);
    });
    const end = () => { if (!li) return; const el = li, from = el.style.translate; li = null; el.style.translate = ''; el.removeAttribute('data-drag'); if (!G.reduced && from) el.animate([{ translate: from }, { translate: '0 0' }], { duration: 200, easing: 'cubic-bezier(.22,.8,.24,1)' }); if (start !== [...this._ol.children].map((x) => x._i).join()) this.changed(); };
    this.on(this._ol, 'pointerup', end); this.on(this._ol, 'pointercancel', end);
  }
  reset(focus) {
    this._done = false; this._msg.textContent = ''; this._go.textContent = '순서 확인';
    for (const li of this._src) { delete li.dataset.ok; li.querySelector('.gy-order-list-tag')?.remove(); }
    const o = [...this._src]; do { for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } } while (o.length > 1 && o.every((li, i) => li._i === i));
    this._ol.replaceChildren(...o); this.names(); if (focus) o[0].querySelector('button').focus();
  }
  check() {
    let score = 0; this._done = true;
    [...this._ol.children].forEach((li, k) => { const ok = li._i === k; score += ok; li.dataset.ok = ok; li.append(h('span', { class: 'gy-order-list-tag', html: ok ? G.svg('check') + '맞음' : `${li._i + 1}번째 자리` })); });
    const total = this._src.length; this._msg.textContent = score === total ? '순서가 모두 맞습니다.' : `${total}개 중 ${score}개가 제자리입니다.`; this._go.textContent = '다시 섞기'; this.emit('gy-complete', { score, total });
  }
});
