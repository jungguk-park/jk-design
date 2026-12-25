import G from '@gyeol/core';
import { scene, Mesh, BufferGeometry, BufferAttribute, CatmullRomCurve3, ShaderMaterial, Vector3, Color, DoubleSide, Group } from '@gyeol/three';
import { params } from './item.json';
import { NOISE, drag, fit, scrolled, smooth, wall } from '../_kit.js';
const TAU = Math.PI * 2, SEG = 420, ACROSS = 14, V = (x, y, z) => new Vector3(x, y, z);
const many = (n, f) => Array.from({ length: n }, (_, i) => V(...f(i / (n - 1))));
const PATHS = {
  /* one breath circle, open at the end */
  circle: () => many(26, (t) => { const a = -2.2 - t * TAU * 0.94, r = 1.42 + 0.1 * Math.sin(t * 5) - t * 0.08; return [Math.cos(a) * r * 1.03, Math.sin(a) * r, Math.sin(t * 6.5 + 0.4) * 0.28]; }),
  swirl: () => many(34, (t) => { const a = t * TAU * 1.62 + 2.4, r = 0.3 + t * 1.5; return [Math.cos(a) * r * 1.35 + t * 0.35, Math.sin(a) * r * 0.86, Math.cos(a * 1.3) * 0.5 * (0.4 + t)]; }),
  wave: () => many(24, (t) => [(t - 0.5) * 5.4, Math.sin(t * 9.6 + 0.4) * 0.72 * (1 - t * 0.42), Math.cos(t * 9.6) * 0.75]),
  loop: () => many(30, (t) => { const s = t * 2 - 1; return [s * 2.6 + 1.5 * Math.sin(t * TAU), -0.95 * Math.cos(t * TAU) + 0.2 * s, Math.sin(t * TAU) * 0.55]; }),
};
G.fx('ink-brush-3d', {
  params,
  setup: scene((api) => {
    const { root, camera, ctx, fxColors } = api, u = { t: { value: 0 }, ink: { value: new Color() }, tip: { value: new Color() }, lit: { value: new Color() }, draw: { value: 1 }, dry: { value: 0.5 }, len: { value: 6 }, dark: { value: 0 }, seed: { value: 1 }, w: { value: 0.5 } }, body = new Group(); root.add(body);
    const head = `uniform float t,seed;varying vec2 q;varying vec3 n,e;vec3 sway(vec3 p){return p+vec3(0.,sin(p.x*.8+t*.6)*.05,sin(p.x*.9+p.y*.7-t*.5)*.1);}`;
    /* hairs run along the stroke; each one gives out at its own moment as the brush dries */
    const hair = `uniform float draw,dry,len,w;float cover(vec2 q,float soft){float s=q.x,v=q.y;float fv=fwidth(v);float strand=kNoise(vec3(v*26.,s*len*.5,seed))*smoothstep(.14,.06,fv)+.55*kNoise(vec3(v*64.,s*len*1.1,seed+7.))*smoothstep(.055,.022,fv);float edge=1.-abs(v)-.11*kNoise(vec3(s*len*5.,sign(v)*3.,seed))-.05*kNoise(vec3(s*len*19.,v,seed));
      float tired=mix(-.1,1.,smoothstep(.12,1.,s))*mix(.25,1.05,dry)+.3*kNoise(vec3(s*len*1.3,v*1.6,seed+2.))*dry-.12+smoothstep(.55,1.,abs(v))*.22*dry;float bare=strand+.62-tired*1.05,fw=min(fwidth(bare),.5)*.7;float body=smoothstep(-soft-fw,soft+.1+fw,bare);
      float from=s*len/w-(1.-sqrt(max(0.,1.-v*v*.96)))*.8-.09*kNoise(vec3(v*9.,1.,seed));float last=1.-s-.07*(kNoise(vec3(v*15.,5.,seed))+.35);float lead=draw*1.06-s-.025*kNoise(vec3(v*19.,2.,seed))-.018*v*v;return body*smoothstep(0.,.06+soft,from)*smoothstep(0.,.02+soft*.03,last)*smoothstep(0.,.05+soft,edge)*smoothstep(0.,.006+soft*.03,lead);}`;
    const mat = new ShaderMaterial({ uniforms: u, transparent: true, side: DoubleSide, vertexShader: `${head}void main(){q=uv;vec4 m=modelViewMatrix*vec4(sway(position),1.);e=m.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*m;}`,
      fragmentShader: `${NOISE}uniform vec3 ink,tip,lit;uniform float dark,seed;varying vec2 q;varying vec3 n,e;${hair}
        void main(){float a=cover(q,.04);if(a<.02)discard;vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.),W=normalize(-e);float r0=kNoise(vec3(q.y*42.,q.x*len*.6,seed+4.)),r1=kNoise(vec3(q.y*42.+.7,q.x*len*.6,seed+4.));vec3 side=normalize(cross(N,normalize(dFdx(e)*dFdy(q.y)-dFdy(e)*dFdx(q.y)+1e-6)));N=normalize(N+side*(r1-r0)*.7);
        vec3 L=normalize(vec3(-.45,.7,.6)),Hh=normalize(L+W);float dif=.5+.5*dot(N,L),sp=pow(max(dot(N,Hh),0.),38.);float wet=1.-smoothstep(.1,.85,q.x);
        vec3 c=mix(ink,tip,smoothstep(.35,1.,q.x+.22*kNoise(vec3(q.x*len,q.y*3.,seed))));c*=mix(mix(.62,.86,dark),1.12,dif)*(1.+r0*.22);c*=gl_FrontFacing?1.:.78;c+=lit*sp*mix(.12,.42,wet);gl_FragColor=vec4(c,a);\n#include <colorspace_fragment>\n}` });
    const shade = new ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: DoubleSide, vertexShader: `${head}void main(){q=uv;vec4 p=modelMatrix*vec4(sway(position),1.);float z=p.z+1.5;p.xy+=vec2(.26,-.34)*z*.62;p.z=-1.5;n=vec3(0.);e=vec3(z);gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader: `${NOISE}uniform float seed,dark;varying vec2 q;varying vec3 e;${hair}void main(){float a=cover(q,.42)*smoothstep(1.,.45,abs(q.y));gl_FragColor=vec4(0.,.02,.03,a*mix(.13,.34,dark)*smoothstep(3.6,.4,e.x));}` });
    const strip = new Mesh(new BufferGeometry(), mat), cast = new Mesh(strip.geometry, shade); strip.frustumCulled = cast.frustumCulled = false; cast.renderOrder = -1; body.add(cast, strip);
    const lap = wall(); let key, hw = 2, hh = 1.5, drawn = 0, prog = 0, stop = null, was;
    const build = () => {
      const p = ctx.params, k = [p.path, p.width].join(); if (k === key) return; key = k; const raw = p.path.includes(';') ? p.path.split(';').map((s) => s.split(',').map(Number)).filter((a) => a.length > 1 && a.every(Number.isFinite)).map(([x, y, z = 0]) => V(x, y, z)) : null;
      const curve = new CatmullRomCurve3(raw && raw.length > 1 ? raw : (PATHS[p.path] || PATHS.circle)(), false, 'centripetal'), L = curve.getLength(), w = 0.36 * p.width; u.len.value = L; u.w.value = w;
      const P = curve.getSpacedPoints(SEG), pos = new Float32Array((SEG + 1) * (ACROSS + 1) * 3), nor = new Float32Array(pos.length), uv = new Float32Array((SEG + 1) * (ACROSS + 1) * 2), idx = [], T = V(0, 0, 0), S = V(0, 0, 0), N = V(0, 0, 0), Z = V(0, 0, 1); hw = hh = 0;
      for (let i = 0; i <= SEG; i++) {
        const s = i / SEG; T.copy(P[Math.min(SEG, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize(); S.crossVectors(Z, T).normalize(); const roll = Math.sin(s * 7.3 + 0.6) * 0.5; N.crossVectors(T, S).normalize(); S.multiplyScalar(Math.cos(roll)).addScaledVector(N, Math.sin(roll)); N.crossVectors(T, S).normalize();
        /* press down, travel, lift */
        const wide = w * (0.62 + 0.5 * smooth(0, 0.07, s) - 0.22 * smooth(0.08, 0.3, s) + 0.16 * Math.sin(s * 9)) * (1 - 0.62 * smooth(0.8, 1, s)); hw = Math.max(hw, Math.abs(P[i].x) + wide); hh = Math.max(hh, Math.abs(P[i].y) + wide);
        for (let j = 0; j <= ACROSS; j++) { const v = j / ACROSS * 2 - 1, q = i * (ACROSS + 1) + j, cup = (1 - v * v) * 0.16 * wide; pos.set([P[i].x + S.x * v * wide + N.x * cup, P[i].y + S.y * v * wide + N.y * cup, P[i].z + S.z * v * wide + N.z * cup], q * 3); const a = N.clone().addScaledVector(S, v * 0.32).normalize(); nor.set([a.x, a.y, a.z], q * 3); uv.set([s, v], q * 2); if (i < SEG && j < ACROSS) idx.push(q, q + 1, q + ACROSS + 1, q + 1, q + ACROSS + 2, q + ACROSS + 1); }
      }
      const g = strip.geometry; g.setIndex(idx); g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('normal', new BufferAttribute(nor, 3)); g.setAttribute('uv', new BufferAttribute(uv, 2)); drawn = 0;
    };
    const size = () => { if (camera.aspect) camera.position.z = fit(camera, hw + 0.25, hh + 0.28) + 0.5; }, grip = drag(ctx, { lo: -0.35, hi: 0.35, gain: 0.004 });
    const update = () => { const p = ctx.params, c = fxColors(), w = new Color('#fff'); build(); u.ink.value.copy(api.col(p.tint)); u.tip.value.copy(p.tip ? api.col(p.tip) : u.ink.value); if (ctx.dark && p.tint === 'fx-2') u.ink.value.lerp(c[0], 0.35); u.lit.value.copy(w).lerp(c[3], 0.2); u.dry.value = p.dry; u.dark.value = ctx.dark ? 1 : 0; u.seed.value = p.seed; if (p.scroll && !stop) stop = scrolled(ctx, (v) => { prog = v; }); if (!p.scroll && stop) { stop(); stop = null; } size(); };
    update();
    return {
      update, resize: size,
      frame(t, dt) {
        dt = Math.max(0, dt); u.t.value = t; grip.step(dt); const p = ctx.params, x = ctx.pointer.x - 0.5, y = ctx.pointer.y - 0.5;
        if (p.progress >= 0) u.draw.value = p.progress; else if (stop) u.draw.value = G.reduced ? Math.max(prog, 0.001) : u.draw.value + (prog - u.draw.value) * (1 - Math.exp(-dt * 9)); else { drawn = G.reduced ? 1 : Math.min(1, drawn + lap() / p.duration); u.draw.value = drawn * drawn * (3 - 2 * drawn); }
        /* depth sorting is not needed: later parts of the stroke are laid over earlier ones */
        body.rotation.set(grip.pitch + y * 0.22, grip.yaw + x * 0.45 + (G.reduced ? 0 : Math.sin(t * 0.3) * 0.1), 0);
      },
      destroy() { stop && stop(); grip.dispose(); },
    };
  }, { tone: false, fov: 28 }),
});
