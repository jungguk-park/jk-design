import G from '@gyeol/core';
import { params } from './item.json';
import { whileVisible } from '../_util.js';
let count = 0;
G.behavior('float', {
  params,
  mount(el, o) {
    // a few sines whose periods divide the loop: looks irregular, repeats without a seam
    const r = G.rand(97 + 31 * count++), p = Array.from({ length: 6 }, () => r() * Math.PI * 2), T = Math.PI * 2, N = 36, a = o.amount;
    const frames = Array.from({ length: N + 1 }, (_, i) => { const t = (i / N) * T; return { translate: `${(a * 0.45 * (Math.sin(t + p[0]) + 0.5 * Math.sin(2 * t + p[1]))).toFixed(2)}px ${(a * (0.75 * Math.sin(2 * t + p[2]) + 0.35 * Math.sin(3 * t + p[3]))).toFixed(2)}px`, transform: `rotate(${(o.rotate * (0.7 * Math.sin(t + p[4]) + 0.4 * Math.sin(2 * t + p[5]))).toFixed(3)}deg)` }; });
    let an = null, ease = null; const ac = new AbortController();
    const slow = (to) => { cancelAnimationFrame(ease); const tick = () => { if (!an) return; an.playbackRate += (to - an.playbackRate) * 0.12; if (Math.abs(to - an.playbackRate) > 0.01) ease = requestAnimationFrame(tick); else an.playbackRate = to; }; tick(); };
    el.addEventListener('pointerenter', () => slow(0), { signal: ac.signal }); el.addEventListener('pointerleave', () => slow(1), { signal: ac.signal });
    const off = whileVisible(el, () => { if (an) an.play(); else an = el.animate(frames, { duration: o.duration * 1000, iterations: Infinity }); }, () => { if (!an) return; if (G.reduced) { an.cancel(); an = null; } else an.pause(); });
    return () => { ac.abort(); off(); cancelAnimationFrame(ease); if (an) an.cancel(); };
  },
});
