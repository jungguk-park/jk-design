import G from '@gyeol/core';
import { params } from './item.json';
import { onSeen } from '../../motion/_util.js';
import { options } from '../_split.js';
const UNITS = [['조', 1e12], ['억', 1e8], ['만', 1e4], ['', 1]];
const nf = (min, max = min, extra) => new Intl.NumberFormat('ko-KR', { minimumFractionDigits: min, maximumFractionDigits: max, ...extra });
/* the two largest units: 128,450,000 -> 1억 2,845만 */
const korean = (v) => {
  let n = Math.round(Math.abs(v)); const out = [];
  for (const [u, k] of UNITS) { const q = Math.floor(n / k); if (q && out.length < 2) out.push(nf(0).format(q) + u); if (q || out.length) { if (out.length) out.span = (out.span || 0) + 1; } n -= q * k; if (out.span >= 2) break; }
  return (v < 0 ? '-' : '') + (out.join(' ') || '0');
};
const text = (v, o) => ({ decimal: () => nf(o.digits).format(v), won: () => nf(0).format(v) + '원', percent: () => nf(o.digits, o.digits, { style: 'percent' }).format(v), compact: () => nf(0, o.digits, { notation: 'compact', useGrouping: true }).format(v), korean: () => korean(v) })[o.format]();
/* one column per character, ones first, so ones stay ones when digits are added */
const columns = (str) => [...str].reverse().map((c) => ({ c, digit: /\d/.test(c), pos: +c || 0 }));
/* The value is always there as plain text. The reels exist only while it rolls, and are drawn by CSS,
   so textContent, copying, printing and screenshots never see them */
G.element('gy-number', class extends G.Element {
  static observedAttributes = ['value', 'format', 'digits', 'prefix', 'suffix'];
  setup() {
    if (!this.hasAttribute('value')) this.setAttribute('value', parseFloat(this.textContent.replace(/[^\d.-]/g, '')) || 0);
    this.replaceChildren(this._text = G.h('span')); this._run = this._now = null; this._on = false; this.show();
    this.on(window, 'beforeprint', () => this.rest());
    /* the first time it is seen it rolls up from zero */
    if (!G.reduced) this.off(onSeen(this, (on) => { this._on = on; if (on && !this._done) { this._done = true; this._cols.forEach((c) => (c.pos = 0)); this._now = 0; this.show(); } }, true));
  }
  attributeChangedCallback(_, a, b) { if (this._ac && a !== b) this.show(); }
  teardown() { this.rest(); }
  show() {
    const o = options(this, params), v = o.value, str = this.str('prefix') + text(v, o) + this.str('suffix'), old = this._cols, up = v >= this._now;
    this._stop?.(); this._text.textContent = str; this._cols = columns(str); this._now = v;
    /* out of sight there is nobody to roll for: be right at once */
    if (!this._on || G.reduced || document.hidden) return this.rest();
    const dir = up ? 1 : -1, put = (c, p) => { c.pos = p; c.reel.style.transform = `translateY(${-((((p % 10) + 10) % 10) / 11) * 100}%)`; };
    const view = G.h('span', { class: 'gy-number-view', 'aria-hidden': 'true' }, this._cols.map((c, i) => {
      if (!c.digit) return G.h('span', { class: 'gy-number-s', 'data-c': c.c });
      const to = +c.c, from = old[i]?.digit ? ((old[i].pos % 10) + 10) % 10 : 0; let d = (to - from) * dir; if (d < -0.001) d += 10; // always turns the way the value moves
      c.from = from; c.to = from + d * dir; c.reel = G.h('i'); put(c, from); return G.h('span', { class: 'gy-number-d' }, G.h('b', {}, c.reel));
    }).reverse());
    this.view?.remove(); this.append(this.view = view); this._text.className = 'gy-sr';
    const moving = this._cols.filter((c) => c.digit), n = moving.length, lag = Math.min(0.07, 0.4 / n), turns = moving.map((c, i) => (this._first ? 0 : Math.max(0, 2 - i) * 10 * dir)); this._first = true;
    let live = true; const run = G.tween(o.duration, (t) => moving.forEach((c, i) => { const k = G.clamp((t - i * lag) / (1 - (n - 1) * lag)); put(c, G.lerp(c.from, c.to + turns[i], 1 - Math.pow(1 - k, 4))); }), (t) => t);
    this._stop = () => { live = false; this._stop = null; run.cancel(); }; run.then(() => live && this.rest());
  }
  rest() { this._stop?.(); this.view?.remove(); this.view = null; this._text.className = ''; }
});
