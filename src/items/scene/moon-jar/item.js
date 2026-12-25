import G from '@gyeol/core';
import { scene, Mesh, InstancedMesh, LatheGeometry, PlaneGeometry, BoxGeometry, MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial, Vector2, Vector3, Object3D, Color, Group, Shape, ShapeGeometry, DoubleSide } from '@gyeol/three';
import { params } from './item.json';
import { NOISE, daylight, drag, fit, neutral, noise, rng, SAFE } from '../_kit.js';
/* foot, two hemispheres that do not quite match, short neck, and back down inside the mouth */
const profile = () => {
  const p = [new Vector2(0.001, 0), new Vector2(0.4, 0), new Vector2(0.425, 0.012), new Vector2(0.43, 0.075)], n = 84;
  for (let i = 0; i <= n; i++) { const a = -1.12 + i / n * 2.235, up = a > 0, r = 0.985 * Math.pow(Math.cos(a), up ? 0.985 : 0.95) + 0.006 * Math.exp(-Math.pow(a * 9, 2)); p.push(new Vector2(r, 0.995 + (up ? 0.93 : 1.02) * Math.sin(a))); }
  const e = p.at(-1); p.push(new Vector2(e.x - 0.012, e.y + 0.025), new Vector2(e.x - 0.004, e.y + 0.055), new Vector2(e.x + 0.004, e.y + 0.07), new Vector2(e.x - 0.012, e.y + 0.08), new Vector2(e.x - 0.034, e.y + 0.068), new Vector2(e.x - 0.045, e.y + 0.03), new Vector2(e.x + 0.02, e.y - 0.06), new Vector2(0.8, 1.4), new Vector2(0.9, 1), new Vector2(0.4, 0.2), new Vector2(0.001, 0.15));
  return p;
};
G.fx('moon-jar', {
  params,
  setup: scene((api) => {
    const { scene: sc, root, camera, ctx, fxColors } = api; neutral(api, 1.02);
    const geo = new LatheGeometry(profile(), ctx.low ? 72 : 128), pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), k = 1 + 0.045 * noise(x * 0.9 + 3, y * 0.7, z * 0.9) + 0.016 * noise(x * 2.3, y * 2.1 + 5, z * 2.3); pos.setXYZ(i, x * k * 1.012, y + 0.028 * x * Math.min(1, y), z * k); }
    /* smooth normals across the lathe seam */
    geo.computeVertexNormals(); const nn = geo.attributes.normal, rows = profile().length, last = pos.count - rows; for (let j = 0; j < rows; j++) { const v = new Vector3().fromBufferAttribute(nn, j).add(new Vector3().fromBufferAttribute(nn, last + j)).normalize(); nn.setXYZ(j, v.x, v.y, v.z); nn.setXYZ(last + j, v.x, v.y, v.z); }
    const gu = { spot: { value: new Color() }, depth: { value: 1 } };
    const mat = new MeshPhysicalMaterial({ roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.13, envMapIntensity: 0.62 });
    mat.onBeforeCompile = (s) => { Object.assign(s.uniforms, gu);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO;uniform vec3 spot;uniform float depth;${NOISE}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float cloud=kFbm(vO*1.35+4.,4),fine=kFbm(vO*9.,3);
          diffuseColor.rgb=mix(diffuseColor.rgb,spot,clamp(smoothstep(-.02,.42,cloud)*.5+fine*.12,0.,1.)*depth);
          float seam=exp(-pow((vO.y-.995-.02*sin(vO.x*3.))*26.,2.));diffuseColor.rgb*=1.-.05*seam*(.6+fine);
          diffuseColor.rgb*=1.-smoothstep(.66,.76,kNoise(vO*21.)*1.35)*.22*depth;
          diffuseColor.rgb=mix(diffuseColor.rgb,spot*.72,smoothstep(.07,.03,vO.y)*.7);`)
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>' + SAFE)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+cloud*.2,.05,1.);')
        .replace('#include <clearcoat_normal_fragment_begin>', '#include <clearcoat_normal_fragment_begin>\n{float e=.02;vec3 q=vO*3.1;float a=kNoise(q);clearcoatNormal=normalize(clearcoatNormal+mat3(viewMatrix)*(vec3(kNoise(q+vec3(e,0,0)),kNoise(q+vec3(0,e,0)),kNoise(q+vec3(0,0,e)))-a)/e*-.028*smoothstep(.05,.6,dot(normal,normalize(vViewPosition))));}');
    };
    const jar = new Mesh(geo, mat); jar.castShadow = jar.receiveShadow = true; const turn = new Group(); turn.add(jar); root.add(turn);
    /* wall and table are one paper-like sheet with a soft bend */
    const sheet = new PlaneGeometry(30, 16, 1, 90), sp = sheet.attributes.position, B = 1.1;
    for (let i = 0; i < sp.count; i++) { const s = 8 - sp.getY(i), len = B * Math.PI / 2, S = s - 8; let y, z; if (S < 0) { z = -2.1; y = B - S; } else if (S < len) { const a = S / B; z = -2.1 + B * (1 - Math.cos(a)); y = B - B * Math.sin(a); } else { z = -2.1 + B + S - len; y = 0; } sp.setXYZ(i, sp.getX(i), y, z); }
    sheet.computeVertexNormals();
    const wall = new Mesh(sheet, new MeshStandardMaterial({ roughness: 0.96, envMapIntensity: 0.35 })); wall.receiveShadow = true; root.add(wall);
    const li = daylight(api, { pos: [-5.2, 5.4, 6.4], size: 4.6, key: 3, fill: 0.7, radius: 4.5, map: 2048, far: 22 }); li.sun.target.position.set(0, 1.1, -0.6);
    /* the window and branch are never drawn, only their shadows are */
    const hidden = new MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: DoubleSide }), sill = new Group(); sill.position.set(-2.95, 3.55, 3.4); sill.lookAt(0, 1.1, -0.6); sc.add(sill);
    const bar = (x, y, w, h) => { const m = new Mesh(new BoxGeometry(w, h, 0.04), hidden); m.position.set(x, y, 0); m.castShadow = true; lattice.add(m); }, lattice = new Group(); sill.add(lattice);
    for (let i = -4; i <= 4; i++) bar(i * 0.42, 0, i % 4 ? 0.035 : 0.13, 5); for (const y of [-1.7, -1.55, -1.4, -0.15, 0, 0.15, 1.4, 1.55, 1.7]) bar(0, y, 3.5, 0.035); bar(-13.7, 0, 24, 14); bar(13.7, 0, 24, 14); bar(0, 6.85, 4, 10); bar(0, -6.85, 4, 10);
    const lf = new Shape(); lf.moveTo(0, 0); lf.bezierCurveTo(0.1, 0.09, 0.09, 0.24, 0, 0.4); lf.bezierCurveTo(-0.09, 0.24, -0.1, 0.09, 0, 0);
    const LN = 46, leaves = new InstancedMesh(new ShapeGeometry(lf, 6), hidden, LN), o = new Object3D(), rnd = rng(7), seeds = Array.from({ length: LN }, (_, i) => ({ s: i / LN, a: rnd(), b: rnd(), c: rnd() })); leaves.castShadow = true; leaves.frustumCulled = false; sill.add(leaves);
    const grip = drag(ctx, { lo: 0, hi: 0 });
    const update = () => {
      const c = fxColors(), p = ctx.params, w = new Color('#fff'), d = ctx.dark, mix = (a, b, k) => a.clone().lerp(b, k);
      const g = { moon: [mix(w, c[3], 0.04).multiplyScalar(0.97), mix(mix(w, c[0], 0.16), c[1], 0.07).multiplyScalar(0.84), 1], celadon: [mix(mix(w, c[0], 0.62), c[1], 0.16).multiplyScalar(0.86), mix(c[0], c[1], 0.45), 1], iron: [mix(c[1], new Color('#0a0806'), 0.8), mix(c[2], new Color('#0a0806'), 0.62), 0.9] }[p.glaze];
      mat.color.copy(g[0]); gu.spot.value.copy(g[1]); gu.depth.value = g[2];
      wall.material.color.copy(d ? mix(c.bg, c[1], 0.32).multiplyScalar(1.5) : mix(mix(c.bg, w, 0.25), c[3], 0.08).multiplyScalar(0.92));
      li.sun.color.copy(mix(w, d ? mix(c[3], c[0], 0.25) : c[3], d ? 0.35 : 0.14)); li.sun.intensity = d ? 2.5 : 2.55; li.sky.color.copy(mix(w, c[0], 0.3)); li.sky.groundColor.copy(mix(c.bg, c[3], 0.3)); li.sky.intensity = d ? 0.32 : 0.95; sc.environmentIntensity = d ? 0.5 : 0.62;
      lattice.visible = p.window; leaves.visible = p.leaves;
    };
    update();
    return {
      update, resize(w, h) { const tall = w / h; camera.position.z = Math.max(fit(camera, 1.38, 1.62), 4.4); const vw = Math.tan(camera.fov * Math.PI / 360) * camera.position.z * tall; turn.position.x = ctx.params.x * Math.max(0, vw - 1.35);
        /* a jar placed far to the side takes its window light along */
        const off = Math.max(0, Math.abs(turn.position.x) - 1.6) * Math.sign(turn.position.x); sill.position.x = off - 2.95; li.sun.position.x = off - 5.2; li.sun.target.position.x = off;
        /* beyond the shadow frame everything counts as lit, so it has to be as wide as the view */
        const c = li.sun.shadow.camera, wide = tall > 1.7 ? 2 : 1; c.left = -4.6 * wide; c.right = 4.6 * wide; c.updateProjectionMatrix(); li.sun.shadow.mapSize.x = li.sun.shadow.mapSize.y * wide; if (li.sun.shadow.map) { li.sun.shadow.map.dispose(); li.sun.shadow.map = null; } },
      frame(t, dt) {
        grip.step(dt); jar.rotation.y = t * 0.08 + grip.yaw; const x = ctx.pointer.x - 0.5, y = ctx.pointer.y - 0.5; camera.position.x = x * 0.7; camera.position.y = 1.62 - y * 0.35; camera.lookAt(0, 1.2, 0);
        for (let i = 0; i < LN; i++) { const q = seeds[i], sway = Math.sin(t * 0.7 + q.s * 5) * 0.05 + Math.sin(t * 1.9 + q.a * 9) * 0.03, k = q.s, bx = 1.75 - k * 2.5, by = 1.6 - k * 1.15 + Math.sin(k * 5) * 0.16; o.position.set(bx + sway * k * 2, by + sway * k + (q.b - 0.5) * 0.12, 0.2 + q.c * 0.5); o.rotation.set((q.b - 0.5) * 1.6, (q.c - 0.5) * 1.6, 2.2 + (i % 2 ? 0.8 : -0.9) + (q.a - 0.5) * 0.9 + sway * 3); o.scale.setScalar(0.65 + q.a * 0.6); o.updateMatrix(); leaves.setMatrixAt(i, o.matrix); }
        leaves.instanceMatrix.needsUpdate = true;
      },
      destroy() { grip.dispose(); li.dispose(); leaves.dispose(); },
    };
  }, { env: true, fov: 26, alpha: false }),
});
