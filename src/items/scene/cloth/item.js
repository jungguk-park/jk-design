import G from '@gyeol/core';
import { scene, Mesh, PlaneGeometry, CylinderGeometry, SphereGeometry, MeshPhysicalMaterial, MeshStandardMaterial, CanvasTexture, TextureLoader, SRGBColorSpace, DoubleSide, Vector3, Color, Group } from '@gyeol/three';
import { params } from './item.json';
import { css, daylight, fit, neutral, noise, rng } from '../_kit.js';
/* patchwork: split the cloth again and again, unevenly, like leftover pieces sewn together */
const jogakbo = (ctx, ratio, seed) => {
  const H = 1024, W = Math.round(H * ratio), c = G.h('canvas', { width: W, height: H }), x = c.getContext('2d'), r = rng(seed), col = ctx.colors(), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), w = [1, 1, 1], ink = ctx.dark ? col.bg : col[1];
  const pal = [col[0], mix(col[0], w, 0.5), col[1], mix(col[3], w, 0.55), mix(col.bg, w, 0.6), mix(col[3], w, 0.15), col[2], mix(col[1], w, 0.62)], bag = [0, 1, 1, 2, 3, 3, 4, 4, 5, 6, 7, 7]; let last = -1;
  const cut = (a, b, u, h, d) => {
    const big = u * h > W * H * 0.035;
    if (d < 7 && (big || (u * h > W * H * 0.009 && r() < 0.55))) { const k = 0.3 + r() * 0.4; if (u > h * (0.7 + r() * 0.6)) { cut(a, b, u * k, h, d + 1); cut(a + u * k, b, u * (1 - k), h, d + 1); } else { cut(a, b, u, h * k, d + 1); cut(a, b + h * k, u, h * (1 - k), d + 1); } return; }
    let n; do n = bag[Math.floor(r() * bag.length)]; while (n === last); last = n; x.fillStyle = css(mix(pal[n], ink, r() * 0.06)); x.fillRect(a, b, u + 1, h + 1);
    /* the folded hem is two layers thick, so it lets less light through */
    x.strokeStyle = css(mix(pal[n], ink, 0.3)); x.globalAlpha = 0.55; x.lineWidth = 9; x.strokeRect(a, b, u, h); x.globalAlpha = 0.8; x.lineWidth = 1.6; x.setLineDash([5, 4]); x.strokeStyle = css(mix(pal[n], w, 0.55)); x.strokeRect(a + 9, b + 9, u - 18, h - 18); x.setLineDash([]); x.globalAlpha = 1;
  };
  cut(0, 0, W, H, 0); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t;
};
G.fx('cloth', {
  params,
  setup: scene(async (api) => {
    const { root, camera, ctx, fxColors } = api; neutral(api, 1);
    const li = daylight(api, { pos: [3.2, 4.2, 6], size: 3, key: 2.3, fill: 1.15, radius: 7, map: 1024, far: 16 });
    const shade = { sheer: { value: 0.5 } }, mat = new MeshPhysicalMaterial({ side: DoubleSide, roughness: 0.82, sheen: 0.6, sheenRoughness: 0.45, envMapIntensity: 0.5 });
    mat.onBeforeCompile = (s) => { Object.assign(s.uniforms, shade); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float sheer;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec2 th=vMapUv*vec2(620.,420.);float seen=smoothstep(1.2,.3,max(fwidth(th.x),fwidth(th.y)));float weave=sin(th.x*3.1416)*sin(th.y*3.1416);diffuseColor.rgb*=1.+weave*.16*seen;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {vec3 V=normalize(vViewPosition);float thru=pow(max(abs(dot(normal,V)),0.),1.5);vec3 back=normalize((viewMatrix*vec4(-.35,.75,-.8,0.)).xyz);float behind=max(dot(normal*(dot(normal,back)>0.?1.:-1.),back),0.);totalEmissiveRadiance+=diffuseColor.rgb*diffuseColor.rgb*sheer*(.18+.75*behind)*thru;}`); };
    const wallMat = new MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.3 }), wall = new Mesh(new PlaneGeometry(40, 24), wallMat); wall.position.z = -1.05; wall.receiveShadow = true; root.add(wall);
    const wood = new MeshStandardMaterial({ roughness: 0.5 }), rod = new Mesh(new CylinderGeometry(0.022, 0.022, 1, 20), wood), knobs = [0, 1].map(() => new Mesh(new SphereGeometry(0.045, 24, 16), wood)), frame = new Group(); frame.add(rod, ...knobs); root.add(frame); rod.castShadow = true;
    let cloth, P, O, pin, nx, ny, W, H, cons, key, job = 0, acc = 0, time = 0;
    const N = ctx.low ? 26 : 40, d = new Vector3();
    const build = async () => {
      const p = ctx.params, k = [p.hang, p.ratio, p.src, p.seed, ctx.colors().flat().join(), ctx.dark].join(); if (k === key) return; key = k; const id = ++job;
      const map = p.src ? await new TextureLoader().loadAsync(p.src) : jogakbo(ctx, p.ratio, p.seed); if (id !== job) { map.dispose(); return; }
      map.colorSpace = SRGBColorSpace; map.anisotropy = 8; if (mat.map) mat.map.dispose(); mat.map = map; mat.needsUpdate = true;
      if (cloth) { cloth.removeFromParent(); cloth.geometry.dispose(); }
      H = p.ratio > 1.3 ? 2.6 / p.ratio : 2; W = H * p.ratio; nx = Math.round(p.ratio >= 1 ? N : N * p.ratio); ny = Math.round(p.ratio >= 1 ? N / p.ratio : N);
      const g = new PlaneGeometry(W, H, nx, ny); P = g.attributes.position.array; O = P.slice(); pin = new Uint8Array((nx + 1) * (ny + 1)); const at = (i, j) => j * (nx + 1) + i; cons = [];
      const link = (a, b, s) => cons.push([a, b, Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1]), s]);
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const a = at(i, j); if (i < nx) link(a, at(i + 1, j), 1); if (j < ny) link(a, at(i, j + 1), 1); if (i < nx && j < ny) { link(a, at(i + 1, j + 1), 0.35); link(at(i + 1, j), at(i, j + 1), 0.35); } if (i < nx - 2) link(a, at(i + 3, j), 0.12); if (j < ny - 2) link(a, at(i, j + 3), 0.12); }
      const pole = p.hang === 'pole'; for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { const a = at(i, j); if (pole ? i === 0 && j % 3 === 0 : j === 0) pin[a] = 1; if (!pole) { const u = i / nx; if (j === 0) P[a * 3] *= 0.93; P[a * 3 + 2] = Math.sin(u * 21) * 0.045 * (j === 0 ? 0.6 : 1); } }
      O.set(P); cloth = new Mesh(g, mat); cloth.castShadow = cloth.receiveShadow = true; cloth.frustumCulled = false; root.add(cloth);
      rod.scale.y = pole ? H + 1.3 : W * 0.93 + 0.4; rod.rotation.z = pole ? 0 : Math.PI / 2; rod.position.set(pole ? -W / 2 - 0.02 : 0, pole ? -0.55 : H / 2 + 0.012, 0); knobs.forEach((q, i) => { const e = (i ? 1 : -1) * rod.scale.y / 2; q.position.set(rod.position.x + (pole ? 0 : e), rod.position.y + (pole ? e : 0), 0); });
      for (let i = 0; i < 200; i++) step(1 / 60); paint(); size(); ctx.redraw();
    };
    const step = (h) => {
      const p = ctx.params, pole = p.hang === 'pole', cnt = pin.length, gust = 0.65 + 0.55 * noise(time * 0.35, 3) + 0.25 * noise(time * 1.3, 9), w = p.wind * gust, row = nx + 1; time += h * (p.speed || 0.0001);
      const mx = (ctx.pointer.x - 0.5) * 2 * vw, my = (0.5 - ctx.pointer.y) * 2 * vh, blow = ctx.pointer.over * Math.min(1, Math.hypot(ctx.pointer.vx, ctx.pointer.vy) * 1.6);
      for (let i = 0; i < cnt; i++) {
        if (pin[i]) continue; const a = i * 3, x = P[a], y = P[a + 1], z = P[a + 2], vx = (x - O[a]) * 0.988, vy = (y - O[a + 1]) * 0.988, vz = (z - O[a + 2]) * 0.98;
        /* air pushes along the local face normal, so folds feed on themselves the way real flags do */
        const l = i % row ? a - 3 : a, r = i % row < nx ? a + 3 : a, u = i >= row ? a - row * 3 : a, b = i < cnt - row ? a + row * 3 : a;
        const ax = P[r] - P[l], ay = P[r + 1] - P[l + 1], az = P[r + 2] - P[l + 2], bx = P[u] - P[b], by = P[u + 1] - P[b + 1], bz = P[u + 2] - P[b + 2]; let X = ay * bz - az * by, Y = az * bx - ax * bz, Z = ax * by - ay * bx; const L = Math.hypot(X, Y, Z) || 1; X /= L; Y /= L; Z /= L;
        const n1 = noise(x * 0.9 - time * 1.5, y * 0.8, time * 0.35), n2 = noise(x * 2.2 - time * 2.6, y * 1.7 + 7, time * 0.6), wx = pole ? w * 5.6 : w * 1.1 * n1, wy = pole ? w * n2 * 1.2 : 0, wz = pole ? w * (n1 * 6.5 + n2 * 3) : w * (n1 * 3.4 + 0.55 + n2 * 0.9), q = blow * Math.exp(-((x - mx) ** 2 + (y - my) ** 2) * 3.2) * 9;
        const F = (wx - vx / h * 0.3) * X + (wy - vy / h * 0.3) * Y + (wz - q - vz / h * 0.3) * Z, k = (pole ? 3.4 : 2.5) * F * h * h;
        O[a] = x; O[a + 1] = y; O[a + 2] = z; P[a] = x + vx + X * k + (pole ? wx * 0.22 * h * h : 0); P[a + 1] = y + vy + Y * k - (pole ? 1.9 : 4.2) * h * h; P[a + 2] = Math.max(-0.96, z + vz + Z * k);
      }
      for (let n = 0; n < 7; n++) for (const [a, b, rest, s] of cons) { const i = a * 3, j = b * 3; const X = P[j] - P[i], Y = P[j + 1] - P[i + 1], Z = P[j + 2] - P[i + 2], L = Math.sqrt(X * X + Y * Y + Z * Z) || 1e-6, m = (1 - rest / L) * s, wa = pin[a] ? 0 : pin[b] ? 1 : 0.5, wb = pin[b] ? 0 : pin[a] ? 1 : 0.5; P[i] += X * m * wa; P[i + 1] += Y * m * wa; P[i + 2] += Z * m * wa; P[j] -= X * m * wb; P[j + 1] -= Y * m * wb; P[j + 2] -= Z * m * wb; }
    };
    const paint = () => { cloth.geometry.attributes.position.needsUpdate = true; cloth.geometry.computeVertexNormals(); };
    let vw = 2, vh = 1.4;
    const size = () => { if (!camera.aspect) return; camera.position.z = fit(camera, W / 2 + 0.38, H / 2 + 0.42); vh = Math.tan(camera.fov * Math.PI / 360) * camera.position.z; vw = vh * camera.aspect; root.position.y = ctx.params.hang === 'pole' ? 0.05 : 0; };
    const update = () => { const c = fxColors(), p = ctx.params, w = new Color('#fff'), dk = ctx.dark; shade.sheer.value = p.sheer * (dk ? 1.25 : 0.8); mat.sheenColor.copy(c[3]).lerp(w, 0.6); wallMat.color.copy(c.bg).lerp(dk ? c[1] : w, dk ? 0.3 : 0.3); wood.color.copy(c[1]).lerp(new Color('#1a120c'), dk ? 0.2 : 0.55); li.sun.intensity = dk ? 2 : 2.2; li.sky.intensity = dk ? 0.55 : 1.15; return build(); };
    await update();
    return { update, resize: size, frame(t, dt) { if (!cloth) return; if (!G.reduced) { acc = Math.min(acc + dt, 0.05); let n = 0; while (acc > 1 / 60 && n++ < 3) { step(1 / 60); acc -= 1 / 60; } paint(); } camera.position.x = (ctx.pointer.x - 0.5) * 0.9; camera.position.y = (0.5 - ctx.pointer.y) * 0.4; camera.lookAt(0, 0, -0.1); }, destroy() { job++; li.dispose(); } };
  }, { env: true, fov: 28, alpha: false }),
});
