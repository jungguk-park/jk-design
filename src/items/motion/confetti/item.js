import G from '@gyeol/core';
import { params } from './item.json';
import { onSeen } from '../_util.js';
let cv = null, cx, bits = [], raf = 0, last = 0;
const INK = ['primary', 'accent', 'fx-1', 'fx-3', 'fx-4'];
const size = () => { const d = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * d; cv.height = innerHeight * d; cx.scale(d, d); };
const end = () => { cancelAnimationFrame(raf); raf = 0; bits = []; removeEventListener('resize', size); cv.remove(); };
const step = (now) => {
  const dt = Math.min(0.033, (now - last) / 1000 || 0.016); last = now;
  cx.clearRect(0, 0, innerWidth, innerHeight);
  for (const b of bits) {
    // paper: broad side catches air, edge-on slips through it
    const face = Math.cos(b.flip), drag = 1.1 + 2.6 * Math.abs(face);
    b.vx += (-b.vx * drag + Math.sin(b.flip) * 170 * b.light) * dt; b.vy += (980 - b.vy * drag * (b.vy > 0 ? 2.4 : 0.9)) * dt;
    b.x += b.vx * dt; b.y += b.vy * dt; b.flip += b.wf * dt; b.turn += b.wt * dt; b.age += dt;
    b.wf += (b.wf0 - b.wf) * dt * 1.5;
    const c = Math.cos(b.turn), s = Math.sin(b.turn), w = b.w, h = b.h;
    cx.save(); cx.globalAlpha = G.clamp((b.life - b.age) * 2.5); cx.translate(b.x, b.y); cx.transform(c, s, -s * face, c * face, 0, 0);
    cx.fillStyle = b.ink; cx.beginPath();
    if (b.kind === 2) { cx.arc(0, 0, w * 0.52, 0, 7); cx.fill(); }
    else if (b.kind === 1) { cx.moveTo(-w * 1.5, -h * 0.16); cx.bezierCurveTo(-w * 0.5, -h * (0.9 + face * 0.4), w * 0.5, h * (0.9 - face * 0.4), w * 1.5, 0); cx.bezierCurveTo(w * 0.5, h * (1.35 - face * 0.4), -w * 0.5, -h * (0.45 + face * 0.4), -w * 1.5, -h * 0.16); cx.fill(); }
    else { cx.rect(-w / 2, -h / 2, w, h); cx.fill(); }
    // the back is darker, a face turned to the light is paler
    cx.fillStyle = face < 0 ? `rgb(0 0 0 / ${0.2 + 0.12 * -face})` : `rgb(255 255 255 / ${0.34 * face ** 6})`; cx.fill();
    cx.restore();
  }
  bits = bits.filter((b) => b.age < b.life && b.y < innerHeight + 40);
  if (bits.length) raf = requestAnimationFrame(step); else end();
};
G.confetti = ({ x = innerWidth / 2, y = innerHeight * 0.72, count = params.count.default, power = params.power.default } = {}) => {
  if (G.reduced) return;
  if (!cv) { cv = G.h('canvas', { popover: 'manual', class: 'gy-confetti', 'aria-hidden': 'true' }); cx = cv.getContext('2d'); }
  if (!raf) { document.body.append(cv); cv.showPopover(); size(); addEventListener('resize', size); last = performance.now(); raf = requestAnimationFrame(step); }
  const ink = INK.map((n) => G.hex(document.body, n)), R = Math.random, force = Math.sqrt(innerHeight / 800) * power;
  for (let i = 0; i < count; i++) {
    const a = -Math.PI / 2 + (R() + R() - 1) * 1.05, v = (420 + 1150 * R() ** 0.7) * force, k = R(), s = 0.75 + R() * 0.7, wf = (R() < 0.5 ? -1 : 1) * (4 + R() * 9);
    bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, w: 9 * s, h: 13 * s, kind: k < 0.14 ? 1 : k < 0.3 ? 2 : 0, ink: ink[(R() * ink.length) | 0], flip: R() * 6, turn: R() * 6, wf: wf * 2.4, wf0: wf, wt: (R() - 0.5) * 7, light: 0.6 + R(), age: 0, life: 2.6 + R() * 1.6 });
  }
};
G.behavior('confetti', {
  params,
  mount(el, o) {
    const fire = () => { const r = el.getBoundingClientRect(); G.confetti({ x: r.left + r.width / 2, y: r.top + r.height / 2, count: o.count, power: o.power }); };
    if (o.on === 'view') return onSeen(el, fire);
    el.addEventListener('click', fire); return () => el.removeEventListener('click', fire);
  },
});
