/* Shared by the scene items. Not an item itself: only the parts an item imports are bundled into it. */
import G from '@gyeol/core';
import './_three-names.js';
export * from './_base.js';
import { CanvasTexture, DirectionalLight, HemisphereLight, Mesh, MeshBasicMaterial, NeutralToneMapping, PCFShadowMap, PlaneGeometry, ShadowMaterial, Vector3 } from '@gyeol/three';

/* same idea on the CPU, for geometry built once */
const grad = (x, y, z, a, b, c) => { let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791); h ^= h >>> 13; h = Math.imul(h, 1274126177); h ^= h >>> 16; return ((h & 1023) / 511.5 - 1) * a + ((h >>> 10 & 1023) / 511.5 - 1) * b + ((h >>> 20 & 1023) / 511.5 - 1) * c; };
export const noise = (x, y, z = 0) => {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, h = z - k, q = (t) => t * t * t * (t * (t * 6 - 15) + 10), u = q(f), v = q(g), w = q(h), m = G.lerp;
  const L = (dz) => m(m(grad(i, j, k + dz, f, g, h - dz), grad(i + 1, j, k + dz, f - 1, g, h - dz), u), m(grad(i, j + 1, k + dz, f, g - 1, h - dz), grad(i + 1, j + 1, k + dz, f - 1, g - 1, h - dz), u), v);
  return m(L(0), L(1), w);
};
/* G.rand mixes its own state and repeats after a few thousand draws, which shows in large point sets */
export const rng = (seed) => { let s = seed | 0; return () => { s = s + 0x9e3779b9 | 0; let h = Math.imul(s ^ s >>> 16, 0x21f0aaad); h = Math.imul(h ^ h >>> 15, 0x735a2d97); return ((h ^ h >>> 15) >>> 0) / 4294967296; }; };
export const smooth = (a, b, x) => { const t = G.clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/* theme colours survive this tone curve much better than ACES */
export const neutral = ({ renderer }, exposure = 1) => { renderer.toneMapping = NeutralToneMapping; renderer.toneMappingExposure = exposure; };

/* camera distance that keeps a box of half-size hw x hh in frame at any aspect ratio */
export const fit = (camera, hw, hh) => { const t = Math.tan(camera.fov * Math.PI / 360); return Math.max(hh / t, hw / (t * camera.aspect)); };

/* one soft-shadowed key light plus sky fill */
export const daylight = ({ renderer, scene, ctx }, { pos = [4, 7, 5], size = 5, key = 2.6, fill = 0.9, radius = 5, map = 2048, far = 40 } = {}) => {
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  const sun = new DirectionalLight('#fff', key), sky = new HemisphereLight('#fff', '#888', fill), c = sun.shadow.camera;
  sun.position.set(...pos); sun.castShadow = true; sun.shadow.mapSize.setScalar(ctx.low ? map / 2 : map); sun.shadow.radius = radius; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.025;
  c.left = c.bottom = -size; c.right = c.top = size; c.near = 0.5; c.far = far;
  scene.add(sun, sun.target, sky);
  return { sun, sky, dispose: () => sun.dispose() };
};
/* invisible ground that only shows shadow */
export const ground = (scene, y, { size = 40, opacity = 0.28, color } = {}) => { const m = new Mesh(new PlaneGeometry(size, size), new ShadowMaterial({ opacity, transparent: true })); if (color) m.material.color.copy(color); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; scene.add(m); return m; };
/* the darkest part of contact, where a shadow map is too thin */
export const blob = (scene, y, w, d, opacity = 0.4) => {
  const c = G.h('canvas', { width: 128, height: 128 }), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 4, 64, 64, 64);
  for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, `rgba(0,0,0,${Math.pow(1 - i / 8, 2.2)})`); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const m = new Mesh(new PlaneGeometry(w, d), new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: true, opacity, depthWrite: false, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = -1; scene.add(m); return m;
};

