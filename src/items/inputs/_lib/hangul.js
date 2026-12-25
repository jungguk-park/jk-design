/* Korean-aware "contains". Finds 서울 for ㅅㅇ, 서ㅇ, 서우 and 서울ㅇ-style half-typed input, ignoring spaces. */
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
/* keyboards merge ㄱ+ㅅ into one ㄳ, which is never a leading consonant */
const PAIR = { ㄳ: 'ㄱㅅ', ㄵ: 'ㄴㅈ', ㄶ: 'ㄴㅎ', ㄺ: 'ㄹㄱ', ㄻ: 'ㄹㅁ', ㄼ: 'ㄹㅂ', ㄽ: 'ㄹㅅ', ㄾ: 'ㄹㅌ', ㄿ: 'ㄹㅍ', ㅀ: 'ㄹㅎ', ㅄ: 'ㅂㅅ' };
const cut = (c) => { const n = (c || '').charCodeAt(0) - 0xac00; return n >= 0 && n < 11172 ? { c: CHO[(n / 588) | 0], v: ((n % 588) / 28) | 0, j: JONG[n % 28] } : null; };
/* how many characters of t (from i) does q use? 0 = no match */
const eat = (q, t, i, last) => {
  if (q === t[i]) return 1;
  const b = cut(t[i]); if (!b) return 0;
  if (CHO.includes(q)) return b.c === q ? 1 : 0;
  const a = last && cut(q); if (!a || a.c !== b.c || a.v !== b.v) return 0;
  if (!a.j) return 1;                                      // 서 -> 서울, 석
  const next = cut(t[i + 1])?.c, [x, y] = PAIR[a.j] || [a.j];
  if (!y) return b.j && (PAIR[b.j] || '')[0] === x ? 1 : !b.j && next === x ? 2 : 0; // 간 -> 가나
  return b.j === x && next === y ? 2 : 0;
};
/* -> [start, end] in the original text, or null */
export const find = (query, text) => {
  const q = [...query.toLowerCase().replace(/\s+/g, '')].flatMap((c) => [...PAIR[c] || c]); if (!q.length) return [0, 0];
  const pos = [], t = []; [...text.toLowerCase()].forEach((c, i) => { if (/\S/.test(c)) { t.push(c); pos.push(i); } });
  for (let s = 0; s < t.length; s++) {
    let i = s, k = 0, n = 0;
    for (; k < q.length && i < t.length; k++, i += n) if (!(n = eat(q[k], t, i, k === q.length - 1))) break;
    if (k === q.length) return [pos[s], pos[i - 1] + 1];
  }
  return null;
};
