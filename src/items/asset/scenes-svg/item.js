import G from '@gyeol/core';
const W = 1200, H = 700, HZ = 400; /* horizon */
const f1 = (n) => +n.toFixed(1);
/* smooth random walk on the grid 0..W: sum of octaves of value noise */
const noise = (r) => { const t = Array.from({ length: 64 }, r); return (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return t[((i % 64) + 64) % 64] * (1 - u) + t[(((i + 1) % 64) + 64) % 64] * u; }; };
const ridge = (r, base, amp, size, sharp) => { const a = noise(r), o = r() * 40; return (x) => { let y = 0, s = size, k = 1, sum = 0; for (let i = 0; i < 4; i++) { const v = a(o + x / s + i * 17); y += k * (sharp ? 1 - Math.abs(v * 2 - 1) : v); sum += k; s /= 2.1; k *= sharp ? 0.42 : 0.3; } return base - amp * (y / sum); }; };
const area = (fn, step = 8) => { let d = `M0 ${H}`; for (let x = 0; x <= W; x += step) d += `L${x} ${f1(fn(x))}`; return d + `L${W} ${H}Z`; };
const line = (fn, step = 16) => { let d = ''; for (let x = 0; x <= W; x += step) d += `${x ? 'L' : 'M'}${x} ${f1(fn(x))}`; return d; };
/* one depth layer: t 0 far .. 1 near. Colour is mixed in CSS from the two ends of the air */
const fill = (d, t, extra = '') => `<path d="${d}" style="--t:${f1(t * 100)}%"${extra}/>`;
const grain = (fn, n, gap, t) => { let s = ''; for (let i = 1; i <= n; i++) s += line((x) => fn(x) + i * gap * (1 + i * 0.12)); return `<path class="v" style="--t:${f1(t * 100)}%" d="${s}"/>`; };

