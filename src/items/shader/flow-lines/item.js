import G from '@gyeol/core';
import { params } from './item.json';

const LEN = 40, TIERS = 4;
/* the wind is the curl of a few travelling waves, so it never bunches up or runs dry */
const WAVES = [[0.9, 1.3, 0.13, 0, 1], [-1.4, 0.8, -0.1, 2.1, 0.75], [0.5, -2.1, 0.17, 4.4, 0.5], [2.6, 1.1, -0.15, 1.2, 0.32], [-1.9, 3.2, 0.21, 5.3, 0.22]];

G.fx('flow-lines', {
  params,
  setup(ctx) {
    const c = ctx.canvas.getContext('2d'); let n = 0, X, Y, head, count, life, hue, W = 1, H = 1, ink, bg, last;
    const spawn = (i) => { const p = i * LEN; X[p] = (Math.random() * 1.2 - 0.1) * W; Y[p] = (Math.random() * 1.2 - 0.1) * H; head[i] = 0; count[i] = 1; life[i] = 4 + Math.random() * 9; hue[i] = Math.random(); };
    const css = (v, a) => `rgb(${v.map((x) => Math.round(x * 255)).join(' ')} / ${a})`;
    const paint = () => {
      const k = ctx.colors(), d = ctx.dark; bg = css(k.bg, 1);
      const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
      ink = d ? [mix(k[1], k[0], 0.5), k[0], k[2]] : [mix(k[0], k[1], 0.35), k[1], k[2]];
    };
    const move = (dt, t) => {
      const s = 3.2 * ctx.params.scale / Math.max(520, Math.min(H, 900)), q = ctx.pointer, px = q.x * W, py = q.y * H, R = 170, sw = ctx.params.swirl * q.over, v = 62 * dt;
      for (let i = 0; i < n; i++) {
        let p = i * LEN + head[i], x = X[p], y = Y[p], vx = 0.55, vy = -0.12;
        for (const w of WAVES) { const f = Math.cos((x * w[0] + y * w[1]) * s + w[2] * t * 2 + w[3]) * w[4]; vx += f * w[1] * 0.55; vy -= f * w[0] * 0.55; }
        if (sw) { const dx = x - px, dy = y - py, g = Math.exp(-(dx * dx + dy * dy) / (R * R)) * sw * 5; vx = vx * (1 - Math.min(1, Math.abs(g) * 0.16)) - dy / R * g; vy = vy * (1 - Math.min(1, Math.abs(g) * 0.16)) + dx / R * g; }
        x += vx * v; y += vy * v; life[i] -= dt;
        if (life[i] < 0) { if (--count[i] < 2) spawn(i); continue; } // the tail catches up, then the line starts somewhere new
        if (x < -90 || x > W + 90 || y < -90 || y > H + 90) life[i] = 0;
        /* the newest point slides along; a new one is laid down every few pixels so tails keep their length at any frame rate */
        const o = i * LEN + (head[i] + LEN - 1) % LEN;
        if (count[i] < 2 || Math.hypot(x - X[o], y - Y[o]) > 5) { head[i] = (head[i] + 1) % LEN; p = i * LEN + head[i]; if (count[i] < LEN) count[i]++; }
        X[p] = x; Y[p] = y;
      }
    };
    const draw = () => {
      const d = ctx.dpr, P = ctx.params, wide = W > H; c.setTransform(d, 0, 0, d, 0, 0); c.globalCompositeOperation = 'source-over'; c.fillStyle = bg; c.fillRect(0, 0, W, H);
      c.lineCap = 'round'; c.lineJoin = 'round'; const L = Math.max(5, Math.round(LEN * P.length));
      for (let h = 0; h < 3; h++) for (let k = 0; k < TIERS; k++) {
        c.beginPath();
        for (let i = 0; i < n; i++) {
          if ((hue[i] < 0.6 ? 0 : hue[i] < 0.95 ? 1 : 2) !== h) continue;
          const m = Math.min(count[i], L), a = Math.floor(m * k / TIERS), b = Math.floor(m * (k + 1) / TIERS); if (b <= a) continue;
          const o = i * LEN, at = (j) => o + (head[i] - (count[i] - 1) + (count[i] - m) + j + LEN * 2) % LEN;
          let p = at(a); c.moveTo(X[p], Y[p]); for (let j = a + 1; j <= Math.min(b, m - 1); j++) { p = at(j); c.lineTo(X[p], Y[p]); }
        }
        const f = (k + 1) / TIERS; c.strokeStyle = css(ink[h], f * f * (h === 2 ? 0.95 : 0.7)); c.lineWidth = P.weight * (0.45 + 0.7 * f); c.stroke();
      }
      if (P.quiet) { const g = wide ? c.createLinearGradient(0, 0, W * 0.72, 0) : c.createLinearGradient(0, H, 0, H * 0.3); for (let i = 0; i <= 6; i++) { const t = i / 6; g.addColorStop(t, bg.replace('/ 1)', `/ ${P.quiet * 0.92 * (1 - t * t * (3 - 2 * t))})`)); } c.fillStyle = g; c.fillRect(0, 0, W, H); }
    };
    const fill = () => {
      const want = Math.round(Math.min(1800, W * H / 330) * ctx.params.density * (ctx.low ? 0.6 : 1)); if (want === n) return;
      n = want; X = new Float32Array(n * LEN); Y = new Float32Array(n * LEN); head = new Uint8Array(n); count = new Uint8Array(n); life = new Float32Array(n); hue = new Float32Array(n);
      for (let i = 0; i < n; i++) spawn(i);
      for (let i = 0; i < 260; i++) move(1 / 30, 8);
    };
    paint();
    return {
      resize(w, h) { W = w; H = h; fill(); },
      update() { paint(); fill(); },
      frame(t) { const dt = Math.min(0.05, t - (last ?? t)); last = t; if (dt > 0) move(dt, t); draw(); },
      destroy() { n = 0; },
    };
  },
});
