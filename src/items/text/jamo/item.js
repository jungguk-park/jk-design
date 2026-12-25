import G from '@gyeol/core';
import { params } from './item.json';
import { onSeen } from '../../motion/_util.js';
import { chars, isHangul, apart, join, options } from '../_split.js';
const TONES = ['primary-text', 'accent-text', 'fx-3', 'fx-1'];
/* Which jamo owns which ink? Compare a syllable with relatives set in the same font. Ink that is there under every
   initial is not the initial's; of the rest, ink that is there under every final is the vowel's. */
const REF = 72, SIDE = Math.floor(REF * 1.7);
const owners = (ch, family) => {
  const [a, b, f] = apart(ch), cv = Object.assign(document.createElement('canvas'), { width: SIDE, height: SIDE }), cx = cv.getContext('2d', { willReadFrequently: true }); cx.font = family(REF); cx.lineWidth = REF * 0.052; // a little fatter: relatives never line up exactly
  const always = (list) => { const m = new Uint8Array(SIDE * SIDE).fill(255); for (const c of list) { cx.clearRect(0, 0, SIDE, SIDE); cx.fillText(c, REF * 0.3, REF * 1.2); cx.strokeText(c, REF * 0.3, REF * 1.2); const d = cx.getImageData(0, 0, SIDE, SIDE).data; for (let i = 0; i < m.length; i++) m[i] = Math.min(m[i], d[i * 4 + 3]); } return m; };
  const A = always([0, 2, 3, 6, 9, 11, 12, 15, 18].filter((x) => x !== a).map((x) => join(x, b, f))), D = f && always([1, 4, 8, 16, 19, 21, 22].filter((x) => x !== f).map((x) => join(a, b, x)));
  // -> 0 initial, 1 vowel, 2 final
  return (x, y) => { const i = Math.min(SIDE - 1, y * SIDE | 0) * SIDE + Math.min(SIDE - 1, x * SIDE | 0); return A[i] < 128 ? 0 : f && D[i] < 128 ? 2 : 1; };
};
/* Real glyphs, taken apart: the assembled word is the font itself, not an imitation built from single letters.
   A shape is a run of touching pixels. One shared by two jamo (the ring and stem of 호) is cut where the owner changes. */