const SCENES = {
  mountain(r) {
    let s = ''; const n = 6;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), fn = ridge(r, 330 + i * 72, 210 - i * 22, 420 - i * 34, i < 4);
      s += `<g class="move" style="--d:${i}">` + fill(area(fn), t) + (i > 1 ? grain(fn, 5, 15 + i * 3, t) : '') + '</g>';
      if (i < n - 2) s += `<rect class="mist" y="${f1(330 + i * 62)}" width="${W}" height="150"/>`;
      if (i === n - 1) s += pines(r, fn, 1, 46);
    }
    return s;
  },
  sea(r) {
    let s = ''; const isle = ridge(r, HZ + 30, 120, 260, true), k = 200 + r() * 700;
    const bump = (x) => HZ + 2 - Math.max(0, 1 - Math.abs(x - k) / 210) * (HZ + 30 - isle(x)) * 0.9, k2 = (k + 420) % 1100, far = (x) => HZ + 2 - Math.max(0, 1 - ((x - k2) / 150) ** 2) * 34;
    s += fill(area(far), 0.05) + fill(area(bump), 0.2) + `<rect class="water" y="${HZ}" width="${W}" height="${H - HZ}"/><g class="glint">`;
    /* light on water: short grain strokes that widen toward the viewer under the sun */
    for (let i = 0; i < 26; i++) { const y = HZ + 6 + i * i * 0.42, w = 26 + i * 9; for (let j = 0; j < 3; j++) { const x = (r() - 0.5) * w * 2.2, l = 8 + r() * w * 0.6; s += `<path d="M${f1(x - l)} ${f1(y)}q${f1(l / 2)} ${f1(-1.5 - i * 0.12)} ${f1(l)} 0t${f1(l)} 0" stroke-width="${f1(1 + i * 0.13)}"/>`; } }
    s += '</g>';
    for (let i = 0; i < 5; i++) { const y = HZ + 50 + i * 52 + i * i * 5, a = noise(r), fn = (x) => y + Math.sin(x / (70 + i * 18) + i * 2) * (2 + i * 1.6) + a(x / 150) * (8 + i * 5); s += `<g class="move" style="--d:${i + 1}">` + fill(area(fn, 12), 0.36 + i * 0.16, ' opacity=".62"') + grain(fn, 2, 9 + i * 2, 0.36 + i * 0.16) + '</g>'; }
    const bx = f1(180 + r() * 840), b = f1(0.8 + r() * 0.5);
    s += `<g class="boat" transform="translate(${bx} ${HZ + 66}) scale(${b})"><path class="lit" d="M-4 -64Q-46 -34 -44 -10H-4Z"/><path class="lit" d="M3 -72Q40 -36 30 -10H3Z"/><path d="M-1.5 -78H1.5V-8H-1.5ZM-52 -6H46Q38 14 22 14H-32Q-46 12 -52 -6Z"/></g>`;
    return s;
  },
  city(r) {
    let s = '';
    s += fill(area(ridge(r, HZ + 40, 150, 480, true)), 0.02);
    for (let i = 0; i < 4; i++) {
      const t = 0.2 + i * 0.26, base = HZ + 90 + i * 74; let d = '', lit = '', x = -20;
      while (x < W + 20) {
        const w = 44 + r() * (50 + i * 12), h = (80 + r() * 190) * (1.15 - i * 0.2), y = base - h, k = r();
        if (i === 3 && k < 0.5) { /* tiled roofs in front */
          const w2 = 120 + r() * 60, e = 26, y2 = base - 34 - r() * 22; d += `M${f1(x)} ${H}V${f1(y2)}H${f1(x + w2)}V${H}ZM${f1(x - e)} ${f1(y2 + 4)}Q${f1(x + 14)} ${f1(y2 - 6)} ${f1(x + 26)} ${f1(y2 - 38)}H${f1(x + w2 - 26)}Q${f1(x + w2 - 14)} ${f1(y2 - 6)} ${f1(x + w2 + e)} ${f1(y2 + 4)}Z`;
          for (let q = 0; q < 3; q++) if (r() < 0.8) lit += `M${f1(x + 18 + q * (w2 - 36) / 3)} ${f1(y2 + 14)}h${f1((w2 - 60) / 3)}v20h${f1(-(w2 - 60) / 3)}Z`;
          x += w2 + 10; continue;
        }
        d += `M${f1(x)} ${H}V${f1(y)}` + (k < 0.24 ? `L${f1(x + w)} ${f1(y - 22)}` : k < 0.4 ? `h${f1(w * 0.3)}v-18h${f1(w * 0.4)}v18h${f1(w * 0.3)}` : k < 0.52 ? `h${f1(w / 2 - 1)}v-44h2v44h${f1(w / 2 - 1)}` : `h${f1(w)}`) + `V${H}Z`;
        for (let wy = y + 14; wy < base + 40; wy += 15 + i) for (let wx = x + 8; wx < x + w - 10; wx += 13 + i) if (r() < 0.26 - i * 0.02) lit += `M${f1(wx)} ${f1(wy)}h${5 + i * 0.5}v${7 + i * 0.6}h${-(5 + i * 0.5)}Z`;
        x += w + (r() < 0.2 ? 12 : 1);
      }
      s += `<g class="move" style="--d:${i + 1}">${fill(d, t)}<path class="win" d="${lit}"/></g>` + (i < 3 ? `<rect class="mist" y="${base - 60}" width="${W}" height="120"/>` : '');
    }
    return s;
  },
  field(r) {
    let s = fill(area(ridge(r, HZ - 10, 130, 520, true)), 0.02) + fill(area(ridge(r, HZ + 30, 90, 420, false)), 0.16) + `<rect class="mist" y="${HZ - 60}" width="${W}" height="120"/>`;
    let hx = 0;
    /* paddies: terraces whose lips follow the slope, with planted rows as grain */
    for (let i = 0; i < 6; i++) {
      const t = 0.3 + i * 0.14, base = HZ + 44 + i * 40 + i * i * 5, tilt = (r() - 0.5) * 60, a = ridge(r, 0, 26 + i * 4, 380, false), fn = (x) => base + tilt * (x / W - 0.5) + a(x);
      s += `<g class="move" style="--d:${i + 1}">` + fill(area(fn, 14), t) + (i % 2 ? grain(fn, 6, 7 + i, t) : `<path class="lit" opacity=".28" d="${line(fn, 14)}${[...Array(Math.ceil(W / 14) + 1)].map((_, k) => { const x = W - (W % 14) - k * 14; return x < 0 ? '' : `L${x} ${f1(fn(x) + 9 + i * 3)}`; }).join('')}Z"/>`) + '</g>';
      if (i === 1) { hx = 160 + r() * 800; const hy = fn(hx); s += `<g transform="translate(${f1(hx)} ${f1(hy)}) scale(.9)">` + fill('M-44 6V-24H44V6Z', 0.9) + fill('M-66 -20Q-40 -30 -30 -58H30Q40 -30 66 -20Z', 1) + '<path class="win" d="M-30 -16h18v14h-18ZM8 -16h18v14h-18Z"/></g>'; }
      if (i === 3) s += tree(r, 100 + ((hx + 260 + r() * 480) % 1000), fn, 1.1);
    }
    return s;
  },
};
const pines = (r, fn, t, n) => { let d = ''; for (let i = 0; i < n; i++) { const x = r() * W, c = noise(r)(x / 90); if (c < 0.35) continue; const y = fn(x) + 14, h = 46 + r() * 70, w = h * 0.2; d += `M${f1(x)} ${f1(y - h)}`; for (let k = 1; k <= 5; k++) d += `L${f1(x + w * (k / 5) + 1)} ${f1(y - h + (h * k) / 5.4)}L${f1(x + w * (k / 5) * 0.5)} ${f1(y - h + (h * k) / 5.4 - 2)}`; d += `V${f1(y)}H${f1(x)}V${f1(y - h)}`; for (let k = 1; k <= 5; k++) d += `L${f1(x - w * (k / 5) - 1)} ${f1(y - h + (h * k) / 5.4)}L${f1(x - w * (k / 5) * 0.5)} ${f1(y - h + (h * k) / 5.4 - 2)}`; d += `V${f1(y)}Z`; } return fill(d, t); };
const tree = (r, x, fn, s) => `<g transform="translate(${f1(x)} ${f1(fn(x) + 6)}) scale(${s})">` + fill('M-5 0Q-2 -40 -10 -66L-4 -70Q0 -52 2 -48Q8 -66 22 -78L26 -74Q10 -54 8 0Z', 1) + fill('M-58 -92C-66 -126 -34 -140 -22 -136C-10 -164 36 -166 44 -138C74 -138 80 -100 58 -90C44 -70 14 -80 4 -76C-16 -62 -52 -70 -58 -92Z', 0.92) + `<path class="v" style="--t:92%" d="M-44 -96q16 -8 30 0t30 0t30 0M-30 -112q14 -7 26 0t26 0t26 0M-12 -128q10 -6 20 0t20 0"/></g>`;

