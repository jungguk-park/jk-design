import G from '@gyeol/core';
import { scene, InstancedMesh, MeshPhysicalMaterial, InstancedBufferAttribute, Object3D, Color, Raycaster, Plane, Vector2, Vector3 } from '@gyeol/three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { params } from './item.json';
import { daylight, fit, ground, neutral, noise, smooth } from '../_kit.js';
G.fx('blocks', {
  params,
  setup: scene((api) => {
    const { root, scene: sc, camera, ctx, fxColors } = api; neutral(api, 1);
    const li = daylight(api, { pos: [-3, 8, 5.5], size: 8, key: 2.7, fill: 1, radius: 3.5, map: 2048, far: 26 }), floor = ground(sc, -0.001, { opacity: 0.22 });
    const u = { lo: { value: new Color() }, mid: { value: new Color() }, hi: { value: new Color() } }, mat = new MeshPhysicalMaterial({ roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3, envMapIntensity: 0.6 });
    /* colour follows height, and each column darkens toward its foot where light cannot reach */
    mat.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float lift;varying float vL,vTop;varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=lift;vP=(instanceMatrix*vec4(position,1.)).xyz;vTop=(instanceMatrix*vec4(0.,.5,0.,1.)).y;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vL,vTop;varying vec3 vP;uniform vec3 lo,mid,hi;').replace('#include <color_fragment>', `#include <color_fragment>
        vec3 k=mix(mix(lo,mid,smoothstep(0.,.5,vL)),hi,smoothstep(.55,1.,vL));float ao=smoothstep(-.35,1.15,vP.y/max(vTop,.01));diffuseColor.rgb=k*mix(.42,1.,mix(1.,ao,step(vP.y,vTop-.02)));`); };
    let mesh, key, n, m, vals, h, D; const o = new Object3D(), ray = new Raycaster(), pl = new Plane(new Vector3(0, 1, 0), -0.5), hit = new Vector3(), nd = new Vector2();
    const build = () => {
      const p = ctx.params, k = [p.grid, p.data, p.gap].join(); if (k === key) return; key = k; if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.dispose(); }
      vals = p.data ? p.data.split(',').map(Number).filter(Number.isFinite) : null; n = p.grid; m = vals ? Math.ceil(vals.length / n) : n; if (vals) { const mx = Math.max(...vals); vals = vals.map((v) => v / mx); } D = 9 / Math.max(n, m);
      const g = new RoundedBoxGeometry(D * (1 - p.gap), 1, D * (1 - p.gap), 1, D * 0.07); g.setAttribute('lift', new InstancedBufferAttribute(new Float32Array(n * m), 1)); mesh = new InstancedMesh(g, mat, n * m); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; root.add(mesh); h = new Float32Array(n * m);
    };
    const size = () => { const p = ctx.params, ex = Math.min(1, n * D / 9), ez = Math.min(1, m * D / 9); const d = fit(camera, 4.5 * (ex + ez) * (vals ? 0.6 : 0.72), 2.6 * (ex + ez) * (vals ? 0.6 : 0.78) + 1.1 * p.height) / p.zoom; camera.position.set(0.62, 0.62, 0.62).normalize().multiplyScalar(Math.max(d, 8)); camera.lookAt(0, 0.45, 0); camera.userData.at = camera.position.clone(); };
    const update = () => { build(); const c = fxColors(), d = ctx.dark, w = new Color('#fff'); u.lo.value.copy(d ? c.bg.clone().lerp(c[1], 0.65) : c.bg.clone().lerp(w, 0.3).lerp(c[0], 0.12)); u.mid.value.copy(c[1].clone().lerp(c[0], d ? 0.45 : 0.72)); u.hi.value.copy(c[2]).lerp(c[3], 0.12); li.sun.intensity = d ? 2.4 : 2.5; li.sun.color.copy(w).lerp(c[3], 0.25); li.sky.intensity = d ? 0.5 : 1.15; li.sky.groundColor.copy(c.bg); floor.material.color.copy(d ? new Color('#000') : c[1].clone().multiplyScalar(0.35)); if (camera.aspect) size(); };
    update();
    return {
      update, resize: size,
      frame(t, dt) {
        const p = ctx.params, px = ctx.pointer; if (camera.userData.at) { camera.position.copy(camera.userData.at); camera.position.x += (px.x - 0.5) * 0.9; camera.position.z -= (px.x - 0.5) * 0.9; camera.lookAt(0, 0.45, 0); }
        nd.set(px.x * 2 - 1, 1 - px.y * 2); camera.updateMatrixWorld(); ray.setFromCamera(nd, camera); ray.ray.intersectPlane(pl, hit); const lift = mesh.geometry.attributes.lift, k = G.reduced || dt <= 0 ? 1 : 1 - Math.exp(-dt * 7);
        for (let i = 0; i < h.length; i++) {
          const x = (i % n - (n - 1) / 2) * D, z = (Math.floor(i / n) - (m - 1) / 2) * D; let v;
          if (vals) v = vals[i] ?? 0; else { const r = Math.hypot(x + 1.2, z - 0.6), a = noise(x * 0.27 + t * 0.12, z * 0.27 - t * 0.08, t * 0.16) * 1.15, b = Math.sin(r * 1.25 - t * 1.5) * Math.exp(-r * 0.16); v = 0.5 + 0.5 * Math.tanh((a * 1.15 + b * 0.32 - 0.16) * 1.5); }
          const dx = x - hit.x, dz = z - hit.z, over = smooth(2.2, 0, Math.hypot(dx, dz)) * px.over; v = Math.min(1, v + over * (vals ? 0.05 : 0.5)); h[i] += (v - h[i]) * k;
          const y = 0.12 + h[i] * 1.75 * p.height; o.position.set(x, y / 2, z); o.scale.set(1, y, 1); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); lift.array[i] = h[i];
        }
        mesh.instanceMatrix.needsUpdate = true; lift.needsUpdate = true;
      },
      destroy() { li.dispose(); mesh.dispose(); },
    };
  }, { env: true, fov: 22 }),
});
