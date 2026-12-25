import G from '@gyeol/core';
import { scene, Group, PlaneGeometry } from '@gyeol/three';
import { params } from './item.json';
import { drag, fit } from '../_kit.js';
import { cover, guard, panel, photos, uncover } from '../_panels.js';
const TAU = Math.PI * 2, H = 1.5;
G.fx('ring-gallery', {
  params,
  setup: scene(async ({ root, camera, ctx, renderer, fxColors }) => {
    const W = H * ctx.params.ratio, shared = { bend: { value: 0 }, dark: { value: 0 }, fog: { value: null }, back: { value: null } }, pics = await photos(ctx, renderer), geo = new PlaneGeometry(W, H, 24, 1);
    const wheel = new Group(), n = pics.length, ac = new AbortController(), sig = { signal: ac.signal }; root.add(wheel);
    const grip = drag(ctx, { lo: 0, hi: 0, gain: 0.0052, key: 0 }); guard(ctx, grip, ac.signal); let focus = -1, near = 6, inside, list = [], N, step, R;
    /* from inside, the pictures repeat until they surround the visitor */
    const make = () => { list.forEach((p) => { p.mesh.removeFromParent(); p.mesh.material.dispose(); }); const copies = inside ? Math.max(1, Math.ceil(20 / (n * (W + 0.14)))) : 1; N = n * copies; step = TAU / N; R = Math.max(1.35, N * (W + 0.14) / TAU); list = Array.from({ length: N }, (_, i) => panel(pics[i % n], geo, { w: W, h: H, shared })); list.forEach((p) => wheel.add(p.mesh)); };
    const front = () => Math.round((((inside ? 1 : -1) * grip.toYaw / step) % N + N) % N) % N;
    const goTo = (i) => { const now = grip.toYaw, want = (inside ? 1 : -1) * i * step; grip.toYaw = now + ((want - now + Math.PI) % TAU + TAU) % TAU - Math.PI; grip.v = 0; if (G.reduced) grip.yaw = grip.toYaw; ctx.redraw(); };
    pics.forEach((p, i) => p.el.addEventListener('focusin', () => { focus = i; if (p.el.matches(':focus-visible')) goTo(i + n * Math.round((front() - i) / n)); }, sig));
    ctx.host.addEventListener('focusout', () => { focus = -1; }, sig);
    ctx.host.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const to = front() + d; if (focus >= 0) { const at = grip.toYaw; pics[(to + N) % n].el.focus({ preventScroll: true }); grip.toYaw = at; } goTo(to); }, sig);
    const size = () => { if (!camera.aspect) return; const t = Math.tan(camera.fov * Math.PI / 360); if (inside) { near = R - fit(camera, W * 0.55, H * 0.76); } else near = R + Math.max(fit(camera, W * 0.62, H * 0.86), Math.min(fit(camera, R * 1.02, 0) - R * 0.55, H * 1.12 / t)); };
    const update = () => { const c = fxColors(), p = ctx.params; if (inside !== (p.view === 'inside')) { inside = p.view === 'inside'; make(); } camera.fov = inside ? 52 : 34; camera.updateProjectionMatrix(); shared.bend.value = R; shared.dark.value = ctx.dark ? 1 : 0; shared.fog.value = c.bg; shared.back.value = c.bg.clone().lerp(c[1], 0.35); size(); };
    update();
    return {
      update, resize: size,
      frame(t, dt) {
        const p = ctx.params, busy = grip.held || focus >= 0 || ctx.pointer.over > 0.3; grip.step(dt);
        if (!busy && grip.idle > 1.5 && !G.reduced) { if (p.spin) grip.toYaw -= dt * p.spin; else goTo(front()); }
        wheel.rotation.y = grip.yaw; const x = ctx.pointer.x - 0.5, y = ctx.pointer.y - 0.5, lean = p.tilt + y * 0.12;
        if (inside) { camera.position.set(0, 0, -near); camera.lookAt(x * 0.5, -0.12 - y * 0.2, -R); } else { camera.position.set(x * 0.5, Math.sin(lean) * near, Math.cos(lean) * near); camera.lookAt(0, -0.16, R * 0.35); }
        camera.updateMatrixWorld();
        list.forEach((q, i) => {
          const a = i * step * (inside ? -1 : 1), m = q.mesh; m.position.set(Math.sin(a) * R, 0, Math.cos(a) * R); m.rotation.y = a; if (inside) { m.position.set(-Math.sin(-a) * R, 0, -Math.cos(a) * R); m.rotation.y = -a; }
          const f = Math.cos(a + grip.yaw) * 0.5 + 0.5; m.updateWorldMatrix(true, false);
          q.u.dim.value = inside ? (1 - f) * 0.4 : Math.pow(1 - f, 1.4) * 0.72; q.u.far.value = inside ? 0 : (1 - f) * 0.7; q.u.shine.value = Math.min(1, Math.abs(grip.v) + 0.4); q.u.lit.value += ((focus === i % n ? 1 : 0) - q.u.lit.value) * 0.2; m.renderOrder = Math.round(f * 100);
          q.f = f;
        });
        for (let i = 0; i < n; i++) { let q = list[i]; for (let j = i + n; j < N; j += n) if (list[j].f > q.f) q = list[j]; cover(ctx, camera, q, W, H, inside ? 1 - (1 - q.f) * 4 : q.f, R); }
      },
      destroy() { ac.abort(); grip.dispose(); uncover(pics); },
    };
  }, { fov: 34, tone: false }),
});
