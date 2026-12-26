(()=>{var K=Object.create;var A=Object.defineProperty;var R=Object.getOwnPropertyDescriptor;var Q=Object.getOwnPropertyNames;var U=Object.getPrototypeOf,tt=Object.prototype.hasOwnProperty;var N=(t,e)=>()=>{try{return e||t((e={exports:{}}).exports,e),e.exports}catch(n){throw e=0,n}};var et=(t,e,n,r)=>{if(e&&typeof e=="object"||typeof e=="function")for(let o of Q(e))!tt.call(t,o)&&o!==n&&A(t,o,{get:()=>e[o],enumerable:!(r=R(e,o))||r.enumerable});return t};var $=(t,e,n)=>(n=t!=null?K(U(t)):{},et(e||!t||!t.__esModule?A(n,"default",{value:t,enumerable:!0}):n,t));var E=N((ot,W)=>{W.exports=window.Gyeol});var L=N((st,j)=>{j.exports=window.Gyeol.lib.chart});var _=$(E(),1),u=$(L(),1);var O=$(E(),1),B=$(L(),1);var H=(t,e)=>`color-mix(in oklab, ${t} ${e}%, var(--ground, var(--gy-surface)))`;var Z=(t,e,n)=>t.el.getAttribute(e)||n,rt=t=>(t||"").split(",").map(e=>e.trim()).filter(Boolean),C=t=>t==null||t===""||isNaN(t)?null:+t;var G=(t,e=0)=>(t*100).toFixed(e).replace(/\.0+$/,"")+"%",V=t=>{let e=t.data,n=Object.keys(e[0]||{}),r=s=>e.some(l=>typeof l[s]=="number")&&e.every(l=>l[s]==null||l[s]===""||typeof l[s]=="number"),o=Z(t,"x")||n.find(s=>!r(s))||n[0],c=rt(Z(t,"y"));return{x:o,y:c.length?c:n.filter(s=>s!==o&&r(s))}};var Y=t=>{let e=t.svg.parentNode,n=()=>{let r=t.el,o="var(--gy-bg)";for(;r;r=r.parentElement){let c=getComputedStyle(r).backgroundColor;if((c==="transparent"?0:+(c.match(/\/\s*([\d.]+)\)/)||c.match(/rgba\([^)]*,\s*([\d.]+)\)/)||[0,1])[1])>=.6){o=c.replace(/\s*\/\s*[\d.]+\)/,")");break}}e.style.setProperty("--ground",o)};n(),document.addEventListener("gy:theme",n),t.off(()=>document.removeEventListener("gy:theme",n))};var P=(t,e,n,r=12)=>{if(e=String(e),t.measure(e,r)<=n)return e;let o=[...e];for(;o.length>1&&t.measure(o.join("")+"…",r)>n;)o.pop();return o.length>1?o.join("").trimEnd()+"…":""};O.default.css("chart-kit",`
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
`);var I={worst:{type:"bool",default:!0,desc:"앞 단계 대비 남는 비율이 가장 낮은 단계를 글자로 짚는다"}};var X=(t,e)=>t<e*116;_.default.chart("funnel",{params:I,height:(t,e)=>X(t,e.length)?e.length*76:290,render(t){Y(t);let{x:e,y:n}=V(t),r=t.data.map(a=>({name:String(a[e]),v:Math.max(0,C(a[n[0]])||0)})),o=r.length,c=u.d3.max(r,a=>a.v)||1,s=X(t.W,o),l=r.map((a,i)=>i?r[i-1].v?a.v/r[i-1].v:null:1),S=u.d3.min(l),J=S<1?l.indexOf(S):-1,b=(a,i)=>a==null||!isFinite(a)?"–":G(a,i),h=(s?t.H:t.W)/o,k=s?t.W*.31:78,f=s?t.W-k:144,z=a=>Math.max(2,a/c*k),g=(a,i)=>s?`${f+i},${a}`:`${a},${f+i}`;r.forEach((a,i)=>{let m=i*h,M=m+h-2,p=z(a.v),v=r[i+1]?z(r[i+1].v):p,w=m+h*.42,x=(w+M)/2,D=H(t.color(0),100-(o>1?i/(o-1)*52:0)),q=(0,u.s)("path",{d:`M${g(m,-p)}L${g(w,-p)}C${g(x,-p)} ${g(x,-v)} ${g(M,-v)}L${g(M,v)}C${g(x,v)} ${g(x,p)} ${g(w,p)}L${g(m,p)}Z`,fill:D}),d=(0,u.s)("g",{},(0,u.s)("rect",s?{x:0,y:m,width:t.W,height:h,fill:"transparent"}:{x:m,y:0,width:h,height:t.H,fill:"transparent"}),q),y=s?[0,m+17]:[m+2,15],F=s?t.W-k*2-10:h-12;if(d.append(t.text(y[0],y[1],P(t,a.name,F),{"text-anchor":"start",class:"gy-ax is-2"}),t.text(y[0],y[1]+23,t.val(a.v),{"text-anchor":"start",class:"gy-ax is-big",style:`font-size:${Math.min(19,F/(t.measure(t.val(a.v),1)*1.08))}px`})),i){let T=i===J&&t.params.worst;d.append(t.text(y[0],s?m+57:246,`앞 단계의 ${b(l[i])}`,{"text-anchor":"start",class:"gy-ax",style:T?"fill:var(--gy-danger-text);font-weight:var(--gy-fw-bold)":null})),T&&!s&&d.append(t.text(y[0],263,h-6<t.measure(`이탈률 최고, ${t.val(r[i-1].v-a.v)} 빠짐`,12)?"이탈률 최고":`이탈률 최고, ${t.val(r[i-1].v-a.v)} 빠짐`,{"text-anchor":"start",style:"fill:var(--gy-danger-text)"}))}t.inspect(d,()=>[a.name,[{color:D,label:"인원",value:a.v},...i?[{label:"앞 단계 대비",value:b(l[i],1)},{label:"처음 대비",value:b(a.v/r[0].v,1)}]:[]]]),t.svg.append(d),t.animate&&(q.style.transformOrigin=s?`${f}px 0`:`0 ${f}px`,q.animate([{transform:s?"scaleX(0)":"scaleY(0)",opacity:0},{transform:"none",opacity:1}],{duration:650,delay:i*110,easing:"cubic-bezier(.22,.8,.24,1)",fill:"backwards"}))})}});})();
