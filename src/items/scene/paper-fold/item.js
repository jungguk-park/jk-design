import G from '@gyeol/core';
import { scene, Mesh, Group, BufferGeometry, BufferAttribute, Float32BufferAttribute, MeshStandardMaterial, MeshBasicMaterial, PlaneGeometry, CylinderGeometry, DoubleSide, Color } from '@gyeol/three';
import { params } from './item.json';
import { NOISE, daylight, drag, fit, neutral, rng } from '../_kit.js';
const GAMMA = 1.06;   // corner angle of every cell: 90 degrees would be a plain accordion
/* triangles of a folded crane; wing tips are listed last so they can flap */
const CRANE = (() => {
  const T = [], v = (...p) => p, back = v(0, 0.3, 0), front = v(0, 0.02, 0.62), rear = v(0, 0.02, -0.62), keel = v(0, -0.3, 0), top = v(0, 1.02, 1.12), tail = v(0, 1.0, -1.2), beak = v(0, 0.83, 1.5);
  for (const s of [-1, 1]) { const side = v(0.24 * s, -0.02, 0), neck = v(0.1 * s, 0.05, 0.42), nk2 = v(0.1 * s, 0.05, -0.42); T.push([back, neck, side], [side, neck, keel], [neck, front, keel], [back, nk2, side], [side, nk2, keel], [nk2, rear, keel], [neck, top, front], [back, v(0, 0.12, 0.5), neck], [v(0, 0.12, 0.5), top, neck], [nk2, tail, rear], [back, v(0, 0.12, -0.5), nk2], [v(0, 0.12, -0.5), tail, nk2], [top, beak, v(0.045 * s, 0.86, 1.09)]);
    const a = v(0, 0.13, 0.46), b = v(0, 0.13, -0.46), m = v(0, 0.31, 0), e = v(0.95 * s, 0.4, 0.14), e2 = v(0.95 * s, 0.4, -0.2), em = v(0.98 * s, 0.45, -0.02), tip = v(1.72 * s, 0.34, -0.1); T.push([a, e, m, 1], [m, e, em, 1], [b, m, e2, 1], [m, em, e2, 1], [e, tip, em, 1], [em, tip, e2, 1]); }
  return T;
})();
G.fx('paper-fold', {
  params, start: 2.6,
  setup: scene((api) => {
    const { root, scene: sc, camera, ctx, fxColors } = api; neutral(api, 1);
    const li = daylight(api, { pos: [-4.2, 5.2, 4.6], size: 3.4, key: 2.7, fill: 0.85, radius: 5, map: 2048, far: 18 }), grip = drag(ctx, { lo: -0.4, hi: 0.5 }), all = new Group(); root.add(all);
    const u = { c1: { value: null }, c2: { value: null }, c3: { value: null }, c4: { value: null }, sheet: { value: new Color() }, under: { value: new Color() }, cells: { value: 7 }, plain: { value: 0 } };
    const mat = new MeshStandardMaterial({ side: DoubleSide, roughness: 0.92, flatShading: true, envMapIntensity: 0.55 });
    /* the print lives in flat-sheet coordinates, so folding breaks it up exactly as a real map would */
    mat.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 flat2;varying vec2 vF;varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=flat2;vO=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vF;varying vec3 vO;uniform vec3 c1,c2,c3,c4,sheet,under;uniform float plain;${NOISE}`).replace('#include <color_fragment>', `#include <color_fragment>
        vec2 f=vF;float fib=kNoise(vec3(f*vec2(46.,9.),1.))*.5+kNoise(vec3(f.yx*vec2(38.,11.),5.))*.5,gr=kNoise(vec3(f*90.,2.));vec3 paper=sheet*(1.+fib*.07+gr*.05);
        vec3 k=paper;if(plain<.5){vec2 q=f;float hill=kFbm(vec3(q*1.15,2.),4)*1.3+q.y*.42;float w=fwidth(hill*9.);float iso=smoothstep(w*1.6,w*.4,abs(fract(hill*9.-.5)-.5));
          float e=fwidth(hill)*1.2;k=mix(k,k*mix(vec3(1.),c1,.55),smoothstep(-.12-e,-.12+e,hill));k=mix(k,k*mix(vec3(1.),c1,.6),smoothstep(.16-e,.16+e,hill));k=mix(k,paper*c2*1.25,smoothstep(.46-e,.46+e,hill));k=mix(k,paper*c2,iso*.55);
          float river=abs(q.y+.28*sin(q.x*1.7+.6)+.35+.12*kNoise(vec3(q*2.,8.)));float re=fwidth(river);k=mix(k,paper*mix(vec3(1.),c1,.95)*.9,smoothstep(.062+re,.062-re,river));
          float road=abs(q.x*.35-q.y-.2+.18*sin(q.x*2.6));float rd=fwidth(road);k=mix(k,paper*c3,smoothstep(.02+rd,.02-rd,road));float sd=length(q-vec2(.92,.62));float se=fwidth(sd);k=mix(k,paper*c3,smoothstep(.27+se,.27-se,sd));k=mix(k,paper*mix(vec3(1.),c4,.9),smoothstep(.09+se,.09-se,sd));}
        diffuseColor.rgb=gl_FrontFacing?k:under*(1.+fib*.06);`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.07;'); };
    const wallMat = new MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.3 }), wall = new Mesh(new PlaneGeometry(50, 30), wallMat); wall.receiveShadow = true; sc.add(wall);
    const thread = new MeshBasicMaterial(); let near = 6, key, parts = [], tri, uv, nx, ny, a, b, hw = 1.9, hh = 1.3;
    const clear = () => { all.traverse((o) => o.geometry && o.geometry.dispose()); all.clear(); parts = []; };
    const build = () => {
      const p = ctx.params, k = [p.shape, p.folds, p.count].join(); if (k === key) return; key = k; clear(); u.plain.value = p.shape === 'crane' ? 1 : 0;
      if (p.shape === 'crane') {
        const r = rng(8), spots = [[0, 0.1, 0.5, 0.62]]; const ring = [[-1.55, 0.62, -0.3, 0.44], [1.5, 0.5, -0.2, 0.46], [-0.75, -0.85, -0.1, 0.4], [1.02, -0.72, 0.3, 0.4], [-2.35, -0.35, -0.6, 0.38], [2.4, -0.3, -0.6, 0.38], [0.35, 1.12, -0.9, 0.36], [-3.1, 0.7, -0.8, 0.36], [3.2, 0.85, -0.9, 0.36], [-1.7, -1.3, -0.8, 0.32], [2, -1.35, -0.7, 0.32], [-0.9, 1.35, -1, 0.3], [-3.8, -0.6, -1, 0.32], [3.9, -0.7, -1, 0.32]]; spots.push(...ring.slice(0, p.count - 1));
        spots.forEach(([x, y, z, s], i) => { const g = new BufferGeometry(), P = [], F = []; for (const t of CRANE) for (const v of t.slice(0, 3)) { P.push(...v); F.push(v[0] * 0.6 + i, v[2] * 0.6 + v[1] * 0.4); } g.setAttribute('position', new Float32BufferAttribute(P, 3)); g.setAttribute('flat2', new Float32BufferAttribute(F, 2)); g.computeVertexNormals(); const m = new Mesh(g, mat.clone()); m.material.onBeforeCompile = (q) => { mat.onBeforeCompile(q); q.uniforms.sheet = m.userData.tint; q.uniforms.under = m.userData.tint; }; m.material.customProgramCacheKey = () => 'crane'; m.userData.tint = { value: new Color() }; m.castShadow = m.receiveShadow = true; const h = new Group(), th = new Mesh(new CylinderGeometry(0.004, 0.004, 8, 5), thread); h.position.set(x, y, z); m.scale.setScalar(s); h.add(m, th); th.position.y = 4 + 0.3 * s; all.add(h); parts.push({ h, m, rest: P.slice(), ph: r() * 6, yaw: (r() - 0.5) * 1.6 + 0.9, i }); });
        hw = ctx.params.count > 5 ? 2.5 : ctx.params.count > 1 ? 2 : 1.2; hh = 1.55; wall.position.z = -2.4;
      } else {
        nx = p.folds * 2; ny = Math.max(4, Math.round(p.folds * 0.72) * 2); b = 3.7 / nx / Math.sin(GAMMA); a = 2.5 / ny; tri = new Float32Array(nx * ny * 18); uv = new Float32Array(nx * ny * 12); const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(tri, 3)); g.setAttribute('flat2', new BufferAttribute(uv, 2)); g.setAttribute('normal', new BufferAttribute(new Float32Array(tri.length), 3)); const m = new Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; all.add(m); parts.push({ m }); let k = 0;
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { uv[k++] = ((i + x) - nx / 2) * b * Math.sin(GAMMA); uv[k++] = ((j + y) - ny / 2) * a + ((i + x) % 2) * b * Math.cos(GAMMA); } hw = 2.05; hh = 1.62; wall.position.z = -0.9;
      }
      if (camera.aspect) size();
    };
    const fold = (th) => {
      const s = Math.sin(th), c2 = Math.cos(th) ** 2, tg = Math.tan(GAMMA), q = Math.sqrt(1 + c2 * tg * tg), H = a * s * Math.sin(GAMMA), S = b * Math.cos(th) * tg / q, L = a * Math.sqrt(1 - (s * Math.sin(GAMMA)) ** 2), V = b / q; let k = 0;
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const I = i + x, J = j + y; tri[k++] = (I - nx / 2) * S; tri[k++] = (J - ny / 2) * L + (I % 2 - 0.5) * V; tri[k++] = (J % 2 - 0.5) * H; }
      const g = parts[0].m.geometry; g.attributes.position.needsUpdate = true; g.computeVertexNormals();
    };
    const size = () => { camera.position.z = fit(camera, hw + (ctx.params.shape === 'crane' && camera.aspect < 1 ? -0.7 : 0), hh) + 0.4; near = camera.position.z; };
    const update = () => { build(); const c = fxColors(), w = new Color('#fff'), d = ctx.dark, mix = (x, y, k) => x.clone().lerp(y, k); u.c1.value = c[0]; u.c2.value = c[1]; u.c3.value = c[2]; u.c4.value = c[3]; u.sheet.value.copy(mix(w, c[3], 0.1)); u.under.value.copy(mix(c[2], w, 0.12)); wallMat.color.copy(d ? mix(c.bg, c[1], 0.28).multiplyScalar(1.2) : mix(c.bg, w, 0.3)); thread.color.copy(c[1]).lerp(c.bg, 0.4); li.sun.intensity = d ? 2.3 : 2.4; li.sky.intensity = d ? 0.45 : 1; const pal = [mix(w, c[3], 0.08), c[2], mix(c[0], w, 0.15), mix(w, c[3], 0.08), c[3], mix(c[1], w, 0.08), mix(w, c[0], 0.2)]; parts.forEach((q, i) => { if (q.m.userData.tint) q.m.userData.tint.value.copy(pal[i % pal.length]); }); };
    update(); let open = 0.5;
    return {
      update, resize: size,
      frame(t, dt) {
        grip.step(dt); const p = ctx.params, x = ctx.pointer.x - 0.5, y = ctx.pointer.y - 0.5;
        if (p.shape === 'crane') for (const q of parts) { const f = Math.sin(t * 1.5 + q.ph) * 0.17 + 0.1, pos = q.m.geometry.attributes.position; for (let i = 0; i < pos.count; i++) { const X = q.rest[i * 3], Y = q.rest[i * 3 + 1], ax = Math.abs(X); if (ax > 0.3) { const k = ax - 0.1, bend = f * (1 + k * 0.35); pos.setXY(i, Math.sign(X) * (0.1 + k * Math.cos(bend)), Y + k * Math.sin(bend)); } } pos.needsUpdate = true; q.m.geometry.computeVertexNormals(); q.h.rotation.set(Math.sin(t * 0.6 + q.ph) * 0.03, q.yaw + Math.sin(t * 0.32 + q.ph) * 0.45 + grip.yaw + x * 0.5, Math.sin(t * 0.8 + q.ph) * 0.04); }
        else { const to = p.progress >= 0 ? p.progress : 0.42 - 0.38 * Math.cos(t * 0.42); open = dt && !G.reduced ? G.lerp(open, to, 1 - Math.exp(-dt * 6)) : p.progress >= 0 ? to : 0.55; fold(0.02 + open * 1.24); camera.position.z = near * (1 - open * 0.2); all.rotation.set(-0.42 + grip.pitch + y * 0.25 + open * 0.1, 0.36 + grip.yaw + x * 0.5, 0.12); }
        camera.lookAt(0, 0, 0);
      },
      destroy() { grip.dispose(); li.dispose(); mat.dispose(); },
    };
  }, { env: true, fov: 28, alpha: false }),
});
