(()=>{var I=Object.create;var D=Object.defineProperty;var P=Object.getOwnPropertyDescriptor;var W=Object.getOwnPropertyNames;var Y=Object.getPrototypeOf,C=Object.prototype.hasOwnProperty;var z=(t,e)=>()=>{try{return e||t((e={exports:{}}).exports,e),e.exports}catch(r){throw e=0,r}};var _=(t,e,r,n)=>{if(e&&typeof e=="object"||typeof e=="function")for(let a of W(e))!C.call(t,a)&&a!==r&&D(t,a,{get:()=>e[a],enumerable:!(n=P(e,a))||n.enumerable});return t};var d=(t,e,r)=>(r=t!=null?I(Y(t)):{},_(e||!t||!t.__esModule?D(r,"default",{value:t,enumerable:!0}):r,t));var x=z((U,R)=>{R.exports=window.Gyeol});var v=z((tt,F)=>{F.exports=window.Gyeol.lib.chart});var k=d(x(),1),i=d(v(),1);var y=d(x(),1),N=d(v(),1);var b=(t,e)=>`color-mix(in oklab, ${t} ${e}%, var(--ground, var(--gy-surface)))`;var T=(t,e,r)=>t.el.getAttribute(e)||r,J=t=>(t||"").split(",").map(e=>e.trim()).filter(Boolean),$=t=>t==null||t===""||isNaN(t)?null:+t;var j=t=>{let e=t.data,r=Object.keys(e[0]||{}),n=o=>e.some(g=>typeof g[o]=="number")&&e.every(g=>g[o]==null||g[o]===""||typeof g[o]=="number"),a=T(t,"x")||r.find(o=>!n(o))||r[0],s=J(T(t,"y"));return{x:a,y:s.length?s:r.filter(o=>o!==a&&n(o))}};var Z=t=>{let e=t.svg.parentNode,r=()=>{let n=t.el,a="var(--gy-bg)";for(;n;n=n.parentElement){let s=getComputedStyle(n).backgroundColor;if((s==="transparent"?0:+(s.match(/\/\s*([\d.]+)\)/)||s.match(/rgba\([^)]*,\s*([\d.]+)\)/)||[0,1])[1])>=.6){a=s.replace(/\s*\/\s*[\d.]+\)/,")");break}}e.style.setProperty("--ground",a)};r(),document.addEventListener("gy:theme",r),t.off(()=>document.removeEventListener("gy:theme",r))};var B=(t,e,r,n=12)=>{if(e=String(e),t.measure(e,n)<=r)return e;let a=[...e];for(;a.length>1&&t.measure(a.join("")+"…",n)>r;)a.pop();return a.length>1?a.join("").trimEnd()+"…":""};var H=(t,e,r,n=t.animate)=>{if(!n||y.default.reduced)return r(1);r(0);let a=y.default.tween(e,s=>r(Math.max(0,s)));t.off(()=>a.cancel())};y.default.css("chart-kit",`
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
`);var G={max:{type:"number",default:100,desc:"한 바퀴(270도)의 값. 0이면 최댓값"},highlight:{type:"string",default:"",desc:"강조할 항목"}};k.default.chart("radial-bar",{params:G,height:t=>Math.min(360,t),render(t){Z(t);let{x:e,y:r}=j(t),n=t.data.slice(0,7),a=t.params.max||i.d3.max(n,l=>$(l[r[0]])),s=t.H/2-4,o=t.W/2,g=t.H/2,M=Math.min(26,s*.72/n.length),c=M*.62,w=Math.PI*1.5,q=t.params.highlight,X=(l,m)=>i.d3.arc()({innerRadius:l-c,outerRadius:l,startAngle:0,endAngle:m}),E=(0,i.s)("g",{transform:`translate(${o},${g})`});t.svg.append(E),n.forEach((l,m)=>{let h=s-m*M,u=$(l[r[0]])||0,S=!q||q===String(l[e]),p=S?t.color(0):"var(--gy-text-3)",A=(0,i.s)("path",{fill:S?p:b(p,55)}),f=t.val(u),L=(0,i.s)("g",{},(0,i.s)("path",{d:i.d3.arc().cornerRadius(c/2)({innerRadius:h-c,outerRadius:h,startAngle:0,endAngle:w}),fill:b(p,13)}),A,t.text(-10,-h+c/2+4.5,`${B(t,l[e],o-24-t.measure(f))}`,{"text-anchor":"end",dx:-t.measure(f)-8,class:"gy-ax is-2"}),t.text(-10,-h+c/2+4.5,f,{"text-anchor":"end",class:"gy-ax is-strong"})),O=i.d3.arc().cornerRadius(4);H(t,900+m*110,V=>A.setAttribute("d",O({innerRadius:h-c,outerRadius:h,startAngle:0,endAngle:Math.max(.02,w*k.default.clamp(u/a)*V)}))),t.inspect(L,()=>[l[e],[{color:p,label:r[0],value:u},{label:"기준 대비",value:(u/a*100).toFixed(0)+"%"}]]),E.append(L)})}});})();
