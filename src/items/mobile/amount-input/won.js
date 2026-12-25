/* Korean money text, both ways. */
const BIG = [['조', 1e12], ['억', 1e8], ['만', 1e4]], SMALL = { 천: 1000, 백: 100, 십: 10 };
const small = (s) => { let n = 0; const rest = s.replace(/(\d*\.?\d*)([천백십])/g, (_, d, u) => { n += (d ? +d : 1) * SMALL[u]; return ''; }); return n + (parseFloat(rest) || 0); };
/* "1만 5천원", "3억2,500만", "12,000", "1.5만" -> number, or null when there is no digit */
export const parse = (text) => {
  let s = String(text).replace(/[\s,원₩]/g, '');
  if (!/[\d천백십만억조]/.test(s)) return null;
  if (!/[천백십만억조]/.test(s)) { s = s.replace(/\..*$/, '').replace(/\D/g, ''); return s ? Math.min(+s, Number.MAX_SAFE_INTEGER) : null; }
  s = s.replace(/[^\d.천백십만억조]/g, '');
  let n = 0;
  for (const [u, m] of BIG) { const i = s.indexOf(u); if (i >= 0) { n += (i ? small(s.slice(0, i)) : 1) * m; s = s.slice(i + 1); } }
  return Math.round(n + small(s));
};
export const comma = (n) => (n == null ? '' : n.toLocaleString('ko-KR'));
/* 325000000 -> "3억 2,500만 원", 12500 -> "1만 2,500원" */
export const read = (n) => {
  if (!n) return '';
  const out = [];
  for (const [u, m] of BIG) { const q = Math.floor(n / m); if (q) out.push(comma(q) + u); n %= m; }
  return n ? [...out, comma(n) + '원'].join(' ') : out.join(' ') + ' 원';
};
