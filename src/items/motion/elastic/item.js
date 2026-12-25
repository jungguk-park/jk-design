import G from '@gyeol/core';
import { params } from './item.json';
G.behavior('elastic', {
  params,
  mount(el, o) {
    if (G.reduced) return;
    const ac = new AbortController(), on = (t, f) => el.addEventListener(t, f, { signal: ac.signal });
    // volume is kept: what the height loses the width gains, less so on wide elements
    const s = G.spring((v) => { const w = el.offsetWidth || 1, h = el.offsetHeight; el.style.scale = v ? `${1 + v * 0.5 * Math.min(1, h / w + 0.35)} ${1 - v}` : ''; }, { stiffness: 420, damping: 13 });
    let down = false;
    const press = () => { down = true; s.set(o.strength); }, lift = () => { if (down) { down = false; s.set(0); } };
    on('pointerdown', (e) => { if (e.button) return; const r = el.getBoundingClientRect(); el.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% 100%`; press(); });
    for (const t of ['pointerup', 'pointercancel', 'pointerleave', 'keyup', 'blur']) on(t, lift);
    on('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') press(); });
    return () => { ac.abort(); s.stop(); el.style.scale = el.style.transformOrigin = ''; };
  },
});
