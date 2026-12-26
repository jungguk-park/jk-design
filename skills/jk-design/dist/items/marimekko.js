(()=>{var X=Object.create;var F=Object.defineProperty;var _=Object.getOwnPropertyDescriptor;var J=Object.getOwnPropertyNames;var K=Object.getPrototypeOf,R=Object.prototype.hasOwnProperty;var N=(t,e)=>()=>{try{return e||t((e={exports:{}}).exports,e),e.exports}catch(n){throw e=0,n}};var Q=(t,e,n,o)=>{if(e&&typeof e=="object"||typeof e=="function")for(let a of J(e))!R.call(t,a)&&a!==n&&F(t,a,{get:()=>e[a],enumerable:!(o=_(e,a))||o.enumerable});return t};var x=(t,e,n)=>(n=t!=null?X(K(t)):{},Q(e||!t||!t.__esModule?F(n,"default",{value:t,enumerable:!0}):n,t));var q=N((rt,B)=>{B.exports=window.Gyeol});var E=N((at,H)=>{H.exports=window.Gyeol.lib.chart});var c=x(q(),1),m=x(E(),1);var L=x(q(),1),Z=x(E(),1),j=t=>`lch(from ${t} calc((52 - l) * 9999) 0 0)`;var S=(t,e,n)=>t.el.getAttribute(e)||n,U=t=>(t||"").split(",").map(e=>e.trim()).filter(Boolean),G=t=>t==null||t===""||isNaN(t)?null:+t;var y=(t,e=0)=>(t*100).toFixed(e).replace(/\.0+$/,"")+"%",O=t=>{let e=t.data,n=Object.keys(e[0]||{}),o=i=>e.some(g=>typeof g[i]=="number")&&e.every(g=>g[i]==null||g[i]===""||typeof g[i]=="number"),a=S(t,"x")||n.find(i=>!o(i))||n[0],s=U(S(t,"y"));return{x:a,y:s.length?s:n.filter(i=>i!==a&&o(i))}};var V=t=>{let e=t.svg.parentNode,n=()=>{let o=t.el,a="var(--gy-bg)";for(;o;o=o.parentElement){let s=getComputedStyle(o).backgroundColor;if((s==="transparent"?0:+(s.match(/\/\s*([\d.]+)\)/)||s.match(/rgba\([^)]*,\s*([\d.]+)\)/)||[0,1])[1])>=.6){a=s.replace(/\s*\/\s*[\d.]+\)/,")");break}}e.style.setProperty("--ground",a)};n(),document.addEventListener("gy:theme",n),t.off(()=>document.removeEventListener("gy:theme",n))};var Y=t=>t.svg.replaceWith(L.default.h("p",{class:"gy-chart-empty"},S(t,"empty","표시할 데이터가 없습니다"))),W=(t,e)=>(t.svg.before(e),e);var C=(t,e,n=!0)=>{let o=a=>e.forEach(s=>s.nodes.forEach(i=>i&&i.classList.toggle("is-dim",a!=null&&(typeof a=="function"?!a(s.key):s.key!==a))));return n&&t.svg.parentNode.querySelectorAll(".gy-chart-key").forEach((a,s)=>{e[s]&&(a.addEventListener("pointerenter",()=>o(e[s].key)),a.addEventListener("pointerleave",()=>o(null)))}),e.forEach(a=>(a.on||[]).forEach(s=>{s.addEventListener("pointerenter",()=>o(a.key)),s.addEventListener("pointerleave",()=>o(null)),s.matches(".gy-mark")&&(s.addEventListener("focus",()=>o(a.key)),s.addEventListener("blur",()=>o(null)))})),o};L.default.css("chart-kit",`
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
`);var I={};c.default.chart("marimekko",{params:I,height:t=>Math.round(c.default.clamp(t*.48,300,420)),render(t){V(t);let{x:e,y:n}=O(t),o=t.data.map(r=>({n:String(r[e]),v:n.map(l=>Math.max(0,G(r[l])||0))})).map(r=>({...r,sum:m.d3.sum(r.v)})).filter(r=>r.sum),a=m.d3.sum(o,r=>r.sum),s=3,i=t.W-s*(o.length-1),g=38,v=t.H-24,P=v-g,z=n.map(r=>({key:r,nodes:[],on:[]})),h=0;if(!a)return Y(t);let d=o.some(r=>t.measure(r.n,13)*1.06>r.sum/a*i);d&&W(t,c.default.h("ol",{class:"gy-ch-cols"},o.map((r,l)=>c.default.h("li",{},c.default.h("b",{},String(l+1)),r.n,c.default.h("span",{},t.val(r.sum)))))),o.forEach((r,l)=>{let u=r.sum/a*i,D=v,T=y(r.sum/a),b=(0,m.s)("g");t.svg.append(b),t.svg.append(t.text(h,d?29:13,d?String(l+1):r.n,{"text-anchor":"start",class:"gy-ax is-strong",style:"font-size:13px"}),t.text(h,29,!d&&t.measure(t.val(r.sum))<u?t.val(r.sum):"",{"text-anchor":"start"})),t.measure(T)<u&&t.svg.append(t.text(h+u/2,t.H-6,T)),r.v.forEach((p,$)=>{if(!p)return;let k=p/r.sum*P,M=D-k,w=t.color($,n.length),f=(0,m.s)("g",{},(0,m.s)("rect",{x:h,y:M,width:u,height:Math.max(1,k-2),rx:3,fill:w})),A=y(p/r.sum);k>24&&t.measure(A)+14<u&&f.append(t.text(h+8,M+17,A,{"text-anchor":"start",class:"gy-ax is-strong",style:`fill:${j(w)}`})),t.inspect(f,()=>[r.n,[{color:w,label:n[$],value:p},{label:"이 열에서",value:y(p/r.sum,1)},{label:"전체에서",value:y(p/a,1)}]]),b.append(f),z[$].nodes.push(f),D=M}),t.grow(b,"y",v,l*90),h+=u+s}),t.legend(n.map((r,l)=>({label:r,color:t.color(l,n.length)}))),C(t,z)}});})();
