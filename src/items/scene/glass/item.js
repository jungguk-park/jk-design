import G from '@gyeol/core';
import { scene, Mesh, BufferGeometry, Float32BufferAttribute, PlaneGeometry, ShaderMaterial, Vector2, Vector3, Vector4, Matrix4, Group } from '@gyeol/three';
import { params } from './item.json';
import { NOISE, drag, fit, rng } from '../_kit.js';
const MAXP = 26;
/* A crystal is a list of planes n.x <= d. The mesh and the ray tracer both come from that list. */
const ring = (n, y, d, turn = 0) => Array.from({ length: n }, (_, i) => { const a = (i + turn) / n * Math.PI * 2, v = new Vector3(Math.cos(a), y, Math.sin(a)).normalize(); return [v, d]; });
const jitter = (list, k, seed) => { const r = rng(seed); return list.map(([v, d]) => [new Vector3(v.x + (r() - 0.5) * k, v.y + (r() - 0.5) * k, v.z + (r() - 0.5) * k).normalize(), d * (1 + (r() - 0.5) * k)]); };
const SHAPES = {
  shard: (s) => jitter([...ring(6, 0, 0.62), ...ring(6, 0.62, 1.12, 0.12), ...ring(6, -0.75, 1.04, 0.3)], 0.17, s),
  gem: () => [...ring(8, 0.95, 0.83), ...ring(8, -1.15, 0.8, 0.5), ...ring(8, 0.0, 1.02, 0.5), [new Vector3(0, 1, 0), 0.62]],
  cube: () => [...ring(4, 0, 0.8), [new Vector3(0, 1, 0), 0.8], [new Vector3(0, -1, 0), 0.8], ...ring(4, 0, 1.06, 0.5), ...ring(4, 1, 1.06), ...ring(4, -1, 1.06)],
  prism: () => [...ring(3, 0, 0.56), ...ring(3, 0, 1.03, 0.5), [new Vector3(0, 1, 0), 1.05], [new Vector3(0, -1, 0), 1.05]],
};
const hull = (planes) => {
  const pos = [], nor = [], p = new Vector3(), m = new Matrix4(), rhs = new Vector3(), faces = planes.map(() => []);
  for (let a = 0; a < planes.length; a++) for (let b = a + 1; b < planes.length; b++) for (let c = b + 1; c < planes.length; c++) {
    const [A, B, C] = [planes[a][0], planes[b][0], planes[c][0]]; m.set(A.x, A.y, A.z, 0, B.x, B.y, B.z, 0, C.x, C.y, C.z, 0, 0, 0, 0, 1); if (Math.abs(m.determinant()) < 1e-6) continue;
    p.copy(rhs.set(planes[a][1], planes[b][1], planes[c][1])).applyMatrix4(m.invert()); if (planes.some(([n, d]) => n.dot(p) > d + 1e-5)) continue;
    for (const f of [a, b, c]) if (!faces[f].some((q) => q.distanceToSquared(p) < 1e-9)) faces[f].push(p.clone());
  }
  faces.forEach((f, i) => { if (f.length < 3) return; const n = planes[i][0], o = f.reduce((s, q) => s.add(q), new Vector3()).divideScalar(f.length), u = f[0].clone().sub(o).normalize(), w = n.clone().cross(u);
    f.map((q) => [Math.atan2(q.clone().sub(o).dot(w), q.clone().sub(o).dot(u)), q]).sort((x, y) => x[0] - y[0]).forEach(([, q], j, l) => { const r = l[(j + 1) % l.length][1]; for (const e of [o, q, r]) { pos.push(e.x, e.y, e.z); nor.push(n.x, n.y, n.z); } }); });
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new Float32BufferAttribute(nor, 3)); return g;
};
G.fx('glass', {
  params,
  setup: scene(({ root, scene: sc, camera, ctx, fxColors }) => {
    const u = { t: { value: 0 }, c1: { value: null }, c2: { value: null }, c3: { value: null }, c4: { value: null }, bg: { value: null }, dark: { value: 0 }, ior: { value: 1.5 }, disp: { value: 0.5 }, tint: { value: 0.2 }, half_: { value: new Vector2(4, 3) }, eye: { value: new Vector3() } };
    /* The backdrop is a formula, so a bent ray can look it up exactly instead of sampling a screenshot. */
    const FIELD = `uniform vec3 c1,c2,c3,c4,bg;uniform float t,dark;uniform vec2 half_;${NOISE}
      vec3 field(vec2 p){float s=min(half_.x,half_.y*1.5);vec2 q=p/s;float n=kNoise(vec3(q*1.1,t*.05));
        vec3 c=mix(mix(bg,vec3(1.),.5),bg*.62,dark);
        c=mix(c,mix(c1,bg,.12),smoothstep(.55,-.55,q.y+q.x*.45+n*.5)*.8);
        float disc=length(q-vec2(.42+.05*sin(t*.13),.2));c=mix(c,mix(c3,c4,smoothstep(-.35,.6,q.y-.15*q.x)),smoothstep(.52,.3,disc));
        float low=length((q-vec2(-.55,-.52))*vec2(.8,1.));c=mix(c,c2,smoothstep(.75,.12,low)*.86);
        return c;}`;
    const back = new Mesh(new PlaneGeometry(1, 1), new ShaderMaterial({ uniforms: u, depthWrite: false, vertexShader: 'varying vec2 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xy;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `${FIELD}varying vec2 p;void main(){vec3 c=field(p);gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(kRand(gl_FragCoord.xy)-.5)/200.;
      }` })); back.position.z = -3; back.renderOrder = -1; sc.add(back);
    const STEPS = ctx.low ? 3 : 5, WAVES = ctx.low ? 3 : 7;
    const crystalMat = (planes) => new ShaderMaterial({ uniforms: { ...u, n: { value: planes.length }, pl: { value: Array.from({ length: MAXP }, (_, i) => planes[i] ? new Vector4(planes[i][0].x, planes[i][0].y, planes[i][0].z, planes[i][1]) : new Vector4()) }, inv: { value: new Matrix4() } },
      vertexShader: 'uniform mat4 inv;uniform vec3 eye;varying vec3 P,N,E;void main(){P=position;N=normal;E=(inv*vec4(eye,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `${FIELD}uniform mat4 modelMatrix;uniform float ior,disp,tint;uniform int n;uniform vec4 pl[${MAXP}];varying vec3 P,N,E;
      /* studio around the crystal: backdrop behind, two long softboxes and a dim room elsewhere */
      vec3 room(vec3 o,vec3 d){vec3 w=normalize(mat3(modelMatrix)*d),p=(modelMatrix*vec4(o,1.)).xyz;
        vec3 c;if(w.z<-.06){vec2 h=p.xy+w.xy*((-3.-p.z)/w.z);vec2 lim=half_*1.5;c=field(clamp(h,-lim,lim));c*=mix(1.,.5,smoothstep(.9,1.9,length(h/lim)));}
        else c=mix(mix(bg,c1,.4)*mix(.75,.3,dark),mix(bg,vec3(1.),.6)*mix(.95,.35,dark),smoothstep(-.6,.9,w.y));
        float s1=smoothstep(.11,.05,abs(w.x+w.z*.3+.52))*smoothstep(-.35,.1,w.y)*step(-.25,w.z),s2=smoothstep(.2,.08,length(w.xy-vec2(.62,.58)))*step(-.2,w.z);
        return c+(s1*1.15+s2*1.5)*mix(vec3(1.),c4,.15);}
      float fres(float c,float eta){float r=(1.-eta)/(1.+eta);r*=r;return r+(1.-r)*pow(1.-c,5.);}
      /* round the edges a little: near a neighbouring face the normal leans toward it */
      vec3 bevel(vec3 p,vec3 N0,float w){vec3 r=N0;for(int i=0;i<n;i++){float c=dot(pl[i].xyz,N0);if(c>.9995)continue;float s=(pl[i].w-dot(pl[i].xyz,p))/sqrt(1.-c*c+1e-4);r+=pl[i].xyz*smoothstep(w,0.,s)*.55;}return normalize(r);}
      void main(){vec3 rd=normalize(P-E),Nf=bevel(P,normalize(N),.035);float cv=clamp(dot(-rd,Nf),0.,1.),F=fres(cv,ior);vec3 sum=vec3(0.),wsum=vec3(0.);
        for(int k=0;k<${WAVES};k++){float l=float(k)/float(${WAVES - 1});vec3 wv=max(vec3(1.-abs(l-.12)*2.6,1.-abs(l-.5)*2.7,1.-abs(l-.88)*2.6),0.);float e=ior+(l-.5)*disp*.16;
          vec3 o=P,d=refract(rd,Nf,1./e);float keep=1.,path=0.;vec3 got=vec3(0.);
          for(int b=0;b<${STEPS};b++){float tm=1e3;vec3 nn=vec3(0.);for(int i=0;i<n;i++){float dn=dot(pl[i].xyz,d);if(dn>1e-4){float q=(pl[i].w-dot(pl[i].xyz,o))/dn;if(q>1e-4&&q<tm){tm=q;nn=pl[i].xyz;}}}
            if(tm>1e2)break;o+=d*tm;path+=tm;vec3 nb=bevel(o,nn,.03);vec3 r=refract(d,-nb,e);if(dot(r,r)>.01){float f=fres(abs(dot(r,nb)),e);got+=keep*(1.-f)*room(o,r)*exp(-path*tint*(1.-mix(c1,vec3(1.),.25))*1.1);keep*=f;}
            if(keep<.03)break;d=reflect(d,nn);}
          got+=keep*mix(bg,c1,.3)*.5;sum+=got*wv;wsum+=wv;}
        vec3 c=sum/wsum*(1.-F)+room(P,reflect(rd,Nf))*F;float edge=length(Nf-normalize(N));c+=edge*mix(.22,.35,dark)*mix(vec3(1.),c4,.2);gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(kRand(gl_FragCoord.xy)-.5)/200.;
      }` });
    let parts = [], key; const grip = drag(ctx, { lo: -0.6, hi: 0.6 });
    const add = (planes, x, y, z, s, i) => { const m = new Mesh(hull(planes), crystalMat(planes)); m.userData = { x, y, z, i }; m.scale.setScalar(s); m.position.set(x, y, z); root.add(m); parts.push(m); };
    const update = () => {
      const p = ctx.params, c = fxColors(); u.c1.value = c[0]; u.c2.value = c[1]; u.c3.value = c[2]; u.c4.value = c[3]; u.bg.value = c.bg; u.dark.value = ctx.dark ? 1 : 0; u.ior.value = p.ior; u.disp.value = p.dispersion; u.tint.value = p.tint;
      if (key !== p.shape + p.count) { key = p.shape + p.count; parts.forEach((m) => { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); }); parts = []; add(SHAPES[p.shape](5), 0, 0, 0, 1, 0);
        const spots = [[-1.5, 0.72, -0.7, 0.24], [1.42, -0.62, -0.3, 0.3], [1.3, 1, -1.1, 0.16], [-1.25, -0.95, 0.2, 0.15], [-2.1, -0.2, -1, 0.2], [2.15, 0.35, -1, 0.17], [0.55, 1.42, -0.9, 0.12], [-0.5, -1.45, -0.5, 0.13]];
        spots.slice(0, p.count).forEach(([x, y, z, s], i) => add(SHAPES[p.shape](i + 11), x, y, z, s, i + 1)); }
    };
    update();
    return {
      update, resize(w, h) { camera.position.z = fit(camera, 1.35, ctx.params.shape === 'shard' ? 2.15 : 1.62); const k = Math.tan(camera.fov * Math.PI / 360) * (camera.position.z + 3); u.half_.value.set(k * w / h, k); back.scale.set(k * w / h * 2.3, k * 2.3, 1); root.position.x = ctx.params.x * Math.max(0, Math.tan(camera.fov * Math.PI / 360) * camera.position.z * w / h - 1.3); },
      frame(t, dt) {
        u.t.value = t; grip.step(dt); const x = ctx.pointer.x - 0.5, y = ctx.pointer.y - 0.5; camera.position.x = x * 0.5; camera.position.y = -y * 0.4; camera.lookAt(0, 0, 0); u.eye.value.copy(camera.position);
        for (const m of parts) { const d = m.userData, i = d.i; m.rotation.set(0.14 + Math.sin(t * 0.21 + i) * 0.12 + grip.pitch + i * 0.7, t * (i ? 0.5 : 0.32) + grip.yaw + i, 0.2 + i * 0.5 + Math.sin(t * 0.17) * 0.06); m.position.set(d.x, d.y + Math.sin(t * 0.5 + i * 1.7) * 0.06, d.z); m.updateMatrixWorld(); m.material.uniforms.inv.value.copy(m.matrixWorld).invert(); }
      },
      destroy() { grip.dispose(); },
    };
  }, { fov: 30, tone: false, alpha: false }),
});
