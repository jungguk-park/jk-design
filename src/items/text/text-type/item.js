import G from '@gyeol/core';
import { params } from './item.json';
import { whileVisible } from '../../motion/_util.js';
import { options, chars, isHangul, apart, join, build, CHO, JONG, FINAL } from '../_split.js';
const PAIR = Object.fromEntries(Object.entries(FINAL).map(([k, v]) => [v, k]));
/* The frames a Korean input method shows while text is typed.
   What the previous syllable looks like the moment the next initial is pressed: 가+ㄱ shows 각 */
const borrow = (prev, cho) => {
  const [a, b, f] = apart(prev), key = CHO[cho];
  if (!f) { const i = JONG.indexOf(key); return i > 0 ? join(a, b, i) : null; }
  const two = PAIR[JONG[f] + key]; return two ? join(a, b, JONG.indexOf(two)) : null;
};
export const strokes = (text) => {
  const g = chars(text), out = []; let done = '';
  g.forEach((c, i) => {
    if (!isHangul(c)) { done += c; out.push([done, '']); return; }
    const prev = g[i - 1], lent = i && isHangul(prev) && borrow(prev, apart(c)[0]), steps = build(c);
    if (lent) { steps.shift(); out.push([done.slice(0, -1), lent]); }
    steps.forEach((s) => out.push([done, s])); done += c;
  });
  out.push([done, '']); return out;
};
G.element('gy-text-type', class extends G.Element {
  setup() {
    const list = this._list ??= (this.children.length && ![...this.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) ? [...this.children] : [this]).map((n) => n.textContent.replace(/\s+/g, ' ').trim());
    const o = options(this, params), done = document.createTextNode(''), now = G.h('u', {}), caret = G.h('i', { class: 'gy-text-type-caret' });
    // the longest sentence reserves the room, so nothing below moves
    const room = list.map((t) => G.h('span', { class: 'gy-text-type-room' }, t + ' ')), line = G.h('span', { class: 'gy-text-type-line' }, done, now, caret);
    this.replaceChildren(G.h('span', { class: 'gy-sr' }, list.join(' ')), G.h('span', { class: 'gy-text-type-stage', 'aria-hidden': 'true' }, ...room, line));
    const put = ([a, b]) => { done.data = a; now.textContent = b; };
    const full = (t) => { put([t, '']); this.setAttribute('data-still', ''); };
    this.removeAttribute('data-done'); this.removeAttribute('data-still');
    if (G.reduced) return full(list[0]);
    let i = 0, keys = strokes(list[0]), k = 0, mode = 'type', timer = 0, live = false, held = false, over = false;
    const jitter = () => o.speed * (0.65 + Math.random() * 0.8);
    const step = () => {
      let wait = jitter(); this.toggleAttribute('data-busy', mode !== 'hold');
      if (mode === 'type') { put(keys[k++]); const last = keys[k - 1][0].slice(-1); if (!keys[k - 1][1] && /[,.?!]/.test(last)) wait *= 5; if (k >= keys.length) { mode = 'hold'; wait = o.hold; if (i === list.length - 1) { this.emit('gy-typed'); if (!o.loop) over = true; } } }
      else if (mode === 'hold') { mode = 'erase'; }
      else { done.data = chars(done.data).slice(0, -1).join(''); wait = o.speed * 0.45; if (!done.data) { i = (i + 1) % list.length; keys = strokes(list[i]); k = 0; mode = 'type'; wait = 350; } }
      if (over) { this.removeAttribute('data-busy'); this.setAttribute('data-done', ''); }
      plan(wait);
    };
    const plan = (ms) => { clearTimeout(timer); if (live && !held && !over) timer = setTimeout(step, ms); };
    this.on(window, 'beforeprint', () => { live = false; clearTimeout(timer); full(list[i]); });
    if (o.loop) this.on(this, 'pointerenter', (e) => { if (e.pointerType === 'mouse') { held = true; plan(0); } }).on(this, 'pointerleave', (e) => { if (e.pointerType === 'mouse') { held = false; plan(200); } }).on(this, 'click', () => { if (G.touch) { held = !held; plan(200); } });
    this.off(whileVisible(this, () => { live = true; if (this.hasAttribute('data-still')) { this.removeAttribute('data-still'); mode = 'hold'; k = keys.length; } plan(400); }, () => { live = false; clearTimeout(timer); if (G.reduced) full(list[i]); })); this.off(() => clearTimeout(timer));
  }
});
