import G from '@gyeol/core';
import { params } from './item.json';
import { onSeen } from '../../motion/_util.js';
import { chars, isHangul, options } from '../_split.js';
const AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', NUM = '0123456789', HAN = '가나다라마바사아자차카타파하고노도로모보소오조호구무부수우주기니리미비시이지강산동서남북';
const pick = (s) => s[(Math.random() * s.length) | 0];
/* the leaves a cell passes on its way: digits in order, letters and syllables a few */
const route = (from, to) => {
  if (from === to) return [];
  if (/\d/.test(from) && /\d/.test(to)) { const out = []; for (let i = (+from + 1) % 10; i !== +to; i = (i + 1) % 10) out.push(String(i)); return [...out, to]; }
  const pool = isHangul(to) || (to === ' ' && isHangul(from)) ? HAN : /\d/.test(to) ? NUM : AB;
  return [...Array.from({ length: 2 + ((Math.random() * 4) | 0) }, () => pick(pool)), to];
};
G.element('gy-flap', class extends G.Element {
  static observedAttributes = ['value', 'length', 'align'];
  setup() {
    this._text ??= this.textContent.trim(); this._sr = G.h('span', { class: 'gy-sr' }); this._row = G.h('span', { class: 'gy-flap-row', 'aria-hidden': 'true' }); this._cells = [];
    this.replaceChildren(this._sr, this._row); this._live = G.reduced; this._wait = []; this.show(); this.on(window, 'beforeprint', () => this.show(true));
    if (!G.reduced) this.off(onSeen(this, () => { this._live = true; this.show(); }));
  }
  attributeChangedCallback() { if (this._ac) this.show(); }
  teardown() { this._wait.forEach(clearTimeout); this._cells.forEach((c) => { c.queue = []; }); }
  cell() {
    const leaf = (k) => G.h('span', { class: 'gy-flap-' + k }, G.h('b', {})), p = ['top', 'bottom', 'fall', 'land'].map(leaf);
    const el = G.h('span', { class: 'gy-flap-cell' }, ...p), c = { el, p, now: ' ', queue: [], busy: false };
    c.set = (i, ch) => { p[i].firstChild.textContent = ch; }; this._row.append(el); return c;
  }
  async turn(c, speed) {
    if (c.busy) return; c.busy = true;
    while (c.queue.length && this.isConnected) {
      const next = c.queue.shift(), ms = c.queue.length ? speed : speed * 1.7;
      c.set(0, next); c.set(1, c.now); c.set(2, c.now); c.set(3, next); c.el.classList.add('is-turning');
      const o = { duration: ms / 2, fill: 'both' };
      const a = c.p[2].animate({ transform: ['rotateX(0deg)', 'rotateX(-90deg)'], filter: ['brightness(1)', 'brightness(0.55)'] }, { ...o, easing: 'ease-in' });
      const b = c.p[3].animate({ transform: ['rotateX(90deg)', 'rotateX(0deg)'], filter: ['brightness(1.5)', 'brightness(1)'] }, { ...o, delay: ms / 2, easing: c.queue.length ? 'linear' : 'cubic-bezier(0.3, 1.6, 0.6, 1)' });
      await b.finished.catch(() => {}); c.now = next; c.set(1, next); c.el.classList.remove('is-turning'); a.cancel(); b.cancel();
    }
    c.busy = false;
  }
  /* flat: at once, without turning */
  show(flat = G.reduced) {
    const o = options(this, params), str = o.value || this._text, g = chars(str), n = o.length || g.length; this._sr.textContent = str;
    const pad = Array(Math.max(0, n - g.length)).fill(' '), want = (o.align === 'right' ? [...pad, ...g] : [...g, ...pad]).slice(0, n);
    while (this._cells.length < n) this._cells.push(this.cell()); while (this._cells.length > n) this._cells.pop().el.remove();
    this._wait.forEach(clearTimeout); this._wait = [];
    want.forEach((ch, i) => {
      const c = this._cells[i]; ch = ch.toUpperCase();
      if (flat) { c.queue = c.busy ? [ch] : []; c.now = ch; c.set(0, ch); c.set(1, ch); c.el.classList.remove('is-turning'); return; }
      if (!this._live) return;
      c.queue = []; this._wait.push(setTimeout(() => { c.queue = route(c.now, ch); this.turn(c, o.speed); }, i * 45));
    });
  }
});
