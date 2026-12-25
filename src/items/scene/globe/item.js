import G from '@gyeol/core';
import { scene, Mesh, SphereGeometry, PlaneGeometry, CircleGeometry, InstancedBufferGeometry, InstancedBufferAttribute, TubeGeometry, CubicBezierCurve3, ShaderMaterial, Vector3, Vector4, Group } from '@gyeol/three';
import { params } from './item.json';
import { N, LAND } from './land.js';
import { drag, fit, pins, named } from '../_kit.js';
const D = Math.PI / 180, GA = Math.PI * (3 - Math.sqrt(5)), MAXP = 8;
const at = (lat, lng, r = 1) => new Vector3(Math.cos(lat * D) * Math.sin(lng * D), Math.sin(lat * D), Math.cos(lat * D) * Math.cos(lng * D)).multiplyScalar(r);
const pair = (s) => s.split(',').map(Number);
const near = (a) => ((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;

G.fx('globe', {
  params,
  setup: scene((api) => {
    const { scene: sc, root, camera, ctx, fxColors } = api, tilt = new Group(), u = {
      t: { value: 0 }, dotSize: { value: 1 }, c1: { value: null }, c2: { value: null }, c3: { value: null }, c4: { value: null }, bg: { value: null }, dark: { value: 0 },
      sun: { value: new Vector3(-0.55, 0.62, 0.56).normalize() }, hubs: { value: Array.from({ length: MAXP }, () => new Vector4()) },
    };
    root.add(tilt);
    /* halo behind the ball */
    const halo = new Mesh(new PlaneGeometry(4, 4), new ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform vec3 c1,c4;uniform vec3 sun;uniform float dark;varying vec2 p;void main(){float r=length(p),side=.5+.5*dot(normalize(p+1e-4),normalize(sun.xy));float a=exp(-max(r-1.,0.)*mix(7.5,5.5,side))*smoothstep(2.,1.2,r);gl_FragColor=vec4(mix(c1,c4,side*.45),a*mix(.5,.62,dark)*(.25+.75*side));
      #include <colorspace_fragment>
      }` }));
    halo.renderOrder = -2; sc.add(halo);
    /* the ball itself: matte, lit from one side, with a thin fresnel rim */
    const ball = new Mesh(new SphereGeometry(0.992, 96, 64), new ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 n,w;void main(){vec4 q=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;w=q.xyz;gl_Position=projectionMatrix*q;}',
      fragmentShader: `uniform vec3 c1,c2,c4,bg,sun;uniform float dark;varying vec3 n,w;void main(){vec3 N=normalize(n),V=normalize(-w);float l=dot(N,sun),f=pow(1.-max(dot(N,V),0.),3.2),d=smoothstep(-.5,.95,l);
      vec3 hi=mix(mix(bg,vec3(1.),.72),mix(bg,c2,.55),dark),lo=mix(mix(bg,c2,.3),bg*.42,dark);vec3 c=mix(lo,hi,d);c+=pow(max(dot(reflect(-sun,N),V),0.),14.)*mix(.1,.09,dark);c=mix(c,mix(c1,c4,.25+.4*d),f*mix(.5,.85,dark)*(.25+.75*d));gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }` }));
    root.add(ball);
    /* land: one small disc per point, lying on the surface */
    const raw = atob(LAND), dirs = [];
    for (let i = 0; i < N; i++) if (raw.charCodeAt(i >> 3) >> (i & 7) & 1) { const y = 1 - 2 * (i + 0.5) / N, r = Math.sqrt(1 - y * y), a = i * GA; dirs.push(Math.sin(a) * r, y, Math.cos(a) * r); }
    const g = new InstancedBufferGeometry(), c = new CircleGeometry(1, ctx.low ? 6 : 9); g.index = c.index; g.attributes.position = c.attributes.position; g.setAttribute('dir', new InstancedBufferAttribute(new Float32Array(dirs), 3)); g.instanceCount = dirs.length / 3;
    const land = new Mesh(g, new ShaderMaterial({ uniforms: u, transparent: true, vertexShader: `uniform float t,dotSize;uniform vec4 hubs[${MAXP}];uniform vec3 sun;attribute vec3 dir;varying float lit,sig,rim;
      void main(){vec3 e=normalize(cross(vec3(0.,1.,.0001),dir)),n=cross(dir,e);sig=0.;
      for(int i=0;i<${MAXP};i++){if(hubs[i].w<=0.)continue;float d=acos(clamp(dot(dir,hubs[i].xyz),-1.,1.)),ph=fract(t*.16+hubs[i].w),r=ph*.62;sig+=exp(-pow((d-r)*24.,2.))*(1.-ph)*smoothstep(0.,.08,ph);}
      sig=min(sig,1.);vec3 p=dir*(1.+sig*.014)+(e*position.x+n*position.y)*.0088*dotSize*(1.+sig*.7);
      vec4 q=modelViewMatrix*vec4(p,1.);vec3 N=normalize(normalMatrix*dir);lit=smoothstep(-.45,.9,dot(N,sun));rim=max(dot(N,normalize(-q.xyz)),0.);gl_Position=projectionMatrix*q;}`,
      fragmentShader: `uniform vec3 c1,c2,c3,c4;uniform float dark;varying float lit,sig,rim;void main(){vec3 a=mix(c2,c1,mix(.12,.8,dark)),b=mix(mix(c2,c1,.45),mix(c1,c4,.5),dark);vec3 c=mix(a*mix(1.,.5,dark),b,lit);c=mix(c,c3,sig*.9);gl_FragColor=vec4(c,smoothstep(.02,.3,rim));
      #include <colorspace_fragment>
      }` }));
    tilt.add(land);
    /* routes: a faint full track and a bright pulse running along it */
    let arcs = [], marks = [], arcKey;
    const labels = [...ctx.host.querySelectorAll('[data-at]')].map((el) => ({ el, dir: at(...pair(el.dataset.at)), p: new Vector3() })), pin = pins(ctx, camera, labels, { gap: 9 });
    const routeMat = (seed, len) => new ShaderMaterial({ uniforms: { ...u, seed: { value: seed }, len: { value: len } }, transparent: true, depthWrite: false, vertexShader: 'varying vec2 k;void main(){k=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float t,seed,len,dark;uniform vec3 c3,c4;varying vec2 k;void main(){float h=fract(t*.22/max(len,.5)+seed)*1.5-.05,d=h-k.x;float tail=smoothstep(.42,0.,d)*step(0.,d),head=smoothstep(.03,0.,abs(d));vec3 c=mix(c3,mix(c3,c4,dark*.6),tail);gl_FragColor=vec4(c+head*mix(.0,.35,dark),mix(.32,.36,dark)+tail*.68+head);
      #include <colorspace_fragment>
      }` });
    const build = () => {
      const p = ctx.params, key = p.arcs; if (key === arcKey) return; arcKey = key;
      [...arcs, ...marks].forEach((m) => { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); }); arcs = []; marks = [];
      const list = p.arcs ? p.arcs.split(';').filter((s) => s.includes('>')).map((s) => s.split('>').map((q) => at(...pair(q)))) : labels.slice(1).map((l) => [labels[0].dir, l.dir]);
      const ends = new Map();
      list.forEach(([a, b], i) => {
        const ang = a.angleTo(b), lift = 1 + ang * 0.42 + 0.03, m1 = a.clone().lerp(b, 0.28).normalize().multiplyScalar(lift), m2 = a.clone().lerp(b, 0.72).normalize().multiplyScalar(lift);
        const m = new Mesh(new TubeGeometry(new CubicBezierCurve3(a, m1, m2, b), 56, 0.0042, 6), routeMat((i * 0.381) % 1, ang)); m.renderOrder = 3; tilt.add(m); arcs.push(m);
        for (const q of [a, b]) ends.set(q.toArray().map((x) => x.toFixed(3)).join(), q);
      });
      labels.forEach((l) => ends.set(l.dir.toArray().map((x) => x.toFixed(3)).join(), l.dir));
      let n = 0; u.hubs.value.forEach((h) => h.set(0, 0, 0, 0));
      for (const q of ends.values()) {
        if (n < MAXP) u.hubs.value[n].set(q.x, q.y, q.z, 0.01 + (n * 0.29) % 1); n++;
        const m = new Mesh(new CircleGeometry(0.017, 24), new ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: 'varying vec2 p;void main(){p=position.xy/.017;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform vec3 c3,bg;uniform float dark;varying vec2 p;void main(){float r=length(p),w=fwidth(r);gl_FragColor=vec4(mix(c3,mix(vec3(1.),bg,dark),smoothstep(.42+w,.42-w,r)),smoothstep(1.,1.-w,r));
      #include <colorspace_fragment>
      }` }));
        m.position.copy(q).multiplyScalar(1.004); m.lookAt(q.clone().multiplyScalar(3)); m.renderOrder = 2; tilt.add(m); marks.push(m);
      }
    };
    if (labels.length) named(ctx.host);
    const grip = drag(ctx, { lo: -1.1, hi: 1.1, gain: 0.005 });
    let toLat, toLng, lat, lng, spin = 0;
    const update = () => {
      const p = ctx.params, c = fxColors(); u.c1.value = c[0]; u.c2.value = c[1]; u.c3.value = c[2]; u.c4.value = c[3]; u.bg.value = c.bg; u.dark.value = ctx.dark ? 1 : 0; u.dotSize.value = p.dot;
      if (p.lat !== toLat || p.lng !== toLng) { if (toLat !== undefined) { spin = near(spin + grip.yaw); grip.yaw = grip.toYaw = grip.v = grip.pitch = grip.toPitch = 0; lng = near(lng + spin - p.lng * D) + p.lng * D; spin = 0; } toLat = p.lat; toLng = p.lng; if (lat === undefined || G.reduced) { lat = toLat * D; lng = toLng * D; } }
      build(); if (camera.aspect) size();
    };
    const size = () => { const z = ctx.params.zoom; camera.position.z = Math.max(fit(camera, 1.28, 1.24) / z, 2.2); root.position.y = z > 1.25 ? -(z - 1.25) * 0.85 : 0; halo.position.y = root.position.y; };
    update();
    const world = new Vector3();
    return {
      resize() { size(); pin.measure(); }, update,
      frame(t, dt) {
        u.t.value = t; grip.step(dt); const k = 1 - Math.exp(-dt * 2.2);
        lat += (toLat * D - lat) * k; lng += (toLng * D - lng) * k; if (!grip.held && grip.idle > 1.2) spin += dt * ctx.params.spin * (G.reduced ? 0 : 1);
        tilt.rotation.set(G.clamp(lat + grip.pitch, -1.3, 1.3), 0, 0); tilt.rotation.order = 'XYZ'; tilt.rotation.y = -lng + spin + grip.yaw;
        root.updateMatrixWorld(true);
        for (const l of labels) { l.p.copy(l.dir).multiplyScalar(1.01); tilt.localToWorld(l.p); world.copy(l.dir).transformDirection(tilt.matrixWorld); const face = world.dot(camera.position.clone().sub(l.p).normalize()); l.show = G.clamp((face - 0.02) * 7); }
        pin.place(dt);
      },
      destroy() { grip.dispose(); pin.clear(); },
    };
  }, { fov: 30, tone: false }),
});
