import G from '@gyeol/core';
import { scene, Points, Mesh, Group, PlaneGeometry, BufferGeometry, BufferAttribute, ShaderMaterial, Color, CustomBlending, OneFactor, OneMinusSrcAlphaFactor, DoubleSide } from '@gyeol/three';
import { params } from './item.json';
import { NOISE, drag, fit, rng } from '../_kit.js';
const TAU = Math.PI * 2, R = 3.2;
G.fx('galaxy', {
  params,
  setup: scene((api) => {
    const { scene: sc, root, camera, ctx, fxColors, col } = api, disc = new Group(); root.add(disc);
    const u = { t: { value: 0 }, px: { value: 1 }, dark: { value: 0 }, arms: { value: 2 }, wind: { value: 3 }, size: { value: 1 }, c1: { value: new Color() }, c2: { value: new Color() }, c3: { value: new Color() }, c4: { value: new Color() }, ink: { value: new Color() } };
    /* dark pages add light, light pages lay down ink: premultiplied colour with alpha 0..1 does both in one blend mode */
    const mat = (o) => new ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, depthTest: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, ...o });
    const OUT = 'void put(vec3 c,float a,float k){ gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n gl_FragColor=vec4(gl_FragColor.rgb*a,a*mix(1.,k,dark)); }';
    /* gas between the stars, drawn on the plane of the disc */
    const gas = new Mesh(new PlaneGeometry(R * 2.3, R * 2.3), mat({ side: DoubleSide, vertexShader: 'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float arms,wind,dark,t;uniform vec3 c1,c2,c3,c4;varying vec2 q;${NOISE}${OUT}
      void main(){float r=length(q)/${R.toFixed(1)},a=atan(q.y,q.x);float ph=arms*(a-wind*log(r*3.+.35));float arm=.5+.5*cos(ph),lane=.5+.5*cos(ph+1.15);vec2 s=q*rad2(r);float n=kFbm(vec3(s*1.5,3.),5)*1.6+.5,f=kFbm(vec3(s*4.6,9.),4)*1.6+.5;
        float d=pow(arm,1.7)*smoothstep(1.12,.25,r)*smoothstep(.02,.3,r)*(.25+n*.95);d*=1.-.8*smoothstep(.45,1.,lane)*smoothstep(.3,.75,f)*smoothstep(.95,.3,r);float core=exp(-r*r*22.)*.95+exp(-r*6.5)*.55;
        vec3 c=mix(mix(c2,c1,clamp(n,0.,1.)),c4,smoothstep(.42,.06,r));c=mix(c,c3,smoothstep(.66,.95,f)*smoothstep(.4,.8,arm)*.65*smoothstep(.12,.3,r));c=mix(c,mix(c4,vec3(1.),.5*dark),clamp(core,0.,1.)*.8);
        put(c,clamp(d*mix(.55,.46,dark)+core*mix(.7,.62,dark),0.,1.),.35);}`.replace(NOISE, NOISE + 'mat2 rad2(float r){float k=-1.1*log(r*3.+.35),c=cos(k),s=sin(k);return mat2(c,-s,s,c);}') }));
    gas.renderOrder = 1; gas.rotation.x = -Math.PI / 2; disc.add(gas);
    const dots = mat({ vertexShader: `uniform float px,size,t,dark;uniform vec3 c1,c2,c3,c4,ink;attribute vec4 a;varying vec3 v;varying float al,soft;void main(){vec4 m=modelViewMatrix*vec4(position,1.);float z=-m.z;gl_Position=projectionMatrix*m;float s=a.y*size*px/max(z,.05);soft=smoothstep(5.,16.,s);gl_PointSize=clamp(s,1.15,46.);
        vec3 c=a.x<1.?mix(c4,vec3(1.),.35*dark):a.x<2.?mix(c1,vec3(1.),.45*dark):a.x<3.?mix(c2,c1,.5+.5*a.z):c3;v=mix(mix(c,ink,.35),c,dark);float tw=1.-.3*step(.93,a.z)*(.5+.5*sin(t*1.7+a.w*40.));al=min(s/1.15,1.)*tw*mix(1.,.34,soft)*smoothstep(.15,.9,z);}`,
      fragmentShader: `uniform float dark;varying vec3 v;varying float al,soft;${OUT}void main(){float r=length(gl_PointCoord*2.-1.);float k=mix(smoothstep(1.,.45,r),pow(max(1.-r,0.),1.6),soft);put(v,k*al*mix(.8,.92,dark),.4);}` });
    const stars = new Points(new BufferGeometry(), dots), far = new Points(new BufferGeometry(), dots); stars.frustumCulled = far.frustumCulled = false; stars.renderOrder = 2; far.renderOrder = 0; disc.add(stars); sc.add(far);
    const fill = (pts, n, one) => { const p = new Float32Array(n * 3), a = new Float32Array(n * 4); for (let i = 0; i < n; i++) one(i, p, a); pts.geometry.dispose(); pts.geometry = new BufferGeometry(); pts.geometry.setAttribute('position', new BufferAttribute(p, 3)); pts.geometry.setAttribute('a', new BufferAttribute(a, 4)); };
    let key;
    const make = () => {
      const p = ctx.params, k = [p.arms, p.wind, p.count, p.seed].join(); if (k === key) return; key = k; u.arms.value = p.arms; u.wind.value = p.wind; const r = rng(p.seed * 97 + 5), g = () => r() + r() + r() - 1.5, n = Math.round(p.count * (ctx.low ? 0.5 : 1));
      fill(stars, n, (i, q, a) => {
        const bulge = r() < 0.2, bx = g() * 0.17, by = g() * 0.11, bz = g() * 0.17, tight = Math.pow(r(), 0.6), d = bulge ? Math.hypot(bx, bz) * tight : 0.1 + 0.98 * Math.pow(r(), 0.72), loose = r() < 0.3;
        const th = bulge ? Math.atan2(bz, bx) : loose ? r() * TAU : p.wind * Math.log(d * 3 + 0.35) + Math.floor(r() * p.arms) * TAU / p.arms + g() * (0.62 - d * 0.1) * 1.7 / p.arms, h = bulge ? by * tight * 1.6 : g() * 0.045 * (1 + d);
        q[i * 3] = Math.cos(th) * d * R; q[i * 3 + 1] = h * R * 0.62; q[i * 3 + 2] = -Math.sin(th) * d * R;
        const w = r(), knot = !bulge && !loose && w > 0.93; a[i * 4] = bulge || (d < 0.3 && w < 0.6) ? 0.5 : knot ? 3.5 : w < 0.34 ? 1.5 : 2.5; a[i * 4 + 1] = (0.0085 + 0.022 * Math.pow(r(), 9)) * (knot ? 1.7 : 1); a[i * 4 + 2] = r(); a[i * 4 + 3] = r();
      });
      fill(far, 1300, (i, q, a) => { const z = r() * 2 - 1, t = r() * TAU, s = Math.sqrt(1 - z * z), d = 16 + r() * 22; q[i * 3] = Math.cos(t) * s * d; q[i * 3 + 1] = z * d; q[i * 3 + 2] = Math.sin(t) * s * d; a[i * 4] = r() * 2.99; a[i * 4 + 1] = 0.03 + 0.09 * Math.pow(r(), 8); a[i * 4 + 2] = r(); a[i * 4 + 3] = r(); });
    };
    const grip = drag(ctx, { lo: -0.6, hi: 0.8, gain: 0.005 }); let turn = 0, base = 9;
    /* the whole disc fits at zoom 1, whatever the angle */
    const size = () => { if (!camera.aspect) return; const k = Math.abs(ctx.params.tilt) * Math.PI / 180, q = Math.abs(ctx.params.roll) * Math.PI / 180, hh = R * Math.sin(k) + 0.45; base = fit(camera, R * Math.cos(q) + hh * Math.sin(q), hh * Math.cos(q) + R * Math.sin(q) * 0.9) + R * Math.cos(k) * 0.7; u.px.value = ctx.canvas.height / (2 * Math.tan(camera.fov * Math.PI / 360)); };
    const update = () => { const c = fxColors(); make(); size(); [u.c1, u.c2, u.c3, u.c4].forEach((x, i) => x.value.copy(c[i])); u.ink.value.copy(col('text')); u.dark.value = ctx.dark ? 1 : 0; u.size.value = ctx.params.size; far.visible = ctx.params.stars; };
    update();
    return {
      update,
      resize: size,
      frame(t, dt) {
        const p = ctx.params, x = ctx.pointer.x - 0.5, y = ctx.pointer.y - 0.5, tall = camera.aspect < 1.1; grip.step(dt); u.t.value = t; if (!G.reduced) turn += Math.max(0, dt) * p.speed * 0.045;
        disc.rotation.y = turn + p.turn * Math.PI / 180; const h = G.clamp(p.tilt * Math.PI / 180 + grip.pitch - y * 0.14, -1.55, 1.55), yaw = grip.yaw + x * 0.24, d = base / p.zoom;
        root.rotation.z = p.roll * Math.PI / 180; camera.position.set(Math.sin(yaw) * Math.cos(h) * d, Math.sin(h) * d, Math.cos(yaw) * Math.cos(h) * d); camera.lookAt(0, 0, 0); far.rotation.y = -turn * 0.1;
        /* shift the picture, not the camera: the galaxy keeps its shape beside the text */
        const W = ctx.width, H = ctx.height, sx = tall ? 0 : p.x * W / 2, sy = (p.y + (tall ? Math.abs(p.x) * 0.8 : 0)) * H / 2; sx || sy ? camera.setViewOffset(W, H, -sx, sy, W, H) : camera.view && camera.clearViewOffset();
      },
      destroy() { grip.dispose(); },
    };
  }, { fov: 40, tone: false, antialias: false }),
});
