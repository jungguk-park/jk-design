import G from '@gyeol/core';
import { ART, GROUND } from './art.js';
/* grain lines of the ground, slightly different for every drawing */
const lines = (seed) => {
  const r = G.rand(seed); let d = ''; const ph = r() * 6, amp = 5 + r() * 6;
  for (let i = 0; i < 9; i++) { const y = 22 + i * 16; d += `M8 ${y}`; for (let x = 0; x < 4; x++) { const a = x * 56 + 8, s = amp * (x % 2 ? -1 : 1) * (0.6 + 0.4 * Math.sin(ph + i * 0.7)); d += `C${a + 18} ${(y + s).toFixed(1)} ${a + 38} ${(y + s).toFixed(1)} ${a + 56} ${y}`; } }
  return d;
};
let uid = 0;
G.element('gy-illust', class extends G.Element {
  static observedAttributes = ['name'];
  attributeChangedCallback() { if (this._ac) this.draw(); }
  setup() { this.draw(); }
  draw() {
    const n = this.str('name'), draw = ART[n];
    this._svg?.remove();
    if (!draw) { console.warn(`Gyeol: unknown gy-illust "${n}"`); return; }
    const k = 'gy-il-' + ++uid, seed = [...n].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7), ground = GROUND[seed % 3];
    this.insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 240 180" aria-hidden="true"><defs>
<pattern id="${k}h" width="24" height="4.400" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)"><path d="M0 2.200q6 -1.600 12 0t12 0" fill="none" stroke="var(--_i)" stroke-width="1.150" opacity=".62"/></pattern>
<clipPath id="${k}c"><path d="${ground}"/></clipPath>
<filter id="${k}n" filterUnits="userSpaceOnUse" x="-14" y="-14" width="268" height="208" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${seed % 90}"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2.600 0 0 0 -1.450"/><feComposite in2="SourceAlpha" operator="in" result="n"/><feBlend in="SourceGraphic" in2="n"/><feComposite in2="SourceGraphic" operator="atop"/></filter></defs>
${this.bool('bare') ? '' : `<path class="g" d="${ground}"/><path class="v" clip-path="url(#${k}c)" d="${lines(seed)}"/>`}<g class="art" style="--_h:url(#${k}h)" filter="url(#${k}n)">${draw()}</g></svg>`.replace(/(\.\d)00/g, '$1').replace(/(\.\d\d)0/g, '$1'));
    this._svg = this.firstElementChild;
    const label = this.str('label'); if (label) { this._svg.removeAttribute('aria-hidden'); this._svg.setAttribute('role', 'img'); this._svg.setAttribute('aria-label', label); }
  }
});
