(()=>{var C=Object.create;var L=Object.defineProperty;var I=Object.getOwnPropertyDescriptor;var P=Object.getOwnPropertyNames;var _=Object.getPrototypeOf,J=Object.prototype.hasOwnProperty;var D=(t,e)=>()=>{try{return e||t((e={exports:{}}).exports,e),e.exports}catch(a){throw e=0,a}};var K=(t,e,a,i)=>{if(e&&typeof e=="object"||typeof e=="function")for(let o of P(e))!J.call(t,o)&&o!==a&&L(t,o,{get:()=>e[o],enumerable:!(i=I(e,o))||i.enumerable});return t};var d=(t,e,a)=>(a=t!=null?C(_(t)):{},K(e||!t||!t.__esModule?L(a,"default",{value:t,enumerable:!0}):a,t));var k=D((Q,F)=>{F.exports=window.Gyeol});var M=D((U,T)=>{T.exports=window.Gyeol.lib.chart});var q=d(k(),1),f=d(M(),1);var N=d(k(),1),j=d(M(),1);var A=(t,e,a)=>t.el.getAttribute(e)||a,w=t=>(t||"").split(",").map(e=>e.trim()).filter(Boolean),H=t=>t==null||t===""||isNaN(t)?null:+t;var Z=t=>{let e=t.data,a=Object.keys(e[0]||{}),i=n=>e.some(s=>typeof s[n]=="number")&&e.every(s=>s[n]==null||s[n]===""||typeof s[n]=="number"),o=A(t,"x")||a.find(n=>!i(n))||a[0],l=w(A(t,"y"));return{x:o,y:l.length?l:a.filter(n=>n!==o&&i(n))}};var B=t=>{let e=t.svg.parentNode,a=()=>{let i=t.el,o="var(--gy-bg)";for(;i;i=i.parentElement){let l=getComputedStyle(i).backgroundColor;if((l==="transparent"?0:+(l.match(/\/\s*([\d.]+)\)/)||l.match(/rgba\([^)]*,\s*([\d.]+)\)/)||[0,1])[1])>=.6){o=l.replace(/\s*\/\s*[\d.]+\)/,")");break}}e.style.setProperty("--ground",o)};a(),document.addEventListener("gy:theme",a),t.off(()=>document.removeEventListener("gy:theme",a))},O=(t,e,a)=>{t.W=e,t.H=a,t.svg.setAttribute("viewBox",`0 0 ${e} ${a}`),t.svg.setAttribute("width",e),t.svg.setAttribute("height",a)};N.default.css("chart-kit",`
.gy-chart-svg .is-dim{opacity:.14}
.gy-chart-svg .is-near{opacity:1}
.gy-chart-svg .is-near .gy-ax{fill:var(--gy-text)}
.gy-chart-svg [class],.gy-chart-svg path,.gy-chart-svg g{transition:opacity 160ms}
.gy-ax.is-name{font-size:14px;fill:var(--gy-text)}
.gy-ax.is-big{font-weight:var(--gy-fw-display);fill:var(--gy-text);font-variant-numeric:normal;letter-spacing:-.02em}
.gy-ax.is-2{fill:var(--gy-text-2)}
.gy-ch-halo{paint-order:stroke;stroke:var(--ground,var(--gy-surface));stroke-width:4px;stroke-linejoin:round}
.gy-ch-ring{stroke:var(--ground,var(--gy-surface));stroke-width:2}
.gy-dot{stroke:var(--ground,var(--gy-surface))}
.gy-chart-key i.is-ring{border-radius:50%;background:none;border:2px solid var(--k)}
.gy-ch-ref{stroke:var(--gy-text-2);stroke-width:1.5;stroke-dasharray:6 4;fill:none}
.gy-ch-lead{stroke:color-mix(in oklab,var(--gy-line-2) 65%,transparent);stroke-width:1;fill:none}
.gy-ch-ramp{display:flex;align-items:center;gap:.6rem;font-size:var(--gy-fs-xs);color:var(--gy-text-2);font-variant-numeric:tabular-nums}
.gy-ch-ramp i{width:min(9rem,40%);height:8px;border-radius:4px}
.gy-ch-ramp .is-seq{background:linear-gradient(90deg in oklab,var(--gy-seq-0),var(--gy-seq-1))}
.gy-ch-ramp .is-div{background:linear-gradient(90deg in oklab,var(--gy-div-neg),var(--gy-div-mid),var(--gy-div-pos))}
.gy-ch-cols{display:flex;flex-wrap:wrap;gap:.2rem .9rem;margin:0;padding:0;list-style:none;font-size:var(--gy-fs-sm);color:var(--gy-text)}
.gy-ch-cols b{margin-inline-end:.35rem;font-variant-numeric:tabular-nums}
.gy-ch-cols span{margin-inline-start:.35rem;color:var(--gy-text-3)}
.gy-ch-crumbs{display:flex;flex-wrap:wrap;align-items:center;gap:.15rem;min-height:2rem;font-size:var(--gy-fs-sm)}
.gy-ch-crumbs button{border:0;background:none;padding:.3rem .5rem;margin-inline-start:-.5rem;border-radius:var(--gy-r-sm);color:var(--gy-primary-text);font-weight:var(--gy-fw-medium)}
.gy-ch-crumbs button:hover{background:var(--gy-primary-soft)}
.gy-ch-crumbs i{width:.9rem;height:.9rem;color:var(--gy-text-3);margin-inline-end:.5rem}.gy-ch-crumbs svg{display:block}
.gy-ch-crumbs span{font-weight:var(--gy-fw-bold)}
.gy-ch-ctl{display:flex;align-items:center;gap:var(--gy-sp-3);font-size:var(--gy-fs-sm);color:var(--gy-text-2)}
.gy-ch-ctl button{display:grid;place-items:center;width:2.75rem;height:2.75rem;flex:none;border:var(--gy-border) solid var(--gy-line-2);border-radius:var(--gy-r-control);background:var(--gy-surface);color:var(--gy-text)}
.gy-ch-ctl button:hover{background:var(--gy-surface-2)}
.gy-ch-ctl button svg{width:1.1rem;height:1.1rem}
.gy-ch-ctl input{flex:1;min-width:0;accent-color:var(--gy-primary);height:2.75rem;margin:0;background:none}
/* Firefox paints its own track light in dark mode too */
.gy-ch-ctl input::-moz-range-track{height:4px;border-radius:2px;background:color-mix(in oklab,var(--gy-text) 22%,transparent)}
.gy-ch-ctl input::-moz-range-progress{height:4px;border-radius:2px;background:var(--gy-primary)}
.gy-ch-ctl input::-moz-range-thumb{box-sizing:border-box;width:1rem;height:1rem;border:2px solid var(--gy-primary);border-radius:50%;background:var(--gy-overlay)}
@media (prefers-reduced-motion:reduce){.gy-chart-svg [class],.gy-chart-svg path,.gy-chart-svg g{transition:none}}
`);var W={max:{type:"number",default:76,min:20,max:140,step:2,desc:"가장 큰 글자 크기(px)"},highlight:{type:"string",default:"",desc:"강조할 낱말, 쉼표로"}};q.default.chart("wordcloud",{params:W,height:t=>Math.round(q.default.clamp(t*.5,260,420)),render(t){B(t);let{x:e,y:a}=Z(t),i=t.data.map(r=>({w:String(r[e]),v:Math.max(0,H(r[a[0]])||0)})).sort((r,h)=>h.v-r.v).slice(0,80),o=w(t.params.highlight),l=f.d3.scaleSqrt(f.d3.extent(i,r=>r.v),[13,Math.min(t.params.max,t.W/7)]),n=[],s=t.W,G=Math.min(2.6,s/t.H),x=[];i.forEach((r,h)=>{let c=Math.min(l(r.v),s*.9/(t.measure(r.w,1)*1.08+.22)),u=t.measure(r.w,c)*1.08+c*.22,m=c*1.02;for(let p=0;p<1400;p++){let S=p*.32+h,z=p*.42,b=s/2+Math.cos(S)*z*G*.8,$=t.H/2+Math.sin(S)*z,g=[b-u/2,$-m/2,b+u/2,$+m/2];if(!(g[0]<0||g[2]>s||g[1]<0||g[3]>t.H)&&!n.some(y=>g[0]<y[2]&&g[2]>y[0]&&g[1]<y[3]&&g[3]>y[1])){n.push(g),x.push({...r,f:c,cx:b,cy:$});break}}});let v=Math.min(...n.map(r=>r[1])),V=Math.max(...n.map(r=>r[3])),[E,Y]=f.d3.extent(x,r=>r.f);x.forEach((r,h)=>{let c=(r.f-E)/(Y-E||1),u=o.includes(r.w),m=t.text(r.cx,r.cy-v+r.f*.36,r.w,{style:`font-size:${r.f.toFixed(1)}px;font-weight:${Math.round(480+c*260)};letter-spacing:-.02em;fill:${u?"var(--gy-accent-text)":o.length?`color-mix(in oklab, var(--gy-text) ${Math.round(35+c*45)}%, var(--gy-text-3))`:`color-mix(in oklab, var(--gy-primary-text) ${Math.round(15+c*85)}%, var(--gy-text-3))`}`});t.inspect(m,()=>[r.w,[{label:a[0],value:r.v}]]),t.svg.append(m),t.animate&&(m.style.transformOrigin=`${r.cx}px ${r.cy-v}px`,m.animate([{opacity:0,transform:"scale(.6)"},{opacity:1,transform:"none"}],{duration:520,delay:h*22,easing:"cubic-bezier(.22,.8,.24,1)",fill:"backwards"}))}),O(t,s,Math.ceil(V-v+4))}});})();
