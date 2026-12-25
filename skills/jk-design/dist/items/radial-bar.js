(()=>{var I=Object.create;var D=Object.defineProperty;var P=Object.getOwnPropertyDescriptor;var W=Object.getOwnPropertyNames;var Y=Object.getPrototypeOf,C=Object.prototype.hasOwnProperty;var R=(t,e)=>()=>{try{return e||t((e={exports:{}}).exports,e),e.exports}catch(r){throw e=0,r}};var _=(t,e,r,a)=>{if(e&&typeof e=="object"||typeof e=="function")for(let n of W(e))!C.call(t,n)&&n!==r&&D(t,n,{get:()=>e[n],enumerable:!(a=P(e,n))||a.enumerable});return t};var d=(t,e,r)=>(r=t!=null?I(Y(t)):{},_(e||!t||!t.__esModule?D(r,"default",{value:t,enumerable:!0}):r,t));var x=R((U,T)=>{T.exports=window.Gyeol});var v=R((tt,F)=>{F.exports=window.Gyeol.lib.chart});var M=d(x(),1),i=d(v(),1);var y=d(x(),1),j=d(v(),1);var $=(t,e)=>`color-mix(in oklab, ${t} ${e}%, var(--ground, var(--gy-surface)))`;var N=(t,e,r)=>t.el.getAttribute(e)||r,J=t=>(t||"").split(",").map(e=>e.trim()).filter(Boolean),b=t=>t==null||t===""||isNaN(t)?null:+t;var z=t=>{let e=t.data,r=Object.keys(e[0]||{}),a=o=>e.some(g=>typeof g[o]=="number")&&e.every(g=>g[o]==null||g[o]===""||typeof g[o]=="number"),n=N(t,"x")||r.find(o=>!a(o))||r[0],s=J(N(t,"y"));return{x:n,y:s.length?s:r.filter(o=>o!==n&&a(o))}};var Z=t=>{let e=t.svg.parentNode,r=()=>{let a=t.el,n="var(--gy-bg)";for(;a;a=a.parentElement){let s=getComputedStyle(a).backgroundColor;if((s==="transparent"?0:+(s.match(/\/\s*([\d.]+)\)/)||s.match(/rgba\([^)]*,\s*([\d.]+)\)/)||[0,1])[1])>=.6){n=s.replace(/\s*\/\s*[\d.]+\)/,")");break}}e.style.setProperty("--ground",n)};r(),document.addEventListener("gy:theme",r),t.off(()=>document.removeEventListener("gy:theme",r))};var B=(t,e,r,a=12)=>{if(e=String(e),t.measure(e,a)<=r)return e;let n=[...e];for(;n.length>1&&t.measure(n.join("")+"…",a)>r;)n.pop();return n.length>1?n.join("").trimEnd()+"…":""};var H=(t,e,r,a=t.animate)=>{if(!a||y.default.reduced)return r(1);r(0);let n=y.default.tween(e,s=>r(Math.max(0,s)));t.off(()=>n.cancel())};y.default.css("chart-kit",`
.gy-chart-svg .is-dim{opacity:.14}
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
.gy-ch-ctl input{flex:1;min-width:0;accent-color:var(--gy-primary);height:2.75rem;margin:0}
@media (prefers-reduced-motion:reduce){.gy-chart-svg [class],.gy-chart-svg path,.gy-chart-svg g{transition:none}}
`);var G={max:{type:"number",default:100,desc:"한 바퀴(270도)의 값. 0이면 최댓값"},highlight:{type:"string",default:"",desc:"강조할 항목"}};M.default.chart("radial-bar",{params:G,height:t=>Math.min(360,t),render(t){Z(t);let{x:e,y:r}=z(t),a=t.data.slice(0,7),n=t.params.max||i.d3.max(a,l=>b(l[r[0]])),s=t.H/2-4,o=t.W/2,g=t.H/2,k=Math.min(26,s*.72/a.length),c=k*.62,w=Math.PI*1.5,q=t.params.highlight,X=(l,h)=>i.d3.arc()({innerRadius:l-c,outerRadius:l,startAngle:0,endAngle:h}),E=(0,i.s)("g",{transform:`translate(${o},${g})`});t.svg.append(E),a.forEach((l,h)=>{let m=s-h*k,u=b(l[r[0]])||0,S=!q||q===String(l[e]),p=S?t.color(0):"var(--gy-text-3)",A=(0,i.s)("path",{fill:S?p:$(p,55)}),f=t.val(u),L=(0,i.s)("g",{},(0,i.s)("path",{d:i.d3.arc().cornerRadius(c/2)({innerRadius:m-c,outerRadius:m,startAngle:0,endAngle:w}),fill:$(p,13)}),A,t.text(-10,-m+c/2+4.5,`${B(t,l[e],o-24-t.measure(f))}`,{"text-anchor":"end",dx:-t.measure(f)-8,class:"gy-ax is-2"}),t.text(-10,-m+c/2+4.5,f,{"text-anchor":"end",class:"gy-ax is-strong"})),O=i.d3.arc().cornerRadius(4);H(t,900+h*110,V=>A.setAttribute("d",O({innerRadius:m-c,outerRadius:m,startAngle:0,endAngle:Math.max(.02,w*M.default.clamp(u/n)*V)}))),t.inspect(L,()=>[l[e],[{color:p,label:r[0],value:u},{label:"기준 대비",value:(u/n*100).toFixed(0)+"%"}]]),E.append(L)})}});})();
