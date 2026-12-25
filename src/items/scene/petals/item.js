import G from '@gyeol/core';
import { scene, Mesh, PlaneGeometry, InstancedBufferGeometry, InstancedBufferAttribute, ShaderMaterial, DoubleSide, Vector2, Vector3 } from '@gyeol/three';
import { params } from './item.json';
import { NOISE, rng } from '../_kit.js';
G.fx('petals', {
  params, start: 14,
  setup: scene(({ root, camera, ctx, fxColors }) => {
    const u = { t: { value: 0 }, wind: { value: 0.5 }, gust: { value: 0 }, size: { value: 1 }, clear: { value: 0 }, kind: { value: 0 }, dark: { value: 0 }, box: { value: new Vector3(6, 4, 7) }, ca: { value: null }, cb: { value: null }, cc: { value: null }, air: { value: null } };
    const mat = new ShaderMaterial({ uniforms: u, transparent: true, side: DoubleSide, depthWrite: false,
      vertexShader: `${NOISE}uniform float t,wind,gust,size,clear,kind;uniform vec3 box;attribute vec4 a,b;varying vec2 q;varying vec3 n,w;varying float blur,vis,tone;
      mat3 rot(vec3 x,float r){float c=cos(r),s=sin(r);x=normalize(x);vec3 k=x*(1.-c);return mat3(k.x*x+vec3(c,s*x.z,-s*x.y),k.y*x+vec3(-s*x.z,c,s*x.x),k.z*x+vec3(s*x.y,-s*x.x,c));}
      void main(){q=position.xy*2.;float fall=.42+.3*a.w,sway=t*(1.1+b.x*.8)+b.y*40.;
        /* a falling leaf swings: it slides sideways while flat and drops fast while edge-on */
        vec3 c=(a.xyz*2.-1.)*box;c.y-=t*fall+.16*sin(sway*2.);c.x+=t*wind*(.45+.55*b.z)+gust*(.5+b.z)+.42*sin(sway);c.z+=.3*cos(sway*.7);
        vec3 flow=vec3(kNoise(c*.35+vec3(0.,t*.15,0.)),kNoise(c.yzx*.35+vec3(t*.15,0.,9.)),0.);c+=flow*vec3(1.3,.8,0.);c=mod(c+box,box*2.)-box;
        c.xy+=normalize(c.xy+.001)*clear*3.*exp(-dot(c.xy*vec2(.5,.95),c.xy*vec2(.5,.95))*.9);
        vec3 p=position;float r2=dot(q,q);p.z+=(kind<.5?.2:.1)*r2*(.5+b.w)+q.x*q.x*.1*sin(sway*1.3);p.xy*=kind<.5?1.:1.25;
        mat3 R=rot(vec3(b.x-.5,.35,b.y-.5),sway*(.8+.6*b.w)+sin(sway))*rot(vec3(0.,0.,1.),b.z*6.28+t*.25);vec3 wp=c+R*p*(.25+.13*a.w)*size;
        vec3 N=vec3(-q.x*.7*(.5+b.w),-q.y*.5*(.5+b.w),1.);n=normalize(R*N);vec4 v=viewMatrix*vec4(wp,1.);w=v.xyz;float z=-v.z;
        float foc=9.;blur=clamp(abs(z-foc)/(z<foc?3.4:9.),0.,1.);blur*=blur;vis=smoothstep(1.6,3.,z)*smoothstep(1.,.86,abs(c.y)/box.y);tone=b.z;gl_Position=projectionMatrix*v;}`,
      fragmentShader: `uniform vec3 ca,cb,cc,air;uniform float kind,dark;varying vec2 q;varying vec3 n,w;varying float blur,vis,tone;
      float petal(vec2 p){p.y+=.08;float y=p.y*.5+.5;float half_=.62*pow(max(sin(3.1416*pow(clamp(y,0.,1.),.78)),0.),.72);float d=abs(p.x)-half_;d=max(d,-(length(vec2(p.x,p.y-.94))-.16));return max(d,abs(p.y)-.92);}
      float ginkgo(vec2 p){vec2 k=p-vec2(0.,-.42);float r=length(k),an=atan(k.x,k.y);float rim=1.12+.05*sin(an*13.)+.03*sin(an*29.)-.34*exp(-an*an*60.);float d=max(r-rim,(abs(an)-1.02)*max(r,.1));float stem=max(abs(p.x+.05*sin(p.y*4.))-.028,max(p.y+.36,-p.y-.98));return min(d,stem);}
      void main(){float d=kind<.5?petal(q):ginkgo(q);float e=fwidth(d)+blur*.5;float al=smoothstep(e*.5,-e*(.5+blur*.4),d);if(al<.004)discard;
        vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.),V=normalize(-w),L=normalize(vec3(-.45,.8,.45));float df=dot(N,L),thru=max(-df,0.),li=.62+.45*max(df,0.)+.34*thru;
        float base=kind<.5?smoothstep(-.2,-1.,q.y):smoothstep(.2,1.1,length(q-vec2(0.,-.42)));vec3 c=kind<.5?mix(mix(ca,cb,tone*.4),cb,base*.75):mix(mix(cb,ca,.35+tone*.5),ca,base*.6);
        float an=kind<.5?q.x*9./(1.25-q.y*.5):atan(q.x,q.y+.42)*34.;float vein=pow(abs(sin(an*3.1416)),7.);c*=1.-vein*.1*(1.-blur);c=mix(c,cc,kind<.5?0.:smoothstep(.75,1.,tone)*.3);
        c*=li*1.06;c+=cb*thru*.12;c=mix(c,vec3(1.),pow(1.-abs(dot(N,V)),4.)*.35);c+=pow(max(dot(reflect(-L,N),V),0.),20.)*.16;
        float far=smoothstep(8.,20.,-w.z);c=mix(c,air,far*mix(.45,.5,dark));gl_FragColor=vec4(c,al*vis*mix(1.,.52,blur));
      #include <colorspace_fragment>
      }` });
    let mesh, n, gust = 0;
    const update = () => {
      const p = ctx.params, c = fxColors(), w = c[0].clone().setRGB(1, 1, 1), d = ctx.dark, g = p.kind === 'ginkgo'; u.wind.value = p.wind; u.size.value = p.size; u.clear.value = p.clear; u.kind.value = g ? 1 : 0; u.dark.value = d ? 1 : 0;
      u.ca.value = g ? c[3].clone().lerp(c[2], 0.12) : c[2].clone().lerp(w, 0.86); u.cb.value = g ? c[3].clone().lerp(c[2], 0.42) : c[2].clone().lerp(w, 0.28); u.cc.value = c[0]; u.air.value = c.bg;
      const k = Math.round(ctx.low ? p.count * 0.6 : p.count); if (k === n) return; n = k; if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); }
      const s = new PlaneGeometry(1, 1, 5, 6), q = new InstancedBufferGeometry(); q.index = s.index; q.attributes.position = s.attributes.position; const r = rng(9), a = [], b = [], z = Array.from({ length: n }, () => r()).sort((x, y) => x - y);
      for (let i = 0; i < n; i++) { a.push(r(), r(), z[i], r()); b.push(r(), r(), r(), r()); } q.setAttribute('a', new InstancedBufferAttribute(new Float32Array(a), 4)); q.setAttribute('b', new InstancedBufferAttribute(new Float32Array(b), 4)); q.instanceCount = n; mesh = new Mesh(q, mat); mesh.frustumCulled = false; root.add(mesh);
    };
    update();
    return { update, resize(w, h) { const k = Math.tan(camera.fov * Math.PI / 360) * 11; u.box.value.set(Math.max(k * w / h, 2.2), k * 1.15, 7); }, frame(t, dt) { u.t.value = t; gust += ctx.pointer.vx * dt * 1.4 * ctx.pointer.over; u.gust.value = gust; camera.position.x = (ctx.pointer.x - 0.5) * 0.5; } };
  }, { fov: 38, z: 9, tone: false }),
});
