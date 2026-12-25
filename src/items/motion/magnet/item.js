import G from '@gyeol/core';
import { params } from './item.json';
G.behavior('magnet', {
  params,
  mount(el, o) {
    if (G.touch || G.reduced) return;
    const ac = new AbortController(); let x = 0, y = 0;
    const draw = () => { el.style.transform = x || y ? `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)` : ''; };
    const cfg = { stiffness: 150, damping: 13 }, sx = G.spring((v) => { x = v; draw(); }, cfg), sy = G.spring((v) => { y = v; draw(); }, cfg);
    document.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect(), l = r.left - x, t = r.top - y;
      const gapX = Math.max(l - e.clientX, 0, e.clientX - l - r.width), gapY = Math.max(t - e.clientY, 0, e.clientY - t - r.height);
      const pull = o.strength * G.clamp(1 - Math.hypot(gapX, gapY) / (o.radius || 1));
      sx.set((e.clientX - l - r.width / 2) * pull); sy.set((e.clientY - t - r.height / 2) * pull);
    }, { passive: true, signal: ac.signal });
    document.documentElement.addEventListener('pointerleave', () => { sx.set(0); sy.set(0); }, { signal: ac.signal });
    return () => { ac.abort(); sx.stop(); sy.stop(); el.style.transform = ''; };
  },
});
