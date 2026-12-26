(()=>{var I=Object.create;var L=Object.defineProperty;var K=Object.getOwnPropertyDescriptor;var P=Object.getOwnPropertyNames;var R=Object.getPrototypeOf,_=Object.prototype.hasOwnProperty;var z=(t,e)=>()=>{try{return e||t((e={exports:{}}).exports,e),e.exports}catch(r){throw e=0,r}};var J=(t,e,r,o)=>{if(e&&typeof e=="object"||typeof e=="function")for(let n of P(e))!_.call(t,n)&&n!==r&&L(t,n,{get:()=>e[n],enumerable:!(o=K(e,n))||o.enumerable});return t};var x=(t,e,r)=>(r=t!=null?I(R(t)):{},J(e||!t||!t.__esModule?L(r,"default",{value:t,enumerable:!0}):r,t));var M=z((et,F)=>{F.exports=window.Gyeol});var w=z((rt,T)=>{T.exports=window.Gyeol.lib.chart});var y=x(M(),1),h=x(w(),1);var N=x(M(),1),j=x(w(),1);var A=(t,e,r)=>t.el.getAttribute(e)||r,U=t=>(t||"").split(",").map(e=>e.trim()).filter(Boolean),W=t=>t==null||t===""||isNaN(t)?null:+t;var B=t=>{let e=t.data,r=Object.keys(e[0]||{}),o=s=>e.some(l=>typeof l[s]=="number")&&e.every(l=>l[s]==null||l[s]===""||typeof l[s]=="number"),n=A(t,"x")||r.find(s=>!o(s))||r[0],g=U(A(t,"y"));return{x:n,y:g.length?g:r.filter(s=>s!==n&&o(s))}};var Y=t=>{let e=t.svg.parentNode,r=()=>{let o=t.el,n="var(--gy-bg)";for(;o;o=o.parentElement){let g=getComputedStyle(o).backgroundColor;if((g==="transparent"?0:+(g.match(/\/\s*([\d.]+)\)/)||g.match(/rgba\([^)]*,\s*([\d.]+)\)/)||[0,1])[1])>=.6){n=g.replace(/\s*\/\s*[\d.]+\)/,")");break}}e.style.setProperty("--ground",n)};r(),document.addEventListener("gy:theme",r),t.off(()=>document.removeEventListener("gy:theme",r))},Z=(t,e,r)=>{t.W=e,t.H=r,t.svg.setAttribute("viewBox",`0 0 ${e} ${r}`),t.svg.setAttribute("width",e),t.svg.setAttribute("height",r)};var G=(t,e)=>(t.svg.before(e),e);N.default.css("chart-kit",`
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
`);var O={year:{type:"number",default:0,desc:"연도. 0이면 자료의 마지막 해"},max:{type:"number",default:0,desc:"가장 진한 색의 값. 0이면 상위 5% 값"}};var p=t=>Math.round(Date.UTC(t.getFullYear(),t.getMonth(),t.getDate())/864e5),Q=t=>`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,"0")}-${String(t.getDate()).padStart(2,"0")}`;y.default.chart("calendar-heat",{params:O,height:160,render(t){Y(t);let{x:e,y:r}=B(t),o=new Map(t.data.map(a=>[String(a[e]).slice(0,10),W(a[r[0]])])),n=t.params.year||+[...o.keys()].sort().pop().slice(0,4),g=t.params.max||h.d3.quantile([...o.values()].filter(Boolean).sort(h.d3.ascending),.95)||1,s=t.W<420||t.W<640?2:1,l=12/s,v=26,V=Math.max(...h.d3.range(s).map(a=>{let m=new Date(n,a*l,1),d=new Date(n,(a+1)*l,0);return Math.floor((p(d)-p(m)+m.getDay())/7)+1})),c=Math.min(22,(t.W-v)/V),q=c>13?3:2,b=7*c+30;Z(t,t.W,b*s-6);let C=a=>a?Math.min(4,Math.ceil(a/g*4)):0,$=a=>a?t.seq(.14+a*.215):"color-mix(in oklab, var(--gy-text) 7%, var(--ground))";h.d3.range(s).forEach(a=>{let m=new Date(n,a*l,1),d=m.getDay(),D=a*b+20;["일","월","화","수","목","금","토"].forEach((i,u)=>u%2&&t.svg.append(t.text(0,D+(u+.5)*c+3,i,{"text-anchor":"start"})));for(let i=a*l;i<(a+1)*l;i++){let u=Math.floor((p(new Date(n,i,1))-p(m)+d+6)/7);t.svg.append(t.text(v+u*c,a*b+11,i+1+"월",{"text-anchor":"start"}))}for(let i=new Date(m);i.getFullYear()===n&&i.getMonth()<(a+1)*l;i=new Date(n,i.getMonth(),i.getDate()+1)){let u=p(i)-p(m)+d,E=o.get(Q(i))??0,f=C(E),H=new Date(i),S=Math.floor(u/7),k=(0,h.s)("rect",{x:v+S*c,y:D+u%7*c,width:c-q,height:c-q,rx:Math.min(4,c/5),fill:$(f)});t.inspect(k,()=>[H.toLocaleDateString("ko-KR",{month:"long",day:"numeric",weekday:"short"}),[{color:f?$(f):null,label:r[0],value:E}]]),t.svg.append(k),f&&t.fade(k,S*14)}}),G(t,y.default.h("div",{class:"gy-ch-ramp"},y.default.h("strong",{style:"color:var(--gy-text);margin-inline-end:auto"},`${n}년 ${r[0]} ${t.val(h.d3.sum([...o].filter(([a])=>a.startsWith(n)),a=>a[1]))}`),"적음",y.default.h("span",{style:"display:flex;gap:3px"},h.d3.range(5).map(a=>y.default.h("b",{style:`width:11px;height:11px;border-radius:3px;background:${$(a)}`}))),"많음"))}});})();
