/* Hangul helpers shared by menu typeahead and command search. Not an item. */
const CHO = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'];
const JUNG = 'ㅏ ㅐ ㅑ ㅒ ㅓ ㅔ ㅕ ㅖ ㅗ ㅗㅏ ㅗㅐ ㅗㅣ ㅛ ㅜ ㅜㅓ ㅜㅔ ㅜㅣ ㅠ ㅡ ㅡㅣ ㅣ'.split(' ');
const JONG = ' ㄱ ㄲ ㄱㅅ ㄴ ㄴㅈ ㄴㅎ ㄷ ㄹ ㄹㄱ ㄹㅁ ㄹㅂ ㄹㅅ ㄹㅌ ㄹㅍ ㄹㅎ ㅁ ㅂ ㅂㅅ ㅅ ㅆ ㅇ ㅈ ㅊ ㅋ ㅌ ㅍ ㅎ'.split(' ');
const each = (s, f) => [...s].map((c) => { const i = c.charCodeAt(0) - 0xac00; return i >= 0 && i < 11172 ? f(i) : c; }).join('');
const flat = (s) => s.normalize('NFC').toLowerCase().replace(/\s+/g, '');
export const cho = (s) => each(flat(s), (i) => CHO[Math.floor(i / 588)]);
const jamo = (s) => each(flat(s), (i) => CHO[Math.floor(i / 588)] + JUNG[Math.floor(i / 28) % 21] + JONG[i % 28]);
/* 0 = no match, higher = better. '예약', '옝'(typing), 'ㅇㅇ', '예약ㄷ' all find '예약 달력' */
export const score = (text, query) => {
  const t = flat(text), q = flat(query);
  if (!q) return 1;
  let i = t.indexOf(q);
  if (i >= 0) return i ? 3 : 5;
  i = jamo(text).indexOf(jamo(query));
  if (i >= 0) return i ? 2 : 4;
  const c = cho(text), qs = [...q], ts = [...t], cs = [...c];
  for (let s = 0; s + qs.length <= ts.length; s++) if (qs.every((k, j) => k === ts[s + j] || k === cs[s + j])) return s ? 2 : 4;
  return 0;
};
/* physical key -> 초성, so typing works whether the Korean IME is on or off */
export const KEY = { KeyQ: 'ㅂ', KeyW: 'ㅈ', KeyE: 'ㄷ', KeyR: 'ㄱ', KeyT: 'ㅅ', KeyA: 'ㅁ', KeyS: 'ㄴ', KeyD: 'ㅇ', KeyF: 'ㄹ', KeyG: 'ㅎ', KeyZ: 'ㅋ', KeyX: 'ㅌ', KeyC: 'ㅊ', KeyV: 'ㅍ' };
