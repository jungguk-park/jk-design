import G from '@gyeol/core';
import { params } from './item.json';
G.behavior('drag-throw', {
  params,
  mount(el, o) {
    const area = el.parentElement, ac = new AbortController(), on = (t, f) => el.addEventListener(t, f, { signal: ac.signal });
    area.classList.add('gy-throw-area'); el.classList.add('gy-throw'); el.dataset.axis = o.axis;
    const hadTab = el.hasAttribute('tabindex'); if (!hadTab && el.tabIndex < 0) el.tabIndex = 0;
    let x = 0, y = 0, vx = 0, vy = 0, lean = 0, raf = 0, last = 0, held = null, trail = [], moved = 0;
    const useX = o.axis !== 'y', useY = o.axis !== 'x';
    const lim = () => ({ l: -el.offsetLeft, r: area.clientWidth - el.offsetLeft - el.offsetWidth, t: -el.offsetTop, b: area.clientHeight - el.offsetTop - el.offsetHeight });
    const draw = () => { el.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`; el.style.transform = `rotate(${lean.toFixed(2)}deg)`; };
    const rest = () => { raf = 0; el.dispatchEvent(new CustomEvent('gy-drop', { bubbles: true, detail: { x, y } })); };
    const step = (now) => {
      const dt = Math.min(0.032, (now - last) / 1000 || 0.016); last = now;
      if (!held) {
        const b = lim(), k = Math.exp(-o.friction * dt); vx *= k; vy *= k; x += vx * dt; y += vy * dt;
        if (x < b.l) { x = b.l; vx = Math.abs(vx) * o.bounce; } else if (x > b.r) { x = b.r; vx = -Math.abs(vx) * o.bounce; }
        if (y < b.t) { y = b.t; vy = Math.abs(vy) * o.bounce; } else if (y > b.b) { y = b.b; vy = -Math.abs(vy) * o.bounce; }
      }
      const want = held ? G.clamp(vx / 90, -14, 14) : 0; lean += (want - lean) * Math.min(1, dt * 9); if (held) { vx *= 0.86; vy *= 0.86; }
      draw();
      if (held || Math.hypot(vx, vy) > 6 || Math.abs(lean) > 0.05) raf = requestAnimationFrame(step); else { lean = 0; draw(); rest(); }
    };
    const go = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } };
    on('pointerdown', (e) => { if (e.button) return; held = { px: e.clientX - x, py: e.clientY - y }; trail = [[e.clientX, e.clientY, e.timeStamp]]; moved = 0; vx = vy = 0; el.setPointerCapture(e.pointerId); el.style.zIndex = 1 + Math.max(0, ...[...area.children].map((c) => +c.style.zIndex || 0)); el.classList.add('is-held'); if (!G.reduced) go(); });
    on('pointermove', (e) => {
      if (!held) return; const b = lim(), soft = (v, a, z) => (v < a ? a + (v - a) * 0.3 : v > z ? z + (v - z) * 0.3 : v);
      if (useX) x = soft(e.clientX - held.px, b.l, b.r); if (useY) y = soft(e.clientY - held.py, b.t, b.b);
      trail.push([e.clientX, e.clientY, e.timeStamp]); while (trail.length > 2 && e.timeStamp - trail[0][2] > 90) trail.shift();
      const f = trail[0], dt = Math.max(8, e.timeStamp - f[2]) / 1000; vx = useX ? (e.clientX - f[0]) / dt : 0; vy = useY ? (e.clientY - f[1]) / dt : 0; moved += Math.abs(e.movementX) + Math.abs(e.movementY);
      if (G.reduced) { vx = vy = 0; draw(); }
    });
    const up = (e) => { if (!held) return; held = null; el.classList.remove('is-held'); if (e.timeStamp - trail[trail.length - 1][2] > 80) vx = vy = 0; const s = Math.hypot(vx, vy); if (s > 3200) { vx *= 3200 / s; vy *= 3200 / s; } if (G.reduced) { const b = lim(); x = G.clamp(x, b.l, b.r); y = G.clamp(y, b.t, b.b); draw(); rest(); } else go(); };
    on('pointerup', up); on('pointercancel', up); on('dragstart', (e) => e.preventDefault());
    el.addEventListener('click', (e) => { if (moved > 6) { e.preventDefault(); e.stopPropagation(); } moved = 0; }, { capture: true, signal: ac.signal });
    on('keydown', (e) => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d || e.target !== el || (d[0] && !useX) || (d[1] && !useY)) return;
      e.preventDefault(); const k = e.shiftKey ? 80 : 20, b = lim(); x = G.clamp(x + d[0] * k, b.l, b.r); y = G.clamp(y + d[1] * k, b.t, b.b); vx = vy = 0; draw(); if (!raf) rest();
    });
    const ro = new ResizeObserver(() => { if (held || (!x && !y)) return; const b = lim(); x = G.clamp(x, Math.min(b.l, 0), Math.max(b.r, 0)); y = G.clamp(y, Math.min(b.t, 0), Math.max(b.b, 0)); draw(); }); ro.observe(area);
    return () => { ac.abort(); ro.disconnect(); cancelAnimationFrame(raf); el.style.translate = el.style.transform = el.style.zIndex = ''; el.classList.remove('gy-throw', 'is-held'); if (!hadTab) el.removeAttribute('tabindex'); delete el.dataset.axis; };
  },
});