const TIMES = ['dawn', 'day', 'dusk', 'night'];
let uid = 0;
class Landscape extends G.Element {
  static observedAttributes = ['scene', 'seed', 'time'];
  attributeChangedCallback(k) { if (this._ac) k === 'time' && this._svg ? this.light() : this.draw(); }
  setup() {
    this.draw();
    /* layers slide a little with the pointer or, on touch, with the scroll */
    if (this.bool('parallax') && !G.reduced) {
      const sp = G.spring((v) => this._svg.style.setProperty('--px', v.toFixed(3)), { stiffness: 60, damping: 16 });
      if (G.touch) this.off(G.progress(this, (p) => sp.set(p * 2 - 1))); else this.on(this, 'pointermove', (e) => { const b = this.getBoundingClientRect(); sp.set(((e.clientX - b.left) / b.width) * 2 - 1); }).on(this, 'pointerleave', () => sp.set(0));
      this.off(() => sp.stop());
    }
  }
  light() { const t = this.str('time', 'day'); this._svg.dataset.time = TIMES.includes(t) ? t : 'day'; }
  draw() {
    const name = this.str('scene', 'mountain'), make = SCENES[name] || SCENES.mountain, raw = this.str('seed', '1'), seed = /^\d+$/.test(raw) ? +raw : [...raw].reduce((s, c) => (s * 33 + c.codePointAt(0)) >>> 0, 5381);
    const r = G.rand(seed * 7919 + 13), id = 'gy-ls-' + ++uid, sx = f1(240 + r() * 720); let stars = '';
    for (let i = 0; i < 90; i++) stars += `<circle cx="${f1(r() * W)}" cy="${f1(r() * r() * 380)}" r="${f1(0.7 + r() * r() * 1.8)}"/>`;
    let clouds = ''; for (let i = 0; i < 4; i++) { const x = r() * 1000, y = 60 + r() * 190, w = 110 + r() * 160; clouds += `M${f1(x)} ${f1(y)}h${f1(w)}M${f1(x + w * 0.2)} ${f1(y + 11)}h${f1(w * 0.95)}M${f1(x - w * 0.15)} ${f1(y + 22)}h${f1(w * 0.7)}`; }
    const body = make(r);
    this._svg?.remove();
    this.insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" style="--sx:${sx}px" aria-hidden="true"><defs><linearGradient id="${id}s" x2="0" y2="1"><stop class="s1"/><stop class="s2" offset=".36"/><stop class="s3" offset=".6"/></linearGradient><linearGradient id="${id}m" x2="0" y2="1"><stop class="m" stop-opacity="0"/><stop class="m" offset=".6" stop-opacity=".62"/><stop class="m" offset="1" stop-opacity="0"/></linearGradient><radialGradient id="${id}g"><stop class="glow" stop-opacity=".75"/><stop class="glow" offset=".45" stop-opacity=".24"/><stop class="glow" offset="1" stop-opacity="0"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#${id}s)"/><g class="stars">${stars}</g><g class="sun"><circle r="230" fill="url(#${id}g)"/><circle class="disc" r="46"/></g><path class="clouds" d="${clouds}"/><g style="--mist:url(#${id}m)">${body}</g></svg>`);
    this._svg = this.firstElementChild; this.light();
    const label = this.str('label'); if (label) { this._svg.removeAttribute('aria-hidden'); this._svg.setAttribute('role', 'img'); this._svg.setAttribute('aria-label', label); }
  }
}
G.element('gy-scenes-svg', Landscape);
G.element('gy-landscape', class extends Landscape {});
