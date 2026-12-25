import G from '@gyeol/core';
import { clean, commit, mirror, onReset } from '../_lib/native.js';
import { popup } from '../_lib/pop.js';
/* OKLCH <-> sRGB (Björn Ottosson's matrices) */
const toLin = (L, C, H) => {
  const a = C * Math.cos(H * Math.PI / 180), b = C * Math.sin(H * Math.PI / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
};
const gam = (x) => 255 * G.clamp(x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);
const lin = (x) => (x /= 255) <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
const toHex = (L, C, H) => '#' + toLin(L, C, H).map((x) => Math.round(gam(x)).toString(16).padStart(2, '0')).join('');
const fromHex = (h) => {
  const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(h.slice(i, i + 2), 16)));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), (Math.atan2(B, A) * 180 / Math.PI + 360) % 360];
};
/* strongest chroma that still fits sRGB. The area uses C / peak, so every point on it is a real colour */
const peak = (L, H) => { let a = 0, b = 0.4; for (let i = 0; i < 16; i++) { const c = (a + b) / 2; toLin(L, c, H).every((x) => x > -1e-4 && x < 1.0001) ? (a = c) : (b = c); } return a; };
const hexOf = (t) => { const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(t.trim()); return m && '#' + (m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1]).toLowerCase(); };
const W = 72, H = 44;
G.element('gy-color-picker', class extends G.Element {
  setup() {
    const native = this.$(':scope > input'); clean(this);
    const label = G.h('span'), box = G.h('button', { type: 'button', class: 'gy-color-picker-box', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', 'data-part': '' }, G.h('i', { 'aria-hidden': 'true' }), label);
    const canvas = G.h('canvas', { width: W, height: H, 'aria-hidden': 'true' }), knob = G.h('span', { role: 'slider', tabindex: 0, 'aria-label': '선명함과 밝기', 'aria-valuemin': 0, 'aria-valuemax': 100 }), area = G.h('div', { class: 'gy-color-picker-area' }, canvas, knob);
    const hue = G.h('input', { type: 'range', class: 'gy-color-picker-hue', min: 0, max: 359, 'aria-label': '색상' }), code = G.h('input', { type: 'text', spellcheck: 'false', autocomplete: 'off', maxlength: 7, 'aria-label': '색 코드' });
    const pick = 'EyeDropper' in window && G.h('button', { type: 'button', 'aria-label': '화면에서 색 뽑기', html: '<gy-icon name="pipette"></gy-icon>' });
    const swatches = this.str('swatches').split(',').map((s) => s.trim()).filter(Boolean).map((s) => { const [c, ...n] = s.split(/\s+/); return G.h('button', { type: 'button', value: c.toLowerCase(), style: { '--_s': c }, 'aria-label': n.join(' ') || c, title: n.join(' ') || c }); });
    const panel = G.h('div', { class: 'gy-color-picker-panel', popover: 'manual', role: 'dialog', 'aria-label': '색 고르기', 'data-part': '' }, area, hue, G.h('div', { class: 'gy-color-picker-code' }, code, pick), swatches.length > 0 && G.h('div', { class: 'gy-color-picker-swatches', role: 'group', 'aria-label': '자주 쓰는 색' }, swatches));
    this.append(box, panel); mirror(this, native, box, label);

    let L, x, h, painted = null; // lightness, chroma as a share of the peak, hue
    const read = () => { let c; const [l, C, hh] = fromHex(native.value); L = l; c = peak(L, hh); if (C > 0.004) h = hh; else h ??= hh; x = C > 0.004 && c ? G.clamp(C / c) : 0; };
    const paint = () => {
      if (painted === h) return; painted = h;
      const g = canvas.getContext('2d'), im = g.createImageData(W, H);
      for (let j = 0; j < H; j++) { const l = 1 - j / (H - 1), top = peak(l, h); for (let i = 0; i < W; i++) { const p = toLin(l, top * i / (W - 1), h), o = (j * W + i) * 4; im.data[o] = gam(p[0]); im.data[o + 1] = gam(p[1]); im.data[o + 2] = gam(p[2]); im.data[o + 3] = 255; } }
      g.putImageData(im, 0, 0);
    };
    const draw = () => {
      const v = native.value; this.style.setProperty('--_v', v); label.textContent = v.toUpperCase(); if (document.activeElement !== code) code.value = v.toUpperCase();
      this.style.setProperty('--_hv', `oklch(0.72 0.15 ${h})`); knob.style.setProperty('--_x', x); knob.style.setProperty('--_y', 1 - L); hue.value = Math.round(h);
      knob.setAttribute('aria-valuenow', Math.round(L * 100)); knob.setAttribute('aria-valuetext', `밝기 ${Math.round(L * 100)}%, 선명함 ${Math.round(x * 100)}%, ${v}`); hue.setAttribute('aria-valuetext', `${Math.round(h)}도`);
      swatches.forEach((s) => s.setAttribute('aria-pressed', s.value === v)); if (pop.open) paint();
    };
    const say = () => this.emit('gy-change', { value: native.value, oklch: `oklch(${L.toFixed(3)} ${(x * peak(L, h)).toFixed(3)} ${h.toFixed(1)})` });
    const put = () => { commit(native, toHex(L, x * peak(L, h), h)) && say(); draw(); };
    const setHex = (v) => { if (commit(native, v)) { read(); say(); } draw(); };
    this._draw = () => { read(); draw(); };
    const pop = popup(this, box, panel, { onHide: (key) => { box.setAttribute('aria-expanded', 'false'); if (key) box.focus(); } });
    read(); draw();
    this.on(box, 'click', () => { if (pop.open) return pop.hide(); pop.show(); box.setAttribute('aria-expanded', 'true'); paint(); knob.focus({ focusVisible: false }); });
    const move = (e) => { const r = area.getBoundingClientRect(); x = G.map01(e.clientX, r.left, r.right); L = 1 - G.map01(e.clientY, r.top, r.bottom); put(); };
    this.on(area, 'pointerdown', (e) => { if (e.button) return; e.preventDefault(); area.setPointerCapture(e.pointerId); knob.focus({ focusVisible: false }); move(e); });
    this.on(area, 'pointermove', (e) => area.hasPointerCapture(e.pointerId) && move(e));
    this.on(knob, 'keydown', (e) => { const n = e.shiftKey ? 0.1 : 0.01, d = { ArrowLeft: [-n, 0], ArrowRight: [n, 0], ArrowUp: [0, n], ArrowDown: [0, -n] }[e.key]; if (d) { e.preventDefault(); x = G.clamp(x + d[0]); L = G.clamp(L + d[1]); put(); } });
    this.on(hue, 'input', () => { h = +hue.value; put(); });
    this.on(code, 'input', () => { const v = hexOf(code.value); if (v && code.value.replace('#', '').length === 6) setHex(v); });
    this.on(code, 'blur', () => { const v = hexOf(code.value); v ? setHex(v) : draw(); code.value = native.value.toUpperCase(); });
    this.on(code, 'keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); code.blur(); pop.hide(); box.focus(); } });
    if (pick) this.on(pick, 'click', () => new window.EyeDropper().open().then((r) => setHex(hexOf(r.sRGBHex) || native.value), () => {}));
    swatches.forEach((s) => this.on(s, 'click', () => setHex(s.value)));
    onReset(this, native, this._draw);
  }
  get value() { return this.$(':scope > input').value; }
  set value(v) { this.$(':scope > input').value = v; this._draw?.(); }
});