/* how far the host (or the tall section around it) has scrolled through the screen, 0..1 */
export const scrolled = (ctx, cb) => { const el = ctx.host.closest('[data-scene-track]') || ctx.host, sticky = el !== ctx.host; return G.progress(el, (p) => { cb(p); ctx.redraw(); }, sticky ? { from: 0, to: 1 } : {}); };

/* keep HTML labels glued to 3D points. Items: {el, p: Vector3, show?: 0..1, pad?: px around the point, left?: prefer the left side}. Labels stay real, readable DOM. */
const v = new Vector3();
export const pins = (ctx, camera, items, { gap = 6, dy = 0 } = {}) => {
  items.forEach((i) => { i.a = -1; i.oy = 0; });
  return {
    items,
    measure() { items.forEach((i) => { i.w = i.el.offsetWidth; i.h = i.el.offsetHeight; }); },
    place(dt = 0) {
      const W = ctx.width, H = ctx.height, placed = [], k = dt > 0 && !G.reduced ? 1 - Math.exp(-dt * 10) : 1;
      for (const i of items) { v.copy(i.p).project(camera); i.x = (v.x * 0.5 + 0.5) * W; i.y = (0.5 - v.y * 0.5) * H + dy; i.z = v.z; i.vis = v.z < 1 ? i.show ?? 1 : 0; }
      for (const i of [...items].sort((a, b) => a.z - b.z)) {
        const g = gap + (i.pad || 0), right = i.x + g, left = i.x - g - i.w, want = i.left ? left < 4 ? 0 : 1 : right + i.w > W - 4 ? 1 : 0; i.s = i.s === undefined || !('left' in i) ? want : i.s + (want - i.s) * k;
        let x = G.clamp(G.lerp(right, left, i.s), 4, Math.max(4, W - i.w - 4)), y = i.y - i.h / 2, tries = 0;
        if (i.vis > 0.05) { for (; tries < 6; tries++) { const hit = placed.find((q) => x < q.x + q.w && x + i.w > q.x && y < q.y + q.h && y + i.h > q.y); if (!hit) break; y = y + i.h / 2 < hit.y + hit.h / 2 ? hit.y - i.h - 1 : hit.y + hit.h + 1; } }
        y = G.clamp(y, 2, Math.max(2, H - i.h - 2)); if (i.vis > 0.05 && tries < 6) placed.push({ x, y, w: i.w, h: i.h });
        i.oy += (y - i.y - i.oy) * k; i.ox = x;
        const a = tries < 6 ? i.vis : 0; i.a = i.a < 0 ? a : i.a + (a - i.a) * k;
        i.el.style.transform = `translate(${x.toFixed(1)}px,${(i.y + i.oy).toFixed(1)}px)`; i.el.style.opacity = i.a.toFixed(2); i.el.style.pointerEvents = i.a < 0.3 ? 'none' : '';
      }
    },
    clear() { items.forEach((i) => { i.el.style.transform = i.el.style.opacity = i.el.style.pointerEvents = ''; }); },
  };
};
/* seconds since the last call by the clock on the wall. The host caps dt, which would stretch a one-off entrance on a slow device */
export const wall = () => { let last = 0; return () => { const now = performance.now(), d = last ? Math.min(0.5, (now - last) / 1000) : 0; last = now; return d; }; };
export const dropUniforms = (m) => { for (const k in m.uniforms) { const x = m.uniforms[k].value; if (x && x.isTexture) x.dispose(); } };
/* smooth surfaces turn past the viewer inside edge pixels and go black there; tilt those normals back */
export const SAFE = '\n{vec3 kv=normalize(vViewPosition);float kd=dot(normal,kv);if(kd<.06)normal=normalize(normal+kv*(.06-kd));}\n#ifdef USE_CLEARCOAT\nnonPerturbedNormal=normal;\n#endif\n';
export const css = (c) => `rgb(${c.map((x) => Math.round(x * 255)).join()})`;
