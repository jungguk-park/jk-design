import G from '@gyeol/core';
import { d3 } from '@gyeol/chart';
import { attr, before, ground, num, pairs, state } from '../_kit.js';
import { params } from './item.json';
G.chart('realtime', {
  params, height: (W) => Math.round(G.clamp(W * 0.34, 200, 300)),
  render(c) {
    ground(c);
    const P = c.params, el = c.el, one = typeof c.data[0] !== 'object' || c.data[0] === null, keys = one ? [attr(c, 'name', '값')] : Object.keys(c.data[0]).filter((k) => c.data.some((d) => d && typeof d[k] === 'number')).slice(0, 3), st = state(c), lim = pairs(attr(c, 'limit')).map(([t, v]) => ({ t, v: +v })), take = (d) => (d == null ? keys.map(() => null) : typeof d === 'object' ? keys.map((k) => num(d[k])) : [num(d)]), now0 = performance.now(), gap0 = P.simulate || (P.span * 1000) / 60;
    /* new rows start over; a resize or theme change keeps what has streamed in */
    const src = JSON.stringify(c.data); if (st.src !== src) { st.src = src; st.buf = st.mean = st.sd = null; }
    st.buf ||= c.data.map((d, i) => ({ t: now0 - (c.data.length - 1 - i) * gap0, v: take(d) })); st.play ??= true;
    const cv = G.h('canvas', { role: 'img', 'aria-label': c.svg.getAttribute('aria-label'), style: `width:100%;height:${c.H}px;display:block` }), g = cv.getContext('2d'), out = keys.map((k, j) => G.h('span', { class: 'gy-chart-key' }, G.h('i', { class: 'is-line', style: `--k:${c.color(j)}` }), k + ' ', G.h('strong', { style: 'color:var(--gy-text);font-variant-numeric:tabular-nums;min-width:3.5em' }))), btn = G.h('button', { type: 'button', onclick: () => { st.play = !st.play; st.play ? (st.buf.forEach((b) => (b.t += performance.now() - st.stop)), loop()) : (st.stop = performance.now()); sync(); } });
    const sync = () => { btn.setAttribute('aria-label', st.play ? '갱신 멈춤' : '갱신 다시 시작'); btn.innerHTML = G.svg(st.play ? 'pause' : 'play'); }, label = () => out.forEach((o, j) => (o.querySelector('strong').textContent = c.val(st.buf[st.buf.length - 1].v[j] ?? '–'))); sync(); label();
    before(c, G.h('div', { class: 'gy-ch-ctl', style: 'flex-wrap:wrap;gap:.4rem 1.1rem' }, G.h('span', { style: 'display:flex;flex-wrap:wrap;gap:.3rem 1.2rem;flex:1' }, out), btn)); c.svg.replaceWith(cv);
    let col, font, raf = 0, seen = true, lo = null, hi; const css = (n, a = 1) => { const q = G.color(cv.parentNode, n); return `rgba(${q.slice(0, 3).map((v) => Math.round(v * 255))},${a})`; };
    const theme = () => { col = { s: keys.map((_, j) => ({ a: css(c.color(j)), m: css(c.color(j), 0.24), z: css(c.color(j), 0) })), grid: css('text', 0.11), text: css('text-3'), ink: css('text-2'), ground: css('--ground') }; font = `12px ${getComputedStyle(el).fontFamily}`; };
    const paint = () => {
      const dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = c.H; if (!W) return; if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); } g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      const B = st.buf, last = B[B.length - 1], prev = B[B.length - 2], lag = !G.reduced && prev ? Math.min(3000, last.t - prev.t) : 0, now = G.reduced ? last.t : (st.play ? performance.now() : st.stop) - lag, ms = P.span * 1000, all = B.filter((b) => b.t > now - ms * 1.05).flatMap((b) => b.v).concat(lim.map((l) => l.v)).filter((v) => v != null), a = P.min === P.max ? d3.min(all) : P.min, b = P.min === P.max ? d3.max(all) : P.max, pad = P.min === P.max ? (b - a || 1) * 0.12 : 0;
      const tl = a >= 0 ? Math.max(0, a - pad) : a - pad, th = b + pad; if (lo == null || G.reduced) { lo = tl; hi = th; } else { lo += (tl - lo) * 0.06; hi += (th - hi) * 0.06; }
      const y = d3.scaleLinear([lo, hi], [H - 26, 10]), L = 0, R = W - 46, x = (t) => R - ((now - t) / ms) * (R - L); g.font = font; g.lineWidth = 1; g.textBaseline = 'middle';
      g.strokeStyle = col.grid; g.fillStyle = col.text; g.textAlign = 'right'; y.ticks(4).forEach((t) => { g.beginPath(); g.moveTo(L, y(t)); g.lineTo(R, y(t)); g.stroke(); g.fillText(c.fmt(t), W, y(t)); });
      g.textAlign = 'center'; const st0 = [5, 10, 15, 30, 60, 120, 300].find((q) => (R * q) / P.span > 70) || 600; for (let q = 0; q <= P.span; q += st0) { const px = R - (q / P.span) * (R - L); if (px > 18) g.fillText(q ? `${q}초 전` : '지금', px, H - 8); }
      lim.forEach((l) => { g.strokeStyle = col.ink; g.lineWidth = 1.5; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(L, y(l.v)); g.lineTo(R, y(l.v)); g.stroke(); g.setLineDash([]); g.textAlign = 'left'; g.fillStyle = col.ink; g.fillText(`${l.t} ${c.val(l.v)}`, L + 2, y(l.v) - 10); });
      keys.forEach((_, j) => {
        const pts = B.filter((b) => b.v[j] != null).map((b) => [x(b.t), y(b.v[j])]).filter((p, i, a) => p[0] > -60 || (a[i + 1] && a[i + 1][0] > -60)); if (!pts.length) return; let ey = pts[pts.length - 1][1]; for (let i = 1; i < pts.length; i++) if (pts[i][0] >= R) { const [a, b] = [pts[i - 1], pts[i]]; const u = (R - a[0]) / (b[0] - a[0] || 1); ey = a[1] + (b[1] - a[1]) * u; pts.length = i; break; } pts.push([R, ey]);
        const line = d3.line().context(g), fade = g.createLinearGradient(L, 0, L + 90, 0); fade.addColorStop(0, col.s[j].z); fade.addColorStop(1, col.s[j].a); g.save(); g.beginPath(); g.rect(L, 0, R - L, H); g.clip();
        if (keys.length === 1) { const wash = g.createLinearGradient(0, 10, 0, H - 26); wash.addColorStop(0, col.s[j].m); wash.addColorStop(1, col.s[j].z); g.fillStyle = wash; g.beginPath(); d3.area().context(g).y0(H - 26)(pts); g.fill(); }
        g.strokeStyle = fade; g.lineWidth = 2; g.lineJoin = 'round'; g.beginPath(); line(pts); g.stroke(); g.restore();
        if (!G.reduced && st.play) { const q = (performance.now() % 1600) / 1600; g.beginPath(); g.arc(R, ey, 5 + q * 11, 0, 7); g.globalAlpha = (1 - q) * 0.3; g.fillStyle = col.s[j].a; g.fill(); g.globalAlpha = 1; }
        g.beginPath(); g.arc(R, ey, 6.5, 0, 7); g.fillStyle = col.ground; g.fill(); g.beginPath(); g.arc(R, ey, 4.5, 0, 7); g.fillStyle = col.s[j].a; g.fill();
      });
      st.view = { now, ms, R };
    };
    const loop = () => { if (raf) return; const f = () => { paint(); raf = seen && st.play && !G.reduced ? requestAnimationFrame(f) : 0; }; raf = requestAnimationFrame(f); };
    /* el.push(72) or el.push({name: value}) */
    el.push = (d) => { const v = take(d); if (!st.play) return; const t = performance.now(); st.buf.push({ t, v }); while (st.buf.length > 2 && st.buf[1].t < t - P.span * 1300) st.buf.shift(); label(); if (G.reduced) paint(); };
    cv.addEventListener('pointermove', (e) => { const b = cv.getBoundingClientRect(), w = st.view; if (!w) return; const t = w.now - ((w.R - (e.clientX - b.left)) / w.R) * w.ms, k = d3.least(st.buf, (q) => Math.abs(q.t - t)); if (k) c.tip(e, `${Math.max(0, Math.round((w.now - k.t) / 1000))}초 전`, keys.map((q, j) => ({ color: c.color(j), label: q, value: k.v[j] ?? '값 없음' }))); }); cv.addEventListener('pointerleave', () => c.hideTip());
    theme(); paint(); loop(); const re = () => requestAnimationFrame(() => { if (!cv.isConnected) return; theme(); paint(); }); document.addEventListener('gy:theme', re); c.off(() => document.removeEventListener('gy:theme', re)); c.off(G.inView(cv, (on) => { seen = on; if (on) loop(); }, { both: true })); c.off(() => { seen = false; cancelAnimationFrame(raf); });
    if (P.simulate) { const id = setInterval(() => { if (!seen && st.buf.length > 5) return; const l = st.buf[st.buf.length - 1].v, h = st.buf.slice(0, 40), sim = l.map((q, j) => { const v = q ?? 0; const m = (st.mean ||= [])[j] ??= d3.mean(h, (b) => b.v[j]), sd = (st.sd ||= [])[j] ??= d3.deviation(h, (b) => b.v[j]) || 1; return Math.max(0, +(v + (m - v) * 0.18 + (Math.random() - 0.5) * sd * 1.7).toFixed(h.every((b) => Number.isInteger(b.v[j])) ? 0 : 1)); }); el.push(one ? sim[0] : Object.fromEntries(keys.map((k, j) => [k, sim[j]]))); }, P.simulate); c.off(() => clearInterval(id)); }
  },
});
