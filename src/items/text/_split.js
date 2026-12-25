/* Shared text splitting. Bundled into each item; not an item itself. */
import G from '@gyeol/core';
const seg = new Intl.Segmenter('ko', { granularity: 'grapheme' });
export const chars = (s) => [...seg.segment(s.normalize('NFC'))].map((g) => g.segment);

/* Replaces the content of el with words (and characters) in spans.
   The untouched original nodes come back with restore(). Inline markup such as <strong> survives.
   Screen readers get one plain copy, unless the text holds links, which must stay operable. */
export const split = (el, by = 'word') => {
  const orig = [...el.childNodes], live = !!el.querySelector('a,button,input'), words = [], units = [];
  let glue = null; const runs = []; // a word may run across tags, as in <strong>저녁</strong>에
  const view = G.h('span', { class: 'gy-letters', 'aria-hidden': live ? null : 'true' });
  const walk = (from, to) => from.forEach((n) => {
    if (n.nodeType === 1) { if (!n.childNodes.length) glue = null; const c = n.cloneNode(false); c.removeAttribute('id'); to.append(c); walk([...n.childNodes], c); }
    else if (n.nodeType === 3) n.data.normalize('NFC').split(/([ \t\n\r\f]+|(?<=[-–—])(?=[^\s\d])|(?<=[가-힣])(?=[([「『《〈“])|(?<=[)\]」』》〉”])(?=[가-힣]))/).forEach((t) => {
      if (!t) { glue = null; return; } if (/^[ \t\n\r\f]+$/.test(t)) { to.append(' '); glue = null; return; }
      const w = G.h('span', { class: 'gy-w' }); to.append(w); words.push(w);
      if (!glue) runs.push(glue = []); glue.push(w);
      if (by === 'char') chars(t).forEach((c) => { const s = G.h('span', { class: 'gy-c' }, c); w.append(s); units.push(s); });
      else { w.textContent = t; units.push(w); }
    });
  });
  walk(orig, view);
  // keep such a word in one box, or a line could break inside it. Links stay whole
  if (!live) for (const r of runs) if (r.length > 1) {
    const g = document.createRange(), box = G.h('span', { class: 'gy-w' }), around = [r[0], r[r.length - 1]].map((w) => w.parentNode);
    g.setStartBefore(r[0]); g.setEndAfter(r[r.length - 1]); box.append(g.extractContents()); g.insertNode(box);
    around.forEach((n) => { while (n !== view && !n.childNodes.length) { const up = n.parentNode; n.remove(); n = up; } });
  }
  const plain = orig.map((n) => (n.nodeType === 3 ? n.data : n.innerHTML === undefined ? '' : n.localName === 'br' ? ' ' : n.textContent)).join('').replace(/\s+/g, ' ').trim();
  el.replaceChildren(...(live ? [view] : [G.h('span', { class: 'gy-sr' }, plain), view]));
  let done = false;
  return { view, words, units, restore() { if (done) return; done = true; if (el.contains(view)) el.replaceChildren(...orig); } };
};
G.css('gy-letters', '.gy-letters .gy-w,.gy-letters .gy-c{display:inline-block;max-width:100%}');

/* attributes of an element item, cast like behaviour options */
export const options = (el, params) => { const o = {}; for (const k in params) o[k] = el.hasAttribute(k) ? G.cast(el.getAttribute(k), params[k]) : params[k].default; return o; };

/* ---- Hangul ---- */
export const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
export const JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
/* a compound vowel or final is typed as two keys */
export const VOWEL = { ㅘ: 'ㅗ', ㅙ: 'ㅗ', ㅚ: 'ㅗ', ㅝ: 'ㅜ', ㅞ: 'ㅜ', ㅟ: 'ㅜ', ㅢ: 'ㅡ' }, FINAL = { ㄳ: 'ㄱㅅ', ㄵ: 'ㄴㅈ', ㄶ: 'ㄴㅎ', ㄺ: 'ㄹㄱ', ㄻ: 'ㄹㅁ', ㄼ: 'ㄹㅂ', ㄽ: 'ㄹㅅ', ㄾ: 'ㄹㅌ', ㄿ: 'ㄹㅍ', ㅀ: 'ㄹㅎ', ㅄ: 'ㅂㅅ' };
export const isHangul = (c) => c >= '가' && c <= '힣';
export const apart = (c) => { const n = c.charCodeAt(0) - 0xac00; return [Math.floor(n / 588), Math.floor((n % 588) / 28), n % 28]; };
export const join = (a, b, c = 0) => String.fromCharCode(0xac00 + a * 588 + b * 28 + c);
/* what a syllable looks like after each key: 닭 -> ㄷ 다 달 닭, 과 -> ㄱ 고 과 */
export const build = (c) => {
  const [a, b, f] = apart(c), v = VOWEL[JUNG[b]], two = FINAL[JONG[f]], out = [CHO[a]];
  if (v) out.push(join(a, JUNG.indexOf(v))); out.push(join(a, b));
  if (two) out.push(join(a, b, JONG.indexOf(two[0]))); if (f) out.push(c); return out;
};
