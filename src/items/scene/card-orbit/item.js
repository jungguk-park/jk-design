import G from '@gyeol/core';
import { scene, Mesh, PlaneGeometry, ShaderMaterial, Vector2 } from '@gyeol/three';
import { params } from './item.json';
import { drag, rng } from '../_kit.js';
import { cover, guard, panel, photos, uncover } from '../_panels.js';
const TAU = Math.PI * 2;
G.fx('card-orbit', {
  params,
  setup: scene(async ({ root, camera, ctx, renderer, fxColors }) => {
    const H = 1.5 / Math.max(1, ctx.params.ratio * 0.9), W = H * ctx.params.ratio, shared = { bend: { value: 0 }, dark: { value: 0 }, fog: { value: null }, back: { value: null } }, geo = new PlaneGeometry(W, H), list = (await photos(ctx, renderer)).map((p) => panel(p, geo, { w: W, h: H, radius: 0.06, shared })), n = list.length, r = rng(4), ac = new AbortController(), sig = { signal: ac.signal };
    const su = { size: { value: new Vector2(W, H) }, ink: { value: null } }, sg = new PlaneGeometry(W + 0.9, H + 0.9);
    list.forEach((p, i) => { root.add(p.mesh); const s = p.shade = new Mesh(sg, new ShaderMaterial({ uniforms: { ...su, k: { value: 0.3 } }, transparent: true, depthWrite: false, vertexShader: 'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec2 size;uniform vec3 ink;uniform float k;varying vec2 q;void main(){vec2 b=abs(q)-size*.5+.12;float d=length(max(b,0.))-.06;float a=smoothstep(.36,-.12,d);gl_FragColor=vec4(ink,a*a*k);\n#include <colorspace_fragment>\n}' })); root.add(s); Object.assign(p, { i, pull: 0, a: r() * 6, dy: (r() - 0.5) * 0.7, dr: 0.88 + r() * 0.24, z: (r() - 0.5) * 0.16 }); });
    const grip = drag(ctx, { lo: 0, hi: 0, gain: 0.005 }); guard(ctx, grip, ac.signal); let hot = -1, spin = 0, rx = 2, rz = 1.6, dist = 8, calm = 1, scale = 1;
    list.forEach((p, i) => { p.el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hot = i; ctx.redraw(); } }, sig); p.el.addEventListener('pointerleave', () => { if (hot === i && !p.el.contains(document.activeElement)) hot = -1; }, sig); p.el.addEventListener('focusin', () => { if (p.el.matches(':focus-visible')) { hot = i; ctx.redraw(); } }, sig); p.el.addEventListener('focusout', () => { if (hot === i) hot = -1; }, sig); });
    const size = () => { if (!camera.aspect) return; const t = Math.tan(camera.fov * Math.PI / 360), a = camera.aspect; dist = 7.4; const vh = t * dist, vw = vh * a; scale = ctx.params.size * Math.min(1.24, vw / 1.6); rx = Math.max(0.75, vw - W * 0.36 * scale); rx = Math.min(rx, 4.2); rz = 1.5 + rx * 0.35; };
    const update = () => { const c = fxColors(); shared.dark.value = ctx.dark ? 1 : 0; shared.fog.value = c.bg; shared.back.value = c.bg; su.ink.value = ctx.dark ? c.bg.clone().multiplyScalar(0.25) : c[1].clone().multiplyScalar(0.35); size(); };
    update();
    return {
      update, resize: size,
      frame(t, dt) {
        grip.step(dt); calm += ((hot >= 0 || grip.held ? 0 : 1) - calm) * (1 - Math.exp(-dt * 4)); if (!G.reduced) spin += dt * 0.11 * calm * ctx.params.speed;
        const x = ctx.pointer.x - 0.5, y = ctx.pointer.y - 0.5, tl = ctx.params.tilt, tall = camera.aspect < 1; camera.position.set(x * 0.9, 0.25 - y * 0.6, dist); camera.lookAt(0, 0.08, 0); camera.updateMatrixWorld();
        for (const p of list) {
          const a = p.i / n * TAU + spin - grip.yaw, s = Math.sin(a), c = Math.cos(a), want = hot === p.i ? 1 : 0; p.pull += (want - p.pull) * (G.reduced ? 1 : 1 - Math.exp(-dt * 6)); const k = p.pull * p.pull * (3 - 2 * p.pull), bob = Math.sin(t * 0.7 + p.a) * 0.07;
          const X = s * rx * p.dr, Z = c * rz - 0.7, Y = -s * tl * rx * 0.36 + p.dy * (tall ? 2 : 0.7) + bob + (tall ? -c * 0.55 : 0), m = p.mesh; m.position.set(G.lerp(X, X * 0.72, k), G.lerp(Y, Y * 0.4 + 0.12, k), G.lerp(Z, 1.35, k)); m.rotation.set(-bob * 0.6 + y * 0.2, G.lerp(s * 0.42, x * 0.35, k) + x * 0.15, G.lerp(p.z + s * 0.04, 0, k)); m.scale.setScalar(scale); m.updateMatrixWorld();
          p.shade.position.set(m.position.x + 0.09, m.position.y - 0.2, m.position.z - 0.16); p.shade.rotation.copy(m.rotation); p.shade.scale.setScalar(scale);
          const f = G.lerp(c * 0.5 + 0.5, 1, k), z = m.position.z; p.u.dim.value = Math.pow(1 - f, 1.6) * 0.78; p.u.far.value = Math.pow(1 - f, 1.2) * 1.5; p.u.shine.value = 0.4 + k * 0.4; p.shade.material.uniforms.k.value = (ctx.dark ? 0.75 : 0.36) * (0.25 + f * 0.75); m.renderOrder = Math.round(z * 100) * 2 + 1000; p.shade.renderOrder = m.renderOrder - 1;
          cover(ctx, camera, p, W, H, hot === p.i ? 1 : f * 0.9 - (f < 0.62 ? 0.3 : 0)); p.el.style.setProperty('--front', hot === p.i ? 1 : hot < 0 ? 0.72 + (f - 0.86) * 3 : 0);
        }
      },
      destroy() { ac.abort(); grip.dispose(); uncover(list); },
    };
  }, { fov: 32, tone: false }),
});
