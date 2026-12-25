import G from '@gyeol/core';
import { scene, Mesh, Group, Shape, Path, Vector2, Vector3, ExtrudeGeometry, MeshPhysicalMaterial, Color } from '@gyeol/three';
import { params } from './item.json';
import { SAFE, daylight, drag, fit, ground, neutral, wall } from '../_kit.js';
const PX = 256, PAD = 40;
/* walk the 50% alpha line around the glyph. Interpolated, so the outline is smooth below one pixel. */
const trace = (d, W, H) => {
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : d[(y * W + x) * 4 + 3] / 255), next = new Map(), key = (x, y, v) => (y * W + x) * 2 + v;
  const pt = (k) => { const v = k & 1, i = k >> 1, x = i % W, y = (i / W) | 0, a = at(x, y), b = v ? at(x, y + 1) : at(x + 1, y), t = (0.5 - a) / (b - a); return v ? [x, y + t] : [x + t, y]; };
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
    const c = (at(x, y) > 0.5 ? 8 : 0) | (at(x + 1, y) > 0.5 ? 4 : 0) | (at(x + 1, y + 1) > 0.5 ? 2 : 0) | (at(x, y + 1) > 0.5 ? 1 : 0); if (!c || c === 15) continue;
    const T = key(x, y, 0), R = key(x + 1, y, 1), B = key(x, y + 1, 0), L = key(x, y, 1), add = (a, b) => next.set(a, b);
    ({ 1: () => add(L, B), 2: () => add(B, R), 3: () => add(L, R), 4: () => add(R, T), 5: () => { add(L, T); add(R, B); }, 6: () => add(B, T), 7: () => add(L, T), 8: () => add(T, L), 9: () => add(T, B), 10: () => { add(T, R); add(B, L); }, 11: () => add(T, R), 12: () => add(R, L), 13: () => add(R, B), 14: () => add(B, L) })[c]();
  }
  const loops = []; while (next.size) { const s = next.keys().next().value, l = []; let k = s; while (next.has(k)) { l.push(pt(k)); const n = next.get(k); next.delete(k); k = n; } if (l.length > 8) loops.push(l); } return loops;
};
/* keep only the points that matter (Douglas-Peucker) */
const thin = (p, eps) => { const keep = new Uint8Array(p.length), run = (a, b) => { const [x, y] = p[a], [u, v] = p[b], L = Math.hypot(u - x, v - y) || 1; let m = 0, k = 0; for (let i = a + 1; i < b; i++) { const d = Math.abs((p[i][0] - x) * (v - y) - (p[i][1] - y) * (u - x)) / L; if (d > m) { m = d; k = i; } } if (m > eps) { keep[k] = 1; run(a, k); run(k, b); } }; let far = 0, m = 0; p.forEach((q, i) => { const d = Math.hypot(q[0] - p[0][0], q[1] - p[0][1]); if (d > m) { m = d; far = i; } }); keep[0] = keep[far] = 1; run(0, far); run(far, p.length - 1); return p.filter((_, i) => keep[i]); };
/* the traced outline cuts each corner with a tiny edge, shorter than the bevel, which would turn inside out. Meet the two neighbours instead. */
const square = (p) => {
  for (let i = 0; i < p.length && p.length > 4; i++) {
    const n = p.length, a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], d = p[(i + 2) % n]; if (Math.hypot(c[0] - b[0], c[1] - b[1]) > 5) continue;
    const m = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2], ux = b[0] - a[0], uy = b[1] - a[1], vx = d[0] - c[0], vy = d[1] - c[1], k = ux * vy - uy * vx, t = k ? ((c[0] - a[0]) * vy - (c[1] - a[1]) * vx) / k : 0, x = [a[0] + ux * t, a[1] + uy * t];
    p[i] = k && Math.hypot(x[0] - m[0], x[1] - m[1]) < 6 ? x : m; p.splice((i + 1) % n, 1); i--;
  }
  return p;
};
const area = (p) => p.reduce((s, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - u * y; }, 0) / 2;
const inside = ([x, y], p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
/* flat faces stay perfectly flat, bevels and curves are smoothed */
const shade = (g) => {
  const p = g.attributes.position.array, n = g.attributes.normal.array, face = [], at = new Map(), F = p.length / 9;
  for (let f = 0; f < F; f++) { const i = f * 9, a = p[i + 3] - p[i], b = p[i + 4] - p[i + 1], c = p[i + 5] - p[i + 2], d = p[i + 6] - p[i], e = p[i + 7] - p[i + 1], h = p[i + 8] - p[i + 2], x = b * h - c * e, y = c * d - a * h, z = a * e - b * d, L = Math.hypot(x, y, z) || 1; face.push([x / L, y / L, z / L, L]); for (let k = 0; k < 3; k++) { const q = `${Math.round(p[i + k * 3] * 4e3)},${Math.round(p[i + k * 3 + 1] * 4e3)},${Math.round(p[i + k * 3 + 2] * 4e3)}`; (at.get(q) || at.set(q, []).get(q)).push(f * 3 + k); } }
  for (const l of at.values()) for (const v of l) { const f = face[(v / 3) | 0]; let x = 0, y = 0, z = 0; if (Math.abs(f[2]) > 0.999) [x, y, z] = f; else for (const w of l) { const q = face[(w / 3) | 0]; if (q[0] * f[0] + q[1] * f[1] + q[2] * f[2] > 0.8) { x += q[0] * q[3]; y += q[1] * q[3]; z += q[2] * q[3]; } } const L = Math.hypot(x, y, z) || 1; n[v * 3] = x / L; n[v * 3 + 1] = y / L; n[v * 3 + 2] = z / L; }
  return g;
};
const glyph = (ch, font, depth, bevel) => {
  const c = G.h('canvas'), x = c.getContext('2d', { willReadFrequently: true }); x.font = font; const w = Math.ceil(x.measureText(ch).width) + PAD * 2, h = Math.round(PX * 1.5); c.width = w; c.height = h; x.font = font; x.textBaseline = 'alphabetic'; x.fillText(ch, PAD, PX * 1.12);
  const loops = trace(x.getImageData(0, 0, w, h).data, w, h).map((l) => square(thin(l, 0.32))).filter((l) => l.length > 2); if (!loops.length) return null;
  const big = Math.sign(area(loops.reduce((a, b) => (Math.abs(area(b)) > Math.abs(area(a)) ? b : a)))), v = ([a, b]) => new Vector2((a - PAD) / PX, (PX * 1.12 - b) / PX), outer = loops.filter((l) => Math.sign(area(l)) === big).map((l) => ({ l, s: new Shape(l.map(v)) }));
  for (const o of loops.filter((l) => Math.sign(area(l)) !== big)) { const home = outer.filter((q) => inside(o[0], q.l)).sort((a, b) => Math.abs(area(a.l)) - Math.abs(area(b.l)))[0]; if (home) home.s.holes.push(new Path(o.map(v))); }
  const g = new ExtrudeGeometry(outer.map((q) => q.s), { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelOffset: -bevel * 0.55, bevelThickness: bevel, bevelSegments: 3, steps: 1 }); g.translate(0, 0, -depth / 2); return shade(g);
};
G.fx('type-3d', {
  params,
  fallback: (host, p) => G.h('p', { class: 'gy-fx-words' }, p.text.split('|').flatMap((x, i) => (i ? [G.h('br'), x] : [x]))),
  setup: scene(async (api) => {
    const { root, scene: sc, camera, ctx, fxColors } = api; neutral(api, 1);
    const li = daylight(api, { pos: [-3, 5, 6], size: 4, key: 2.6, fill: 0.8, radius: 5, map: 2048, far: 18 }), floor = ground(sc, 0, { opacity: 0.3 });
    const mat = new MeshPhysicalMaterial(), grip = drag(ctx, { lo: -0.2, hi: 0.35 }), all = new Group(); root.add(all); mat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>' + SAFE); };
    const lap = wall(); let chars = [], key, job = 0, W = 1, H = 1, age = 0;
    const build = async () => {
      const p = ctx.params, k = [p.text, p.depth, p.bevel, p.font, p.weight, getComputedStyle(ctx.host).getPropertyValue('--gy-font-display')].join(); if (k === key) return; key = k; const id = ++job;
      const fam = getComputedStyle(ctx.host).getPropertyValue(p.font === 'serif' ? '--gy-font-serif' : '--gy-font-display'), font = `${p.weight} ${PX}px ${fam}`; if (p.font === 'serif' && !document.querySelector('link[href$="fonts/hahmlet.css"]')) await new Promise((r) => document.head.append(G.h('link', { rel: 'stylesheet', href: G.base + 'fonts/hahmlet.css', onload: r, onerror: r })));
      await document.fonts.load(font, p.text).catch(() => {}); if (id !== job) return;
      chars.forEach((c) => { c.m.removeFromParent(); c.m.geometry.dispose(); }); chars = []; const lines = p.text.split('|'), m = G.h('canvas').getContext('2d'); m.font = font; W = 0; let n = 0;
      lines.forEach((l, r) => { const row = []; let x = 0; for (const { segment: ch } of new Intl.Segmenter('ko', { granularity: 'grapheme' }).segment(l)) { const w = m.measureText(ch).width / PX, g = ch.trim() && glyph(ch, font, p.depth, p.bevel); if (g) { g.computeBoundingBox(); const cx = (g.boundingBox.min.x + g.boundingBox.max.x) / 2; g.translate(-cx, 0, 0); const q = new Mesh(g, mat); q.castShadow = q.receiveShadow = true; all.add(q); row.push({ m: q, x: x + cx, y: 0, i: n++ }); } x += w * 0.985; } W = Math.max(W, x); row.forEach((c) => { c.x -= x / 2; c.y = (lines.length - 1 - r) * 1.06; chars.push(c); }); });
      const low = Math.min(...chars.map((c) => c.y + c.m.geometry.boundingBox.min.y)), top = Math.max(...chars.map((c) => c.y + c.m.geometry.boundingBox.max.y)); H = top - low; chars.forEach((c) => { c.y -= low; }); age = 0; size(); ctx.redraw();
    };
    const size = () => { if (!camera.aspect) return; camera.position.z = fit(camera, W / 2 + 0.35, H / 2 + 0.34) + ctx.params.depth; };
    const update = () => { const p = ctx.params, c = fxColors(), w = new Color('#fff'); mat.color.copy(api.col(p.tint)); mat.metalness = p.finish === 'metal' ? 1 : 0; mat.roughness = { lacquer: 0.3, metal: 0.2, matte: 0.86 }[p.finish]; mat.clearcoat = p.finish === 'lacquer' ? 1 : 0; mat.clearcoatRoughness = 0.07; mat.envMapIntensity = p.finish === 'metal' ? 1.5 : 0.8; li.sun.intensity = ctx.dark ? 2.3 : 2.5; li.sky.intensity = ctx.dark ? 0.4 : 0.9; floor.material.color.copy(ctx.dark ? new Color('#000') : c[1].clone().multiplyScalar(0.3)); floor.material.opacity = ctx.dark ? 0.5 : 0.28; return build(); };
    await update(); const spring = (x) => 1 - Math.exp(-5.2 * x) * Math.cos(x * 7.5);
    return {
      update, resize: size,
      frame(t, dt) {
        age += lap(); grip.step(dt); all.rotation.y = grip.yaw - 0.16 + (ctx.pointer.x - 0.5) * 0.35 + Math.sin(t * 0.35) * 0.07; camera.position.y = H * 0.62 + 0.25 + grip.pitch * 2 - (ctx.pointer.y - 0.5) * 0.5; camera.lookAt(0, H * 0.46, 0);
        const px = (ctx.pointer.x - 0.5) * 2 * (W / 2 + 0.4); for (const c of chars) { const a = G.reduced ? 1 : spring(Math.max(0, age * 1.25 - c.i * 0.11)), near = Math.exp(-((c.x - px) ** 2) * 1.6) * ctx.pointer.over; c.m.position.set(c.x, c.y + near * 0.07 + (1 - a) * 0.35, near * 0.14 + (1 - a) * -1.4); c.m.rotation.set((1 - a) * 0.5, Math.sin(t * 0.8 + c.i * 0.9) * 0.07 + (px - c.x) * near * 0.35, 0); }
      },
      destroy() { job++; grip.dispose(); li.dispose(); },
    };
  }, { env: true, fov: 24 }),
});
