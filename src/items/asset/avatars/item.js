import G from '@gyeol/core';
/* 100 x 100. The seed picks one part from each drawer; the same name always gives the same face. */
const p = (d, c) => `<path class="${c}" d="${d}"/>`, l = (d, w = 2, c = 'l') => `<path class="${c}" d="${d}" stroke-width="${w}"/>`;
const HEAD = [
  'M31 42C31 28 39 20 50 20S69 28 69 42V50C69 62 60 70 50 70S31 62 31 50Z',
  'M30 40C30 27 39 21 50 21S70 27 70 40V52C70 64 58 69 50 69S30 64 30 52Z',
  'M32 40C32 27 40 20 50 20S68 27 68 40V48C68 60 57 72 50 72S32 60 32 48Z',
];
/* [behind the head, in front of it] */
const HAIR = [
  ['', 'M29 44C25 24 36 13 52 14C68 14 76 27 71 45Q69 34 60 31Q44 36 34 31Q31 36 29 44Z'], /* cropped */
  ['M27 44C22 20 38 12 51 12C70 12 78 28 74 48L76 68Q66 72 62 66H38Q33 72 24 68Z', 'M30 42C30 24 42 18 51 18C62 18 71 26 70 42Q58 38 52 26Q46 38 30 42Z'], /* bob, parted */
  ['M26 46C20 18 38 11 50 11C66 11 80 20 74 48L79 88Q64 92 60 74H40Q36 92 21 88Z', 'M29 45C28 28 38 17 50 17S72 28 71 45Q68 33 66 31H34Q31 35 29 45Z'], /* long, straight fringe */
  ['M43 14A10 9 0 1 1 57 14Z', 'M29 44C26 24 38 14 50 14S74 24 71 44Q66 30 50 26Q34 30 29 44Z'], /* top knot */
  ['', 'M27 46C18 40 21 27 29 26C28 15 40 9 48 13C58 7 71 13 71 23C80 27 81 41 73 46C74 38 68 33 62 34C56 28 46 28 40 34C33 33 28 38 27 46Z'], /* curls */
  ['M29 44Q24 58 27 70L36 66V44ZM71 44Q76 58 73 70L64 66V44Z', 'M29 46C24 24 38 12 52 13C68 13 77 26 71 46Q70 36 60 26Q48 38 29 46Z'], /* side swept, chin length */
  ['M66 24Q88 22 85 46Q84 60 78 66Q80 48 68 38Z', 'M29 43C27 24 38 14 51 14S73 25 71 43Q67 28 50 24Q35 28 29 43Z'], /* ponytail */
  ['', 'M28 40C27 22 38 13 50 13S73 22 72 40Q71 30 66 27L34 27Q29 30 28 40Z'], /* short, flat front */
  ['', ''], /* shaved */
  ['M27 50C18 22 34 9 50 10C69 9 82 24 73 50Q80 60 74 72Q68 78 62 70H38Q31 78 26 72Q20 60 27 50Z', 'M29 46C27 28 38 19 50 19S73 28 71 46Q64 42 62 32Q52 40 44 32Q40 42 29 46Z'], /* wavy, full */
];
const EYES = [
  '<circle class="i" cx="42" cy="47" r="2.3"/><circle class="i" cx="58" cy="47" r="2.3"/>',
  l('M38.5 47.5q3.5 -4 7 0M54.5 47.5q3.5 -4 7 0', 2.2),
  '<ellipse class="i" cx="42" cy="47" rx="2" ry="3"/><ellipse class="i" cx="58" cy="47" rx="2" ry="3"/>',
  l('M39 46.5q3 3 6 0M55 46.5q3 3 6 0', 2.2),
  l('M38.5 45.5H45M55 45.5H61.5', 2.2) + '<circle class="i" cx="42" cy="47.5" r="2.1"/><circle class="i" cx="58" cy="47.5" r="2.1"/>',
];
const BROW = ['M38 40.5q4 -2.5 7.5 -.5M54.5 40q4 -2 7.5 .5', 'M38 39.5h7M55 39.5h7', 'M38 41.5l7 -2.5M55 39l7 2.5'];
const NOSE = ['M50 47v6q0 1.5 -2 1.5', 'M49 53q1.5 1.5 3 0', 'M51 47l-2.5 7h3'];
const MOUTH = [l('M44 59.5q6 5 12 0', 2), p('M43.5 58.5H56.5Q56 65.5 50 65.5T43.5 58.5Z', 'i') + p('M45.5 59H54.5V60.5H45.5Z', 'p'), l('M45.5 61h9', 2), l('M44.5 60q3 3 6 1.5t5 -2.5', 2)];
const WEAR = [
  p('M14 104Q14 80 38 76H62Q86 80 86 104Z', 'w') + p('M40 75Q50 88 60 75L63 78Q50 95 37 78Z', 'x'), /* round neck */
  p('M14 104Q14 80 38 76H62Q86 80 86 104Z', 'w') + p('M38 75L50 90L62 75L68 80L51 100L49 100L32 80Z', 'p') + l('M50 92V104', 1.6), /* shirt collar */
  p('M12 104Q12 80 38 75H62Q88 80 88 104Z', 'w') + p('M36 75L58 104H49L31 79Z', 'p') + p('M64 75L44 104H36L60 73Z', 'x') + p('M65 75.5L45.5 104H42.5L62 74Z', 'p'), /* jeogori with white collar */
  p('M12 104Q12 78 36 74H64Q88 78 88 104Z', 'w') + p('M35 72H65Q68 82 60 86H40Q32 82 35 72Z', 'x') + l('M44 86V96M56 86V96', 2), /* hood */
  p('M14 104Q14 80 38 76H62Q86 80 86 104Z', 'w') + p('M39 66H61V78Q50 84 39 78Z', 'w') + p('M39 72Q50 78 61 72V78Q50 84 39 78Z', 'h'), /* turtleneck */
];
let uid = 0;
class Face extends G.Element {
  static observedAttributes = ['seed'];
  attributeChangedCallback() { if (this._ac) this.draw(); }
  setup() { this.draw(); }
  draw() {
    const name = this.str('seed', this.str('label', '결')), k = 'gy-fc-' + ++uid;
    const r = G.rand([...name].reduce((s, c) => Math.imul(s ^ c.codePointAt(0), 16777619) >>> 0, 2166136261)), pick = (a) => a[Math.floor(r() * a.length)];
    r(); const head = pick(HEAD), hair = pick(HAIR), eyes = pick(EYES), brow = pick(BROW), nose = pick(NOSE), mouth = pick(MOUTH), wear = pick(WEAR), extra = r(), beard = r();
    const bald = !hair[1], tone = Math.floor(r() * 5), bg = Math.floor(r() * 4), cloth = (bg + 1 + Math.floor(r() * 3)) % 4, dye = pick([0, 0, 0, 1, 1, 2, 3]);
    this._svg?.remove();
    this.insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 100 100" class="t${tone} g${bg} c${cloth} y${dye}" aria-hidden="true"><defs><pattern id="${k}" width="10" height="2.600" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)"><path d="M0 1.300q2.5 -.9 5 0t5 0" fill="none" stroke="var(--_i)" stroke-width=".7" opacity=".5"/></pattern></defs><g style="--_h:url(#${k})">
<path class="bg" d="M0 0H100V100H0Z"/><path class="v" d="M-4 20q14 -7 28 0t28 0t28 0t28 0M-4 38q14 -7 28 0t28 0t28 0t28 0M-4 56q14 -7 28 0t28 0t28 0t28 0M-4 74q14 -7 28 0t28 0t28 0t28 0"/>
${hair[0] && p(hair[0], 'r')}${p('M42 60H58V78Q50 86 42 78Z', 's')}${p('M42 66Q52 74 58 66V73Q50 78 42 72Z', 'h')}${wear}${p('M62 77Q86 80 86 104H70Q74 88 62 77Z', 'h')}
<circle class="s" cx="30.5" cy="49" r="4.5"/><circle class="s" cx="69.5" cy="49" r="4.5"/>${p(head, 's')}${p('M69 42V50C69 62 60 70 50 70Q64 60 63 34Q69 36 69 42Z', 'h')}
<circle class="k" cx="38" cy="56" r="4"/><circle class="k" cx="62" cy="56" r="4"/>${beard > 0.86 || (bald && beard > 0.3) ? p('M31 50Q33 57 40 57Q50 53 60 57Q67 57 69 50C69 64 60 73 50 73S31 64 31 50Z', 'r') + p('M44 60Q50 57 56 60Q55 64 50 64T44 60Z', 's') : ''}
${eyes}${l(brow, 1.8, 'l')}${l(nose, 1.6)}${mouth}${hair[1] && p(hair[1], 'r')}${hair[1] ? p('M62 17Q76 24 71 45Q69 34 62 30Q66 24 62 17Z', 'h') : ''}
${extra < 0.24 ? l('M35.5 47a6.5 6 0 1 0 13 0a6.5 6 0 1 0 -13 0M51.5 47a6.5 6 0 1 0 13 0a6.5 6 0 1 0 -13 0M48.5 46.5q1.5 -1 3 0M35.5 46L31 45M64.5 46L69 45', 1.7) : extra < 0.36 ? '<circle class="e" cx="30.5" cy="55" r="2"/><circle class="e" cx="69.5" cy="55" r="2"/>' : extra < 0.46 && !hair[0] ? p('M28 34C28 16 40 10 50 10S72 16 72 34Z', 'x') + p('M26 32H74V39H26Z', 'w') + p('M60 12Q72 18 72 32H74V39H64V32Q66 20 60 12Z', 'h') : ''}</g></svg>`.replace(/(\.\d)00/g, '$1'));
    this._svg = this.firstElementChild;
    const label = this.str('label'); if (label) { this._svg.removeAttribute('aria-hidden'); this._svg.setAttribute('role', 'img'); this._svg.setAttribute('aria-label', label); }
  }
}
G.element('gy-avatars', Face);
G.element('gy-face', class extends Face {});
