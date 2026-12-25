import G from '@gyeol/core';
const h = G.h, NS = 'http://www.w3.org/2000/svg';
G.element('gy-match-pairs', class extends G.Element {
  setup() {
    this._ui?.forEach((n) => n.remove());
    if (this.str('label')) { this.setAttribute('role', 'group'); this.setAttribute('aria-label', this.str('label')); }
    this._pairs = this.$$('dl > div').map((d) => [d.querySelector('dt'), d.querySelector('dd')]);
    this._svg = document.createElementNS(NS, 'svg'); this._svg.setAttribute('aria-hidden', 'true');
    this._board = h('div', { class: 'gy-match-pairs-board' }); this._go = h('button', { type: 'button', onclick: () => (this._done ? this.reset(true) : this.check()) }); this._msg = h('p', { 'aria-live': 'polite' });
    this._ui = [this._board, h('div', { class: 'gy-match-pairs-foot' }, this._go, this._msg)]; this.append(...this._ui);
    const ro = new ResizeObserver(() => this.draw()); ro.observe(this._board); this.off(() => ro.disconnect());
    this.on(this._board, 'keydown', (e) => {
      const it = e.target.closest('.gy-match-pairs-item'); if (!it) return;
      const side = this._items[it.dataset.side], k = side.indexOf(it);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); side[(k + (e.key === 'ArrowDown' ? 1 : -1) + side.length) % side.length].focus(); }
      else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); this._items[e.key === 'ArrowRight' ? 'b' : 'a'][k].focus(); }
      else if (e.key === 'Escape') this.pick(null);
    });
    this.pointer(); this.reset();
  }
  reset(focus) {
    const n = this._pairs.length; this._done = false; this._link = new Map(); this._sel = null; this._msg.textContent = '';
    const order = this._pairs.map((_, i) => i);
    do { for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } } while (n > 2 && order.every((v, i) => v === i));
    const mk = (side, i) => { const b = h('button', { type: 'button', class: 'gy-match-pairs-item', 'data-side': side, 'data-i': i }); b.append(...[...this._pairs[i][side === 'a' ? 0 : 1].childNodes].map((c) => c.cloneNode(true))); b._name = b.textContent.trim(); return b; };
    this._items = { a: this._pairs.map((_, i) => mk('a', i)), b: order.map((i) => mk('b', i)) };
    this._board.replaceChildren(this._svg, ...this._items.a.flatMap((a, k) => [a, this._items.b[k]]));
    this.sync(); if (focus) this._items.a[0].focus();
  }
  pick(el) { this._sel = el; [...this._items.a, ...this._items.b].forEach((x) => x.toggleAttribute('data-on', x === el)); }
  /* tap: first press selects, a press on the other side connects */
  press(el) {
    if (this._done) return;
    const s = this._sel;
    if (s && s !== el && s.dataset.side !== el.dataset.side) { this.connect(s, el); const next = this._items.a.find((x) => !this._link.has(x)); (next || this._go).focus({ preventScroll: true }); return; }
    if (s === el) return this.pick(null);
    this.pick(el);
    if (this._key) { const o = this._items[el.dataset.side === 'a' ? 'b' : 'a']; (o.find((x) => !x.hasAttribute('data-linked')) || o[0]).focus(); }
  }
  connect(x, y) {
    const [a, b] = x.dataset.side === 'a' ? [x, y] : [y, x];
    for (const [k, v] of this._link) if (v === b) this._link.delete(k);
    this._link.set(a, b); this.pick(null); this.sync();
    this.emit('gy-change', { pairs: [...this._link].map(([p, q]) => [+p.dataset.i, +q.dataset.i]) });
  }
  sync() {
    const back = new Map([...this._link].map(([a, b]) => [b, a]));
    for (const el of [...this._items.a, ...this._items.b]) { const o = this._link.get(el) || back.get(el); el.toggleAttribute('data-linked', !!o); o ? el.setAttribute('aria-label', `${el._name}, ${o._name}에 이어짐`) : el.removeAttribute('aria-label'); }
    this._go.textContent = this._done ? '다시 풀기' : '정답 확인'; this._go.disabled = !this._done && this._link.size < this._pairs.length; this.draw();
  }
  curve(x1, y1, x2, y2, attr) { const p = document.createElementNS(NS, 'path'), m = (x2 - x1) / 2; p.setAttribute('d', `M${x1} ${y1}C${x1 + m} ${y1} ${x2 - m} ${y2} ${x2} ${y2}`); for (const k in attr) p.setAttribute(k, attr[k]); return p; }
  port(el) { return el.dataset.side === 'a' ? [el.offsetLeft + el.offsetWidth, el.offsetTop + el.offsetHeight / 2] : [el.offsetLeft, el.offsetTop + el.offsetHeight / 2]; }
  draw(live) {
    const out = [...this._link].map(([a, b]) => this.curve(...this.port(a), ...this.port(b), this._done ? { 'data-ok': a.dataset.i === b.dataset.i } : {}));
    if (live) out.push(this.curve(...live, { 'data-live': '' }));
    this._svg.replaceChildren(...out);
  }
  pointer() {
    let from = null, moved = false, over = null;
    const hit = (e) => { const t = document.elementFromPoint(e.clientX, e.clientY)?.closest('.gy-match-pairs-item'); return t && this.contains(t) && t.dataset.side !== from.dataset.side ? t : null; };
    this.on(this._board, 'pointerdown', (e) => { this._key = false; const it = e.target.closest('.gy-match-pairs-item'); if (!it || e.button || this._done) return; from = it; moved = false; it.setPointerCapture(e.pointerId); from._x = e.clientX; from._y = e.clientY; });
    this.on(this._board, 'pointermove', (e) => {
      if (!from || (!moved && Math.hypot(e.clientX - from._x, e.clientY - from._y) < 8)) return;
      if (!moved) { moved = true; this.pick(from); }
      const r = this._board.getBoundingClientRect(), t = hit(e); if (t !== over) { over?.removeAttribute('data-over'); t?.toggleAttribute('data-over', true); over = t; }
      this.draw([...this.port(from), ...(t ? this.port(t) : [e.clientX - r.left, e.clientY - r.top])]);
    });
    const end = (e) => { if (!from) return; const f = from, t = moved && e.type === 'pointerup' && hit(e); from = null; over?.removeAttribute('data-over'); over = null; if (!moved) return; this.pick(null); t ? this.connect(f, t) : this.draw(); };
    this.on(this._board, 'pointerup', end); this.on(this._board, 'pointercancel', end);
    this.on(this._board, 'click', (e) => { const it = e.target.closest('.gy-match-pairs-item'); if (!it) return; if (moved) { moved = false; return; } this._key = e.detail === 0; this.press(it); });
  }
  check() {
    let score = 0; this._done = true; this.pick(null);
    for (const [a, b] of this._link) { const ok = a.dataset.i === b.dataset.i; score += ok; for (const el of [a, b]) { el.dataset.ok = ok; el.insertAdjacentHTML('beforeend', G.svg(ok ? 'check' : 'x')); } }
    const total = this._pairs.length; this._msg.textContent = score === total ? '모두 맞았습니다.' : `${total}쌍 중 ${score}쌍 맞았습니다.`; this.sync();
    for (const [a, b] of this._link) a.setAttribute('aria-label', `${a._name}, ${b._name}, ${a.dataset.ok === 'true' ? '맞음' : '틀림'}`);
    this.emit('gy-complete', { score, total });
  }
});
