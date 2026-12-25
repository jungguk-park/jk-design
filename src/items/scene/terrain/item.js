import G from '@gyeol/core';
import { scene, Mesh, PlaneGeometry, ShaderMaterial, Vector2, Vector3 } from '@gyeol/three';
import { params } from './item.json';
import { NOISE, scrolled } from '../_kit.js';
const W = 72, L = 64, CELL = 0.27;
G.fx('terrain', {
  params, start: 20,
  setup: scene(({ scene: sc, camera, ctx, fxColors }) => {
    const u = { t: { value: 0 }, off: { value: new Vector2() }, height: { value: 1 }, mist: { value: 0 }, lines: { value: 0 }, seed: { value: 0 }, dark: { value: 0 }, sunOn: { value: 1 }, aspect: { value: 1 }, sun: { value: new Vector3() }, sunUv: { value: new Vector2(0.5, 0.2) },
      c1: { value: null }, c2: { value: null }, c3: { value: null }, c4: { value: null }, bg: { value: null } };
    /* one sky function: the horizon the far ridges melt into is the same colour as the sky behind them */
    const SKY = `uniform vec3 c1,c2,c3,c4,bg;uniform float dark,aspect,sunOn,mist;uniform vec2 sunUv;
      vec3 sky(vec2 s){float h=smoothstep(.42,1.,s.y);vec3 lo=mix(mix(bg,vec3(1.),.35),mix(bg,c2,.5),dark),hi=mix(mix(bg,c1,.42),bg*.55,dark);vec3 c=mix(lo,hi,h);
      vec2 d=(s-sunUv)*vec2(aspect,1.);float g=exp(-dot(d,d)*mix(9.,14.,dark));return mix(c,mix(c4,mix(c4,c1,.3),dark),g*mix(.62,.32,dark)*(.35+.65*sunOn));}`;
    const HEIGHT = `uniform float height,seed;
      float H(vec2 p){vec3 q=vec3(p*.115,seed*7.31);float a=1.,s=0.,prev=1.;float warp=kNoise(q*.8+9.)*.9;q.xy+=warp;
        for(int i=0;i<OCT;i++){float r=1.-abs(kNoise(q)*1.9);r*=r;s+=r*a*prev;prev=clamp(r*1.35,0.,1.);q=q*2.07+vec3(1.7,9.2,.4);a*=.46;}
        float path=smoothstep(.3,7.5,abs(p.x+sin(p.y*.09)*2.2));return (s-.62)*3.5*height*mix(.16,1.,path);}
`;
    const back = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 s;void main(){s=uv;gl_Position=vec4(position.xy,1.,1.);}',
      fragmentShader: `${SKY}${NOISE}uniform float t;varying vec2 s;void main(){vec3 c=sky(s);vec2 d=(s-sunUv)*vec2(aspect,1.);float r=length(d),w=fwidth(r);float disc=smoothstep(.074+w,.074-w,r)*sunOn;
      vec3 sc=mix(mix(c3,c4,smoothstep(.09,-.09,d.y)*.35),mix(c4,vec3(1.),.35)*(.88+.16*kFbm(vec3(d*26.,2.),4)),dark);c=mix(c,sc,disc*.96);
      float cl=smoothstep(.02,.5,kFbm(vec3(s.x*aspect*1.6+t*.012,s.y*9.,t*.02),4)+.08);c=mix(c,mix(bg,vec3(1.),.45*(1.-dark)),cl*.3*smoothstep(.95,.6,s.y));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(kRand(gl_FragCoord.xy)-.5)/200.;
      }` }));
    back.frustumCulled = false; back.renderOrder = -1; sc.add(back);
    const geo = new PlaneGeometry(W, L, Math.round(W / CELL / (ctx.low ? 1.6 : 1)), Math.round(L / CELL / (ctx.low ? 1.6 : 1))); geo.rotateX(-Math.PI / 2);
    const land = new Mesh(geo, new ShaderMaterial({ uniforms: u, defines: { OCT: 6, FINE: ctx.low ? 0 : 1 }, vertexShader: `${NOISE}uniform vec2 off;${HEIGHT}varying vec3 w,n;varying float dist;
      void main(){vec3 p=position;vec2 g=p.xz+off;float e=.16;p.y=H(g);n=vec3(p.y-H(g+vec2(e,0.)),e,p.y-H(g+vec2(0.,e)));w=vec3(g.x,p.y,g.y);vec4 q=viewMatrix*vec4(p.x,p.y,p.z,1.);dist=-q.z;gl_Position=projectionMatrix*q;}`,
      fragmentShader: `${SKY}${NOISE}${HEIGHT}uniform float t,lines;uniform vec3 sun;varying vec3 w,n;varying float dist;uniform vec2 res;
      void main(){vec3 N=normalize(n);float hy=w.y;
        /* near ground gets its relief per pixel, so the mesh can stay coarse */
        if(FINE==1&&dist<22.){float e=.03+dist*.004;hy=H(w.xz);vec3 q=normalize(vec3(hy-H(w.xz+vec2(e,0.)),e,hy-H(w.xz+vec2(0.,e))));float k=smoothstep(22.,14.,dist);N=normalize(mix(N,q,k*.85));hy=mix(w.y,hy,k);}
        vec2 s=gl_FragCoord.xy/res;float l=dot(N,sun),d=smoothstep(-.35,.85,l),steep=1.-N.y;
        vec3 rock=mix(mix(c2,c1,.12)*.62,mix(bg,c2,.42)*.9,dark),lit=mix(mix(c1,c4,.42),mix(mix(c2,c1,.42),bg,.25),dark);
        float grain=kFbm(vec3(w.xz*2.6,w.y*5.),3);vec3 c=mix(rock,lit,d*(.78+grain*.7)-steep*.18);
        c=mix(c,mix(c4,vec3(1.),.4)*mix(1.,.8,dark),smoothstep(1.7,3.4,w.y/height+grain*1.3)*d*mix(.55,.4,dark));
        float y=hy*4.2,f=abs(fract(y-.5)-.5)/fwidth(y);float big=abs(fract(y/5.-.5)-.5)/fwidth(y/5.);c=mix(c,mix(vec3(1.),c4,.5+.3*dark),lines*mix(1.,.6,dark)*(smoothstep(1.1,.25,f)*.38+smoothstep(1.5,.4,big)*.5)*smoothstep(34.,8.,dist));
        vec3 air=sky(vec2(s.x,max(s.y,.5)));
        float drift=kFbm(vec3(w.xz*.17+vec2(t*.05,0.),t*.04),3)*1.6;float pool=smoothstep(1.35,-1.2,w.y/height+drift)*mist*smoothstep(1.5,11.,dist);
        float far=1.-exp(-pow(dist/mix(34.,17.,mist),1.7));c=mix(c,air,clamp(max(far,pool*.95),0.,1.));gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(kRand(gl_FragCoord.xy)-.5)/200.;
      }` }));
    u.res = { value: new Vector2() }; land.material.uniforms.res = u.res; back.material.uniforms.res = u.res;
    land.frustumCulled = false; land.position.z = 0; sc.add(land);
    let p = 0; const stop = scrolled(ctx, (x) => { p = x; });
    const update = () => { const c = fxColors(), q = ctx.params; u.c1.value = c[0]; u.c2.value = c[1]; u.c3.value = c[2]; u.c4.value = c[3]; u.bg.value = c.bg; u.dark.value = ctx.dark ? 1 : 0; u.height.value = q.height; u.mist.value = q.mist; u.lines.value = q.lines; u.seed.value = q.seed; u.sunOn.value = q.sun ? 1 : 0; };
    update(); const look = new Vector3();
    return {
      update,
      resize(w, h) { u.aspect.value = w / h; u.res.value.set(ctx.canvas.width, ctx.canvas.height); camera.fov = w < h ? 62 : 46; camera.updateProjectionMatrix(); },
      frame(t) {
        u.t.value = t; const q = ctx.params, go = -t * 0.9, cell = L / geo.parameters.heightSegments, cx = W / geo.parameters.widthSegments, mx = (ctx.pointer.x - 0.5) * 2.4;
        /* the grid only jumps by whole cells, so vertices never swim over the ridges */
        const gz = Math.round(go / cell) * cell, x = -Math.sin((go - 4) * 0.09) * 2.2 + mx, gx = Math.round(x / cx) * cx, s = (p - 0.5) * q.scroll;
        u.off.value.set(gx, gz - 25); land.position.set(0, 0, 0);
        const y = 2.75 * Math.max(0.75, q.height) + s * 1.8 + (0.5 - ctx.pointer.y) * 0.5;
        camera.position.set(x - gx, y, go - gz + 25); look.set(x - gx - mx * 0.5, y - 0.75 - s * 0.7, camera.position.z - 10); camera.lookAt(look);
        const a = 0.62; u.sunUv.value.set(0.7 - ctx.pointer.x * 0.04 + 0.02, u.aspect.value < 1 ? 0.8 : 0.79 - s * 0.12); u.sun.value.set(0.75, a, -0.42).normalize();
      },
      destroy() { stop(); },
    };
  }, { fov: 46, tone: false, alpha: false }),
});