const pieces = (ch, family, em, dpr, ink) => {
  const S = Math.ceil(em * 1.7 * dpr), N = S * S, cv = Object.assign(document.createElement('canvas'), { width: S, height: S }), cx = cv.getContext('2d', { willReadFrequently: true }), ox = em * 0.3, oy = em * 1.2;
  cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.font = family(em); cx.fillStyle = ink; cx.fillText(ch, ox, oy); const a = cx.getImageData(0, 0, S, S).data;
  const who = isHangul(ch) ? owners(ch, family) : () => 0, part = new Uint8Array(N).fill(9), seen = new Int16Array(N), solid = (q) => a[q * 4 + 3] >= 110, around = (q) => [q - 1, q + 1, q - S, q + S];
  const flood = (i, ok, visit) => { const st = [i]; visit(i); while (st.length) for (const k of around(st.pop())) if (k > 0 && k < N && ok(k)) { visit(k); st.push(k); } };
  for (let i = 0; i < N; i++) if (part[i] === 9 && solid(i)) {
    const px = [], count = [0, 0, 0]; flood(i, (k) => part[k] === 9 && solid(k), (q) => { px.push(q); count[part[q] = who((q % S) / S, q / N)]++; });
    // a long low bar standing alone is always ㅡ, ㅗ or ㅜ
    const xs = px.map((q) => q % S), ys = px.map((q) => (q / S) | 0), box = [xs, ys].map((v) => v.reduce((m, k) => [Math.min(m[0], k), Math.max(m[1], k)], [S, 0])), U = em * dpr, bar = box[0][1] - box[0][0] > U * 0.7 && box[1][1] - box[1][0] < U * 0.2 && box[1][0] > U * 0.55;
    const main = bar ? 1 : count.indexOf(Math.max(...count)), small = count.map((c) => c < px.length * 0.22); if (bar || small.filter((x) => !x).length < 2) px.forEach((q) => { part[q] = main; });
    else { // specks take the owner of the ink around them
      const done = new Set(); let front = [];
      for (const q of px) if (!done.has(q)) { const g = [], o = part[q]; flood(q, (k) => part[k] === o && solid(k) && !done.has(k), (k) => { done.add(k); g.push(k); }); if (g.length < px.length * 0.2) g.forEach((k) => { part[k] = 8; }); else front.push(...g); }
      while (front.length) { const next = []; for (const q of front) for (const k of around(q)) if (part[k] === 8) { part[k] = part[q]; next.push(k); } front = next; }
    }
  }
  const out = [];
  for (let i = 0; i < N; i++) if (!seen[i] && part[i] < 9) {
    const n = out.length + 1, p = { n, part: part[i], x0: S, x1: 0, y0: S, y1: 0 };
    flood(i, (k) => !seen[k] && part[k] === p.part, (q) => { seen[q] = n; const x = q % S, y = (q / S) | 0; p.x0 = Math.min(p.x0, x - 2); p.x1 = Math.max(p.x1, x + 2); p.y0 = Math.min(p.y0, y - 2); p.y1 = Math.max(p.y1, y + 2); }); out.push(p);
  }
  return out.map((p) => {
    const W = p.x1 - p.x0 + 1, H = p.y1 - p.y0 + 1, pc = Object.assign(document.createElement('canvas'), { width: W, height: H }), px = pc.getContext('2d'), cut = px.createImageData(W, H);
    // soft edge pixels belong to the nearest shape: take them unless another shape owns them
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = (y + p.y0) * S + x + p.x0, own = seen[q]; if (own === p.n || (!own && [...around(q), q - S - 1, q - S + 1, q + S - 1, q + S + 1].some((k) => seen[k] === p.n))) for (let k = 0; k < 4; k++) cut.data[(y * W + x) * 4 + k] = a[q * 4 + k]; }
    px.putImageData(cut, 0, 0);
    return { img: pc, part: p.part, w: W / dpr, h: H / dpr, x: (p.x0 + W / 2) / dpr - ox, y: (p.y0 + H / 2) / dpr - oy };
  });
};
G.element('gy-jamo', class extends G.Element {
  setup() {
    if (G.reduced) return;
    const o = options(this, params), cv = G.h('canvas', { 'aria-hidden': 'true' }), cx = cv.getContext('2d'); let bits = [], raf = 0, last = 0, pad = [0, 0], size = [0, 0], mouse = null, born = 0, dead = false, stale = false, state = 'wait', dpr = 1, seed = 5;
    const node = document.createTextNode(this._text ??= this.textContent.normalize('NFC').trim()), word = G.h('span', { class: 'gy-jamo-word' }, node); this.replaceChildren(word, cv);
    const build = () => {
      const cs = getComputedStyle(this), em = parseFloat(cs.fontSize), family = (px) => `${cs.fontWeight} ${px}px ${cs.fontFamily}`, box = this.getBoundingClientRect(), vw = document.documentElement.clientWidth;
      if (!box.width) return false; dpr = Math.min(2, devicePixelRatio || 1);
      pad = [Math.max(0, Math.min(em * 1.1, box.left, vw - box.right)), em * 0.9]; size = [box.width + 2 * pad[0], box.height + 2 * pad[1]];
      cv.width = size[0] * dpr; cv.height = size[1] * dpr; cv.style.cssText = `left:${-pad[0]}px;top:${-pad[1]}px;width:${size[0]}px;height:${size[1]}px`;
      const ink = G.hex(this, cs.color), tones = o.color === 'tones' ? TONES.map((t) => G.hex(this, t)) : null, rnd = G.rand(seed), range = document.createRange(); let at = 0, i = 0; bits = [];
      cx.font = family(em); const up = cx.measureText('가').fontBoundingBoxAscent, down = cx.measureText('가').fontBoundingBoxDescent;
      for (const c of chars(node.data)) {
        range.setStart(node, at); range.setEnd(node, (at += c.length)); if (!c.trim()) continue; const r = range.getBoundingClientRect(), base = r.top + (r.height - up - down) / 2 + up - box.top + pad[1], left = r.left - box.left + pad[0];
        for (const p of pieces(c, family, em, dpr, ink)) {
          const ang = (p.part === 0 ? -2.5 : p.part === 1 ? -0.6 : 1.57) + (rnd() - 0.5) * 1.5, far = em * (0.9 + rnd() * 1.1) * o.spread, hx = left + p.x, hy = base + p.y;
          let tint = null; if (tones) { tint = Object.assign(document.createElement('canvas'), { width: p.img.width, height: p.img.height }); const t = tint.getContext('2d'); t.drawImage(p.img, 0, 0); t.globalCompositeOperation = 'source-in'; t.fillStyle = tones[p.part === 2 ? 2 + (i % 2) : p.part]; t.fillRect(0, 0, tint.width, tint.height); }
          bits.push({ ...p, tint, hx, hy, x: hx + Math.cos(ang) * far, y: hy + Math.sin(ang) * far, r: (rnd() - 0.5) * 5, vx: 0, vy: 0, vr: 0, wait: i * 0.085 + p.part * 0.11 + rnd() * 0.05, seenAt: 0 });
        }
        i++;
      }
      return true;
    };
    const draw = () => {
      cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, ...size);
      for (const b of bits) {
        const off = Math.hypot(b.x - b.hx, b.y - b.hy) + Math.abs(b.r) * 14, tone = G.clamp((off - 2) / 26); if (b.seenAt <= 0) continue;
        cx.save(); cx.translate(b.x, b.y); cx.rotate(b.r); cx.globalAlpha = Math.min(1, b.seenAt * 5);
        cx.drawImage(b.img, -b.w / 2, -b.h / 2, b.w, b.h); if (b.tint && tone > 0) { cx.globalAlpha *= tone; cx.drawImage(b.tint, -b.w / 2, -b.h / 2, b.w, b.h); } cx.restore();
      }
    };
    const step = (now) => {
      const dt = Math.min(0.03, (now - last) / 1000 || 0.016); last = now; born += dt; let calm = true;
      for (const b of bits) {
        if (born < b.wait) { calm = false; continue; } b.seenAt += dt;
        const k = state === 'fly' ? 92 : 130, d = state === 'fly' ? 13.5 : 12; let fx = (b.hx - b.x) * k - b.vx * d, fy = (b.hy - b.y) * k - b.vy * d;
        if (mouse && state === 'play') { const dx = b.x - mouse.x, dy = b.y - mouse.y, l = Math.hypot(dx, dy) || 1, R = mouse.r, q = G.clamp(1 - l / R); fx += (dx / l) * q * q * R * 95; fy += (dy / l) * q * q * R * 95; b.vr += (dx * mouse.vy - dy * mouse.vx) * q * 0.00035; }
        b.vr += (-b.r * k * 0.8 - b.vr * d) * dt; b.vx += fx * dt; b.vy += fy * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt;
        if (Math.abs(b.vx) + Math.abs(b.vy) > 4 || Math.hypot(b.x - b.hx, b.y - b.hy) > 0.35 || Math.abs(b.r) > 0.006) calm = false;
      }
      if (calm && !mouse) { raf = 0; const first = state === 'fly'; state = 'rest'; this.removeAttribute('data-flying'); cx.clearRect(0, 0, cv.width, cv.height); if (stale) { stale = false; build(); } if (first) this.emit('gy-assembled'); return; }
      draw(); raf = requestAnimationFrame(step);
    };
    const start = (s) => { state = s; this.setAttribute('data-flying', ''); if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } };
    const wake = () => { bits.forEach((b) => { b.wait = 0; b.seenAt = 1; b.x = b.hx; b.y = b.hy; b.r = b.vx = b.vy = b.vr = 0; }); start('play'); };
    const cs0 = getComputedStyle(this); this.setAttribute('data-flying', '');
    Promise.race([document.fonts.load(`${cs0.fontWeight} 40px ${cs0.fontFamily}`, node.data), new Promise((r) => setTimeout(r, 1200))]).catch(() => {}).then(() => { if (dead) return; let ok = false; try { ok = build(); } catch (e) { console.warn(e); } if (!ok) { this.removeAttribute('data-flying'); return; } this.off(onSeen(this, () => start('fly'))); });
    if (o.interactive && !G.touch) {
      this.on(this, 'pointermove', (e) => { if (state === 'fly' || state === 'wait' || !bits.length) return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, em = parseFloat(getComputedStyle(this).fontSize); mouse = { x, y, r: em * 0.62, vx: mouse ? x - mouse.x : 0, vy: mouse ? y - mouse.y : 0 }; if (state === 'rest') wake(); });
      this.on(this, 'pointerleave', () => { mouse = null; });
    } else if (o.interactive) this.on(this, 'click', () => { if (state !== 'rest') return; seed++; if (build()) { bits.forEach((b) => { b.seenAt = 1; b.vx = (b.x - b.hx) * 9; b.vy = (b.y - b.hy) * 9; b.x = b.hx; b.y = b.hy; b.vr = b.r * 6; b.r = 0; b.wait = 0; }); start('play'); } });
    const redo = () => { if (state === 'rest' || state === 'wait') build(); else stale = true; };
    this.on(document, 'gy:theme', redo).on(document.fonts, 'loadingdone', redo); let w = 0; const ro = new ResizeObserver(() => { const n = Math.round(this.offsetWidth); if (w && n !== w) redo(); w = n; }); ro.observe(this);
    this.off(() => { dead = true; ro.disconnect(); cancelAnimationFrame(raf); this.removeAttribute('data-flying'); this.replaceChildren(node); });
  }
});
