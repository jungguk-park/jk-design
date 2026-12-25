import G from '@gyeol/core';
import { scene, InstancedMesh, SphereGeometry, PlaneGeometry, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Matrix4, Quaternion, Vector2, Vector3, Color, Raycaster, Plane } from '@gyeol/three';
import { params } from './item.json';
import { NOISE, SAFE, daylight, neutral, noise, rng } from '../_kit.js';
/* Small rigid-body solver. A stone is a flat ellipsoid for the eye and eight balls for collisions:
   one in the middle and seven around, which is enough to lie flat, lean and roll. */
const KINDS = 5, BALLS = 8, MU = 0.55, GRAV = 9.8;
class Stones {
  constructor(n, size, seed) {
    const r = rng(seed); this.n = n; this.s = []; this.wx = 3; this.wz = 1.9; this.calm = 0;
    for (let i = 0; i < n; i++) {
      const a = (0.3 + 0.34 * Math.pow(r(), 1.6)) * size, b = a * (0.68 + r() * 0.24), c = a * (0.36 + r() * 0.2), m = a * b * c, off = [[0, 0, 0, c * 0.98]];
      for (let k = 0; k < BALLS - 1; k++) { const g = k / (BALLS - 1) * Math.PI * 2, rr = c * 0.66; off.push([Math.cos(g) * (a - rr) * 0.98, 0, Math.sin(g) * (b - rr) * 0.98, rr]); }
      const an = r() * 6.28, q = new Quaternion(r() - 0.5, r(), r() - 0.5, r()).normalize();
      this.s.push({ a, b, c, im: 1 / m, ii: 1 / (0.25 * m * (a * a + b * b)), R: a, off, ball: off.map(() => [0, 0, 0]), p: [Math.cos(an) * r() * 1.5 * size, 1 + i * 0.33 * size, Math.sin(an) * r() * 0.9 * size], q, v: [0, -1, 0], w: [r() * 4 - 2, r() * 2 - 1, r() * 4 - 2], still: 0 });
    }
  }
  place(s) { const { x, y, z, w } = s.q; for (let k = 0; k < BALLS; k++) { const [a, b, c] = s.off[k], tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a), o = s.ball[k]; o[0] = a + w * tx + y * tz - z * ty; o[1] = b + w * ty + z * tx - x * tz; o[2] = c + w * tz + x * ty - y * tx; } }
  step(h) {
    const S = this.s, C = [], hit = (A, B, nx, ny, nz, pen, ra, rb) => C.push({ A, B, nx, ny, nz, bias: Math.min(2.2, Math.max(0, pen - 0.004) * 0.18 / h), ra, rb, l: 0 }); let awake = false;
    for (const s of S) { if (s.still > 0.5) continue; awake = true; s.v[1] -= GRAV * h; this.place(s); }
    if (!awake) { this.calm += h; return; } this.calm = 0;
    for (let i = 0; i < S.length; i++) {
      const s = S[i]; if (s.still <= 0.5) for (let k = 0; k < BALLS; k++) { const o = s.ball[k], R = s.off[k][3], y = s.p[1] + o[1] - R, x = s.p[0] + o[0], z = s.p[2] + o[2]; if (y < 0) hit(s, null, 0, -1, 0, -y, [o[0], o[1] - R, o[2]]); if (Math.abs(x) + R > this.wx) { const g = Math.sign(x); hit(s, null, g, 0, 0, Math.abs(x) + R - this.wx, [o[0] + g * R, o[1], o[2]]); } if (Math.abs(z) + R > this.wz) { const g = Math.sign(z); hit(s, null, 0, 0, g, Math.abs(z) + R - this.wz, [o[0], o[1], o[2] + g * R]); } }
      for (let j = i + 1; j < S.length; j++) {
        const t = S[j]; if (s.still > 0.5 && t.still > 0.5) continue; const dx = t.p[0] - s.p[0], dy = t.p[1] - s.p[1], dz = t.p[2] - s.p[2], R = s.R + t.R; if (dx * dx + dy * dy + dz * dz > R * R) continue;
        for (let a = 0; a < BALLS; a++) for (let b = 0; b < BALLS; b++) { const p = s.ball[a], q = t.ball[b], ra = s.off[a][3], rb = t.off[b][3], x = dx + q[0] - p[0], y = dy + q[1] - p[1], z = dz + q[2] - p[2], d2 = x * x + y * y + z * z, rr = ra + rb; if (d2 >= rr * rr || d2 < 1e-9) continue; const d = Math.sqrt(d2), nx = x / d, ny = y / d, nz = z / d; hit(s, t, nx, ny, nz, rr - d, [p[0] + nx * ra, p[1] + ny * ra, p[2] + nz * ra], [q[0] - nx * rb, q[1] - ny * rb, q[2] - nz * rb]); }
      }
    }
    const kick = (s, r, x, y, z, g) => { if (!s) return; const f = s.im * g, k = s.ii * g; s.v[0] += x * f; s.v[1] += y * f; s.v[2] += z * f; s.w[0] += (r[1] * z - r[2] * y) * k; s.w[1] += (r[2] * x - r[0] * z) * k; s.w[2] += (r[0] * y - r[1] * x) * k; };
    const k = (s, r, x, y, z) => { if (!s) return 0; const a = r[1] * z - r[2] * y, b = r[2] * x - r[0] * z, c = r[0] * y - r[1] * x; return s.im + s.ii * (a * a + b * b + c * c); };
    for (let n = 0; n < 6; n++) for (const c of C) {
      const { A, B, ra, rb, nx, ny, nz } = c; let x = -(A.v[0] + A.w[1] * ra[2] - A.w[2] * ra[1]), y = -(A.v[1] + A.w[2] * ra[0] - A.w[0] * ra[2]), z = -(A.v[2] + A.w[0] * ra[1] - A.w[1] * ra[0]);
      if (B) { x += B.v[0] + B.w[1] * rb[2] - B.w[2] * rb[1]; y += B.v[1] + B.w[2] * rb[0] - B.w[0] * rb[2]; z += B.v[2] + B.w[0] * rb[1] - B.w[1] * rb[0]; }
      const vn = x * nx + y * ny + z * nz, was = c.l; c.l = Math.max(0, was + (c.bias - vn) / (k(A, ra, nx, ny, nz) + k(B, rb, nx, ny, nz))); const g = c.l - was; kick(A, ra, nx, ny, nz, -g); kick(B, rb, nx, ny, nz, g);
      x -= vn * nx; y -= vn * ny; z -= vn * nz; const vt = Math.hypot(x, y, z); if (vt > 1e-5) { x /= vt; y /= vt; z /= vt; const f = Math.min(vt / (k(A, ra, x, y, z) + k(B, rb, x, y, z)), MU * c.l * 0.5); kick(A, ra, x, y, z, f); kick(B, rb, x, y, z, -f); }
    }
    for (const c of C) { const fast = (s) => s.v[0] ** 2 + s.v[1] ** 2 + s.v[2] ** 2 > 0.16; if (c.B) { if (c.A.still > 0.5 && fast(c.B)) c.A.still = 0; if (c.B.still > 0.5 && fast(c.A)) c.B.still = 0; } }
    for (const s of S) {
      if (s.still > 0.5) { s.v.fill(0); s.w.fill(0); continue; } const [x, y, z] = s.w, q = s.q, e = s.v[0] ** 2 + s.v[1] ** 2 + s.v[2] ** 2 + (x * x + y * y + z * z) * s.a * s.a * 0.4;
      s.still = e < 0.018 ? s.still + h : 0; const damp = e < 0.05 ? 0.985 : 0.9985; for (let i = 0; i < 3; i++) { s.v[i] *= damp; s.w[i] *= damp * 0.998; s.p[i] += s.v[i] * h; }
      const X = q.x, Y = q.y, Z = q.z, W = q.w, f = h / 2; q.set(X + f * (x * W + y * Z - z * Y), Y + f * (y * W + z * X - x * Z), Z + f * (z * W + x * Y - y * X), W - f * (x * X + y * Y + z * Z)).normalize();
    }
  }
}
G.fx('pebbles', {
  params,
  setup: scene((api) => {
    const { root, camera, ctx, fxColors } = api; neutral(api, 1);
    const li = daylight(api, { pos: [-3.5, 6.5, 2.2], size: 4.6, key: 2.9, fill: 0.9, radius: 5, map: 2048, far: 18 }), wet = { value: 0.4 };
    const mat = new MeshPhysicalMaterial({ roughness: 0.78, clearcoat: 0.4, clearcoatRoughness: 0.22, envMapIntensity: 0.75 });
    mat.onBeforeCompile = (s) => { s.uniforms.wet = wet; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz))+instanceColor*19.;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO;uniform float wet;${NOISE}`).replace('#include <color_fragment>', `#include <color_fragment>
        float g=kFbm(vO*5.,3),fine=kNoise(vO*48.),spot=kNoise(vO*27.+3.);float band=kNoise(vec3(vO.x*1.1+g*.5,vO.y*7.+vO.x*1.4+g*1.4,vO.z*.9));
        diffuseColor.rgb*=1.+g*.34;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.55,smoothstep(.2,.45,spot)*.6);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93),smoothstep(.27,.33,band)*step(.62,fract(vColor.r*37.))*.6);diffuseColor.rgb*=(1.+fine*.2)*mix(1.,.8,wet);`)
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>' + SAFE).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor*=mix(1.,.62,wet)*(1.+fine*.3);'); };
    /* five river-worn shapes, reused at different proportions */
    const shapes = Array.from({ length: KINDS }, (_, k) => { const g = new SphereGeometry(1, 44, 30), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), s = Math.pow(Math.abs(x) ** 2.35 + Math.abs(y) ** 2.35 + Math.abs(z) ** 2.35, -1 / 2.35) * (1 + 0.13 * noise(x * 1.1 + k * 7, y * 0.8, z * 1.1) + 0.05 * noise(x * 2.4, y * 2, z * 2.4 + k * 5)) * 0.98; p.setXYZ(i, x * s, y * s, z * s); }
      g.computeVertexNormals(); const N = g.attributes.normal, W = 45; for (let j = 0; j <= 30; j++) { const a = j * W, b = a + 44, v = new Vector3().fromBufferAttribute(N, a).add(new Vector3().fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } return g; });
    const floorMat = new MeshStandardMaterial({ roughness: 0.95, envMapIntensity: 0.3 }), floor = new Mesh(new PlaneGeometry(60, 60), floorMat); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; root.add(floor);
    let sim, sets = [], key, tint; const m = new Matrix4(), P = new Vector3(), S = new Vector3(), ray = new Raycaster(), pl = new Plane(new Vector3(0, 1, 0), -0.25), at = new Vector3(), prev = new Vector3(), nd = new Vector2();
    const paint = () => { sim.s.forEach((s, i) => { P.set(...s.p); S.set(s.a, s.c, s.b); m.compose(P, s.q, S); sets[i % KINDS].setMatrixAt(Math.floor(i / KINDS), m); }); sets.forEach((q) => { q.instanceMatrix.needsUpdate = true; }); };
    const color = () => { const c = fxColors(), w = new Color('#fff'), d = ctx.dark, mix = (a, b, k) => a.clone().lerp(b, k), r = rng(3), pal = [mix(mix(c.bg, w, 0.4), c[3], 0.12), mix(c[1], new Color('#6b6a66'), 0.55), mix(mix(c[0], new Color('#8a8a84'), 0.62), w, 0.12), mix(w, c.bg, d ? 0.06 : 0.5), mix(c[1], new Color('#16181a'), 0.6), mix(c[3], new Color('#a89f90'), 0.62), mix(c[2], new Color('#8a6a5a'), 0.35)], order = [0, 1, 2, 4, 5, 3, 1, 0, 6, 2, 3, 4, 5]; if (d) pal[0].set('#8f908c').lerp(c[0], 0.12);
      sim.s.forEach((s, i) => { const q = pal[order[i % order.length]].clone().multiplyScalar(0.85 + r() * 0.25); sets[i % KINDS].setColorAt(Math.floor(i / KINDS), q); }); sets.forEach((q) => { q.instanceColor.needsUpdate = true; }); floorMat.color.copy(d ? mix(c.bg, c[1], 0.25).multiplyScalar(1.2) : mix(c.bg, c[3], 0.12).multiplyScalar(0.8)); wet.value = ctx.params.wet; mat.clearcoat = ctx.params.wet; li.sun.intensity = d ? 2.4 : 2.6; li.sun.color.copy(w).lerp(c[3], 0.3); li.sky.intensity = d ? 0.4 : 0.7; };
    const build = () => { const p = ctx.params, k = [p.count, p.size, p.seed].join(); if (k !== key) { key = k; sets.forEach((q) => { q.removeFromParent(); q.dispose(); }); sim = new Stones(p.count, p.size, p.seed); sets = shapes.map((g, i) => { const q = new InstancedMesh(g, mat, Math.ceil((p.count - i) / KINDS) || 1); q.count = Math.max(0, Math.ceil((p.count - i) / KINDS)); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; root.add(q); return q; }); if (G.reduced) settle(); paint(); } color(); };
    const settle = () => { for (let i = 0; i < 1400 && !sim.calm; i++) sim.step(1 / 180); };
    const ac = new AbortController(); ctx.host.addEventListener('pointerdown', () => { if (G.reduced) return; const f = ctx.params.push; for (const s of sim.s) { const dx = s.p[0] - at.x, dz = s.p[2] - at.z, d = Math.hypot(dx, dz); if (d < 1.15) { const k = (1.15 - d) * 3.6 * f; s.still = 0; s.v[0] += dx * k * 0.7; s.v[1] += k; s.v[2] += dz * k * 0.7; s.w[0] += dz * k * 3; s.w[2] -= dx * k * 3; } } }, { signal: ac.signal });
    build(); let acc = 0, shown = false; // the first picture already has stones on the ground
    return {
      update: build,
      resize(w, h) { const a = w / h, t = Math.tan(camera.fov * Math.PI / 360), z = Math.max(5.6, 4.1 / a); camera.position.set(0, z * 0.78, z * 0.72); camera.lookAt(0, 0.1, a < 1 ? 0 : 0.12); const d = camera.position.length(); sim.wx = Math.min(4, d * t * a * 0.76); sim.wz = Math.min(2.3, d * t * 1.02); for (const s of sim.s) s.still = 0; sim.calm = 0; if (G.reduced) settle(); else if (!shown) for (let i = 0; i < 170; i++) sim.step(1 / 180); shown = true; paint(); },
      frame(t, dt) {
        nd.set(ctx.pointer.x * 2 - 1, 1 - ctx.pointer.y * 2); ray.setFromCamera(nd, camera); ray.ray.intersectPlane(pl, at); if (G.reduced || !dt) return;
        const over = ctx.pointer.over > 0.5 && ctx.params.push, vx = G.clamp((at.x - prev.x) / dt, -8, 8), vz = G.clamp((at.z - prev.z) / dt, -8, 8), sp = Math.hypot(vx, vz); prev.copy(at);
        if (over && sp > 0.25) for (const s of sim.s) { const dx = s.p[0] - at.x, dz = s.p[2] - at.z, d = Math.hypot(dx, dz), R = 0.3 + s.a; if (d < R && s.p[1] < 1.4) { const k = (1 - d / R) * ctx.params.push * dt * 34; s.still = 0; s.v[0] += (vx - s.v[0]) * Math.min(k, 0.5) * 0.7 + dx * k * 0.5; s.v[2] += (vz - s.v[2]) * Math.min(k, 0.5) * 0.7 + dz * k * 0.5; s.v[1] += Math.min(sp, 3) * k * 0.14; } }
        acc = Math.min(acc + Math.max(0, dt), 0.05); while (acc >= 1 / 180) { sim.step(1 / 180); acc -= 1 / 180; } if (!sim.calm) paint(); li.sun.shadow.autoUpdate = !(sim.calm > 0.1);
      },
      destroy() { ac.abort(); li.dispose(); sets.forEach((q) => q.dispose()); },
    };
  }, { env: true, fov: 30, alpha: false }),
});
