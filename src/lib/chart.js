/* Host for <gy-chart>. A chart item only draws; the host supplies data, size, axes, legend,
   tooltip, keyboard inspection, a data table, theme colours and re-rendering. */
import G from '@gyeol/core';
import * as A from 'd3-array';
import * as S from 'd3-scale';
import * as SH from 'd3-shape';
import * as F from 'd3-format';
import * as I from 'd3-interpolate';
import * as TT from 'd3-time';
import * as TF from 'd3-time-format';
export const d3 = { ...A, ...S, ...SH, ...F, ...I, ...TT, ...TF };

const NS = 'http://www.w3.org/2000/svg';
/* s('rect', {x:1, fill:'...'}, ...children) */
export const s = (tag, at, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in at || {}) if (at[k] != null && at[k] !== false) e.setAttribute(k, at[k]); e.append(...kids.flat().filter((x) => x != null && x !== false)); return e; };

const parseCell = (v) => { const t = String(v).trim(); const n = t.replace(/[,\s%₩$원]/g, ''); return n !== '' && !isNaN(n) ? +n : t; };
const fromTable = (tb) => { const [h, ...rows] = [...tb.rows].map((r) => [...r.cells].map((c) => c.textContent.trim())); return rows.map((r) => Object.fromEntries(h.map((k, i) => [k, parseCell(r[i] ?? '')]))); };
const ko = (n, d) => {
  const a = Math.abs(n);
  for (const [k, u] of [[1e12, '조'], [1e8, '억'], [1e4, '만']]) if (a >= k) return (n / k).toLocaleString('ko-KR', { maximumFractionDigits: a / k >= 100 ? 0 : d }) + u;
  return n.toLocaleString('ko-KR', { maximumFractionDigits: a < 10 ? 2 : 1 });
};
/* format="ko" (default) | "comma" | "percent" | any d3-format string */
const formatter = (f) => (v) => {
  if (typeof v !== 'number') return v instanceof Date ? v.toLocaleDateString('ko-KR') : String(v ?? '');
  if (!f || f === 'ko') return ko(v, 1); if (f === 'comma') return v.toLocaleString('ko-KR'); if (f === 'percent') return +(v * 100).toFixed(1) + '%';
  return d3.format(f)(v);
};

/* commas inside color-mix(), oklch(from ...) and so on do not separate */
const splitTop = (str) => { let n = 0, cur = ''; const out = []; for (const ch of str || '') { if (ch === '(') n++; else if (ch === ')') n--; if (ch === ',' && !n) { out.push(cur); cur = ''; } else cur += ch; } return [...out, cur].map((x) => x.trim()).filter(Boolean); };
/* one hue in even lightness steps, away from the page. Checked in every theme for up to 6 steps: at least 0.06 apart, 2:1 on the page */
const ordinal = (i, n) => { const t = n > 1 ? G.clamp(i / (n - 1)) : 1; return `light-dark(oklch(from var(--gy-primary) ${(0.715 - 0.425 * t).toFixed(3)} min(c, 0.13) h), oklch(from var(--gy-primary) ${(0.44 + 0.46 * t).toFixed(3)} min(c, 0.13) h))`; };

/* Charts are laid out again for paper, then put back. beforeprint must finish in one go, so the paper width is
   estimated by narrowing the page to A4 less margins (178mm). Where the browser reports the print media change,
   the print styles are already on and the width is exact. Chromium always does, and drawing twice there can leave
   a blank last page, so the estimate is for the others. */
const hosted = new Set(); let paper = false;
const layout = (on, width) => { paper = on; const all = [...hosted].filter((el) => el._chart), w = all.map((el) => el.clientWidth); if (width) width(); all.forEach((el, i) => el._chart.draw(w[i])); };
addEventListener('beforeprint', () => { if (/Chrome\//.test(navigator.userAgent)) { paper = true; return; } const st = document.documentElement.style, had = st.getPropertyValue('width'), pr = st.getPropertyPriority('width'); st.setProperty('width', '178mm', 'important'); layout(true, () => st.setProperty('width', had, pr)); });
addEventListener('afterprint', () => layout(false));
matchMedia('print').addEventListener('change', (e) => { if (e.matches || paper) layout(e.matches); });

let tip, again, gone;
/* a tip opened by a tap or the keyboard outlives the pointer: it follows its mark when something scrolls, and closes on a press outside its chart */
addEventListener('scroll', () => { if (tip && tip.matches(':popover-open')) again ? again() : tip.hidePopover(); }, { capture: true, passive: true });
addEventListener('pointerdown', (e) => { if (tip && tip.parentNode && !tip.parentNode.contains(e.target) && tip.matches(':popover-open')) gone ? gone() : tip.hidePopover(); }, true);
const tooltip = () => {
  if (!tip) tip = G.h('div', { class: 'gy-chart-tip', popover: 'manual', 'aria-hidden': 'true' });
  return {
    show(evt, html, host) {
      if (tip.parentNode !== host) host.appendChild(tip); /* inside the chart so overridden colours match */
      tip.innerHTML = html; if (!tip.matches(':popover-open')) tip.showPopover();
      const place = () => {
        const src = evt.target && evt.target.getBoundingClientRect ? evt.target.getBoundingClientRect() : { left: 0, top: 0, width: 0 };
        const x = evt.clientX ?? src.left + src.width / 2, y = evt.clientY ?? src.top, r = tip.getBoundingClientRect(), bx = evt.box, w = r.width + 14;
        /* beside a guide line and inside its plot, clear of the heading and the notes above; otherwise above the pointer */
        const top = bx ? G.clamp(y - r.height / 2, bx[1], Math.max(bx[1], bx[3] - r.height)) : y - r.height - 12 < 8 ? y + 18 : y - r.height - 12, left = bx ? (bx[2] - x >= w || bx[2] - x >= x - bx[0] ? x + 14 : x - w) : x + (x + r.width + 24 > innerWidth ? -r.width - 14 : 14);
        tip.style.left = G.clamp(left, 8, innerWidth - r.width - 8) + 'px';
        /* a mark that is off the screen takes its tip with it */
        tip.style.top = (again && ((src.bottom ?? y) < 0 || y > innerHeight) ? top : G.clamp(top, 8, innerHeight - r.height - 8)) + 'px';
      };
      again = evt.isTrusted ? null : place; gone = evt.off; place();
    },
    hide() { if (tip && tip.matches(':popover-open')) tip.hidePopover(); },
  };
};

export const host = (el) => {
  if (el._chart) return;
  let data = el._data, anim = true, raf = 0, shownTable = false, first = true, failed = 0;
  const read = () => { const j = el.querySelector(':scope > script[type="application/json"]'), t = el.querySelector(':scope > table'); const a = el.getAttribute('data'); if (a) return JSON.parse(a); if (j) return JSON.parse(j.textContent); return t ? fromTable(t) : []; };
  const fig = G.h('div', { class: 'gy-chart-body' }); el.appendChild(fig);
  const load = () => { try { data = el._data ?? read(); } catch (e) { console.warn('gy-chart: invalid JSON data', e.message); data = []; } };
  /* the drawing code could not be loaded: the source table stays, or the rows are shown as one */
  const fallback = () => { fig.textContent = ''; if (el.querySelector(':scope > table')) return; load(); const rows = data && typeof [].concat(data)[0] === 'object', t = rows && tableView(); if (t) t.open = true; fig.append(G.h('p', { class: 'gy-chart-empty' }, `${el.getAttribute('label') || '차트'}. ${rows ? '그림을 불러오지 못해 표로 보여 줍니다' : '차트를 불러오지 못했습니다'}`), ...(t ? [t] : [])); };
  const render = async () => {
    raf = 0; const type = el.getAttribute('type'); if (!type || !el.isConnected) return;
    if (!G.defs.chart[type]) { if (Date.now() - failed > 30000) try { await G.use('chart', type); } catch (e) { console.warn(e.message); failed = Date.now(); } if (!el.isConnected) return; }
    if (G.defs.chart[type]) draw(); else { failed ||= Date.now(); fallback(); }
  };
  /* without waiting, so that it can run while the browser prepares to print */
  const draw = (width) => {
    const type = el.getAttribute('type'), def = G.defs.chart[type]; if (!def) return;
    const plain = el.querySelector(':scope > table'); if (plain) plain.classList.add('gy-sr');
    load();
    const params = {}; for (const k in def.params || {}) params[k] = el.hasAttribute(k) ? G.cast(el.getAttribute(k), def.params[k]) : def.params[k].default;
    const stops = () => [...fig.querySelectorAll('.gy-mark, .gy-hit, summary')], held = stops().indexOf(document.activeElement); /* keep keyboard position across live updates */
    fig.textContent = '';
    const W = Math.max(200, width || el.clientWidth), label = el.getAttribute('label') || el.getAttribute('aria-label') || '차트', head = el.getAttribute('heading');
    if (head != null && head !== 'false') fig.append(G.h('p', { class: 'gy-chart-heading' }, head === 'true' || !head ? label : head));
    if (!data || (Array.isArray(data) && !data.length)) { fig.append(G.h('p', { class: 'gy-chart-empty' }, el.getAttribute('empty') || '표시할 데이터가 없습니다')); return; }
    const fmt = formatter(el.getAttribute('format')), unit = el.getAttribute('unit') || '';
    const ratio = el.getAttribute('ratio'); const H = parseFloat(el.getAttribute('height')) || (ratio ? W / parseFloat(ratio) : def.height ? (typeof def.height === 'function' ? def.height(W, data, params) : def.height) : Math.round(G.clamp(W * 0.52, 200, 380)));
    const legendBox = G.h('div', { class: 'gy-chart-legend' });
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': label, class: 'gy-chart-svg' });
    const tt = tooltip(); const cleanups = [];
    const c = {
      el, svg, data, params, W, H, d3, s, G, fmt, unit, val: (v) => fmt(v) + (typeof v === 'number' ? unit : ''), animate: anim && !paper && !G.printing && !G.reduced && el.getAttribute('animate') !== 'off',
      narrow: W < 480,
      /* fixed-order categorical colour, never cycled past 8. palette="seq": ordered steps; n is the number of steps when it is not the number of series */
      color: (i, n) => { const own = splitTop(el.getAttribute('colors')); return own[i] || (el.getAttribute('palette') === 'seq' ? ordinal(i, n ?? c.series().y.length) : i < 8 ? `var(--gy-c${i + 1})` : 'var(--gy-text-3)'); },
      seq: (t) => `color-mix(in oklab, var(--gy-seq-1) ${(G.clamp(t) * 100).toFixed(1)}%, var(--gy-seq-0))`,
      div: (t) => t < 0 ? `color-mix(in oklab, var(--gy-div-neg) ${(Math.min(1, -t) * 100).toFixed(1)}%, var(--gy-div-mid))` : `color-mix(in oklab, var(--gy-div-pos) ${(Math.min(1, t) * 100).toFixed(1)}%, var(--gy-div-mid))`,
      /* wide rows -> {x key, series keys}. x="month" y="a,b" override; else first string column and all numeric ones */
      series: () => { const keys = Object.keys(data[0] || {}); const x = el.getAttribute('x') || keys.find((k) => typeof data[0][k] !== 'number') || keys[0]; const y = (el.getAttribute('y') || '').split(',').map((k) => k.trim()).filter(Boolean); return { x, y: y.length ? y : keys.filter((k) => k !== x && typeof data[0][k] === 'number') }; },
      text: (x, y, str, o = {}) => s('text', Object.assign({ x, y, class: 'gy-ax', 'text-anchor': 'middle' }, o), document.createTextNode(str)),
      /* measured text width so margins fit the labels */
      measure: (str, size = 12) => { const k = measure.c ||= document.createElement('canvas').getContext('2d'); k.font = `${size}px ${getComputedStyle(el).fontFamily}`; return k.measureText(str).width; },
      yAxis: (scale, x0, x1, o = {}) => { const g = s('g'), n = o.ticks || Math.max(2, Math.floor(Math.abs(scale.range()[0] - scale.range()[1]) / 52)); for (const t of scale.ticks(n)) { const y = Math.round(scale(t)) + 0.5; g.append(s('line', { x1: x0, x2: x1, y1: y, y2: y, class: t === 0 ? 'gy-base' : 'gy-grid-line' }), c.text(x0 - 8, y + 4, fmt(t), { 'text-anchor': 'end' })); } svg.append(g); return g; },
      yPad: (scale) => Math.ceil(Math.max(...scale.ticks(5).map((t) => c.measure(fmt(t))))) + 14,
      /* band/point labels thin out automatically when they would collide */
      xAxis: (labels, pos, y, step) => { const g = s('g'), w = Math.max(...labels.map((l) => c.measure(String(l)))) + 10, k = Math.max(1, Math.ceil(w / (step || 60))); /* the first and last stay inside the chart */ labels.forEach((l, i) => { if (i % k) return; const half = c.measure(String(l)) / 2; g.append(c.text(G.clamp(pos(i), half, Math.max(half, W - half)), y, String(l))); }); svg.append(g); return g; },
      legend: (items, kind = 'square') => { if (items.length < 2 && !items.force) return; legendBox.append(...items.map((it) => G.h('span', { class: 'gy-chart-key' }, G.h('i', { class: 'is-' + (it.kind || kind), style: { '--k': it.color } }), it.label))); },
      /* tooltip rows: tip(evt, '제목', [{color,label,value}]) */
      tip: (evt, title, rows = []) => tt.show(evt, `${title !== '' && title != null ? `<b>${G.esc(title)}</b>` : ''}${rows.map((r) => `<span${r.on ? ' class="is-on"' : ''}>${r.color ? `<i style="background:${r.color}"></i>` : ''}<em>${G.esc(r.label ?? '')}</em><strong>${G.esc(typeof r.value === 'number' ? c.val(r.value) : r.value)}</strong></span>`).join('')}`, el),
      hideTip: () => tt.hide(),
      /* hover + keyboard for one mark. info() returns [title, rows] */
      inspect: (node, info) => { node.classList.add('gy-mark'); node.setAttribute('tabindex', '-1'); const show = (e) => c.tip(e, ...info()); node.addEventListener('pointerenter', show); node.addEventListener('pointermove', show); node.addEventListener('pointerleave', () => tt.hide()); node.addEventListener('focus', () => show({ target: node })); node.addEventListener('blur', () => tt.hide()); node.setAttribute('aria-label', ((i) => `${i[0] ?? ''} ${(i[1] || []).map((r) => `${r.label ?? ''} ${typeof r.value === 'number' ? c.val(r.value) : r.value}`).join(', ')}`)(info()).trim()); },
      /* crosshair for x-indexed charts: snaps to the nearest index. A dot with a label is matched to its tip row: the one nearest the pointer is marked, and near(dot) is told */
      crosshair: ({ n, pos, x0, x1, y0, y1, info, dots, near: tell }) => {
        const ln = s('line', { y1: y0, y2: y1, class: 'gy-cross', visibility: 'hidden' }), mk = s('g', { 'pointer-events': 'none' }), hit = s('rect', { x: x0, y: y0, width: Math.max(0, x1 - x0), height: Math.max(0, y1 - y0), fill: 'transparent', tabindex: 0, role: 'slider', 'aria-label': label + ' 값 탐색', 'aria-valuemin': 0, 'aria-valuemax': n - 1, 'aria-valuenow': 0, class: 'gy-hit' }), box = () => { const b = svg.getBoundingClientRect(); return [b.left, b.top, b.width / W]; };
        let cur = -1, py = null; const at = (i, e) => {
          cur = i = G.clamp(i, 0, n - 1); const x = pos(i), ds = dots ? dots(i) : []; if (e && e.clientY != null) { const [, t, k] = box(); py = (e.clientY - t) / k; }
          const hot = py != null && ds.length > 1 && ds[0].label != null ? ds.reduce((a, d) => (Math.abs(d.y - py) < Math.abs(a.y - py) ? d : a)) : null; if (tell) tell(hot);
          ln.setAttribute('x1', x); ln.setAttribute('x2', x); ln.setAttribute('visibility', 'visible'); mk.textContent = ''; for (const d of ds) mk.append(s('circle', { cx: x, cy: d.y, r: d === hot ? 6 : 4.5, fill: d.color, class: 'gy-dot' }));
          const inf = info(i); hit.setAttribute('aria-valuenow', i); hit.setAttribute('aria-valuetext', `${inf[0]}: ${inf[1].map((r) => `${r.label} ${typeof r.value === 'number' ? c.val(r.value) : r.value}`).join(', ')}`);
          c.tip({ off, isTrusted: !!(e && e.isTrusted && e.pointerType === 'mouse'), get clientX() { const [l, , k] = box(); return l + x * k; }, get clientY() { const [, t, k] = box(); return t + (py ?? y0) * k; }, get box() { const [l, t, k] = box(); return [l + x0 * k, t + y0 * k, l + x1 * k, t + y1 * k]; } }, inf[0], inf[1].map((r) => (hot && r.label === hot.label ? { ...r, on: true } : r)));
        };
        const off = () => { py = null; if (tell) tell(null); ln.setAttribute('visibility', 'hidden'); mk.textContent = ''; tt.hide(); };
        const near = (e) => { const b = svg.getBoundingClientRect(), x = (e.clientX - b.left) * W / b.width; let k = 0, best = 1e9; for (let i = 0; i < n; i++) { const d = Math.abs(pos(i) - x); if (d < best) { best = d; k = i; } } at(k, e); };
        hit.addEventListener('pointermove', near); hit.addEventListener('pointerdown', near); /* a finger leaves as it lifts: its tip stays until a press elsewhere */ hit.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && off()); hit.addEventListener('blur', off); hit.addEventListener('focus', () => at(cur < 0 ? n - 1 : cur));
        hit.addEventListener('keydown', (e) => { const m = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (m) { e.preventDefault(); at(cur + m); } else if (e.key === 'Home') at(0); else if (e.key === 'End') at(n - 1); else if (e.key === 'Escape') off(); });
        svg.append(ln, mk, hit);
      },
      /* entrance: grow(node, 'y', origin) | draw(path) | fade(node, delay) */
      grow: (node, axis, origin, delay = 0) => { if (!c.animate) return; node.style.transformOrigin = axis === 'y' ? `0 ${origin}px` : `${origin}px 0`; node.animate([{ transform: axis === 'y' ? 'scaleY(0)' : 'scaleX(0)' }, { transform: 'none' }], { duration: 700, delay, easing: 'cubic-bezier(.22,.8,.24,1)', fill: 'backwards' }); },
      draw: (path, delay = 0) => { if (!c.animate) return; const L = path.getTotalLength(); path.animate([{ strokeDasharray: `${L} ${L}`, strokeDashoffset: L }, { strokeDasharray: `${L} ${L}`, strokeDashoffset: 0 }], { duration: 1100, delay, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'backwards' }); },
      fade: (node, delay = 0) => { if (!c.animate) return; node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, delay, easing: 'ease-out', fill: 'backwards' }); },
      off: (f) => cleanups.push(f), redraw: () => queue(false),
    };
    if (el._clean) el._clean.forEach((f) => f()); el._clean = cleanups;
    fig.append(legendBox, svg);
    try { def.render(c); } catch (e) { console.error(`gy-chart "${type}":`, e); }
    /* roving focus across marks */
    const marks = [...svg.querySelectorAll('.gy-mark')];
    if (svg.querySelector('[tabindex]')) svg.setAttribute('role', 'group');
    if (marks.length) { marks[0].setAttribute('tabindex', '0'); marks.forEach((m) => m.setAttribute('role', 'img')); svg.addEventListener('keydown', (e) => { const i = marks.indexOf(document.activeElement); if (i < 0) return; const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) { if (e.key === 'Escape') tt.hide(); return; } e.preventDefault(); const nx = marks[(i + d + marks.length) % marks.length]; marks[i].setAttribute('tabindex', '-1'); nx.setAttribute('tabindex', '0'); nx.focus({ preventScroll: true }); }); }
    if (!legendBox.childNodes.length) legendBox.remove();
    if (el.hasAttribute('table')) fig.append(tableView());
    if (held >= 0) { const n = stops()[held]; if (n) { n.setAttribute('tabindex', '0'); n.focus({ preventScroll: true }); } }
    if (first) { first = false; anim = false; el.dispatchEvent(new CustomEvent('gy:live', { bubbles: true })); }
  };
  const tableView = () => {
    const rows = Array.isArray(data) ? data : data.links || data.nodes || [], keys = Object.keys(rows[0] || {}).filter((k) => typeof rows[0][k] !== 'object');
    const wrap = G.h('details', { class: 'gy-chart-table' }, G.h('summary', {}, '표로 보기'), G.h('div', { class: 'gy-scroll-x', tabindex: '0' }, G.h('table', {}, G.h('thead', {}, G.h('tr', {}, keys.map((k) => G.h('th', { scope: 'col' }, k)))), G.h('tbody', {}, rows.map((r) => G.h('tr', {}, keys.map((k) => G.h('td', {}, typeof r[k] === 'number' ? r[k].toLocaleString('ko-KR') : String(r[k] ?? '')))))))));
    wrap.open = shownTable; wrap.addEventListener('toggle', () => (shownTable = wrap.open)); return wrap;
  };
  const measure = {};
  const queue = (a) => { if (a) anim = true; if (!raf) raf = requestAnimationFrame(render); };
  let w = el.clientWidth; const ro = new ResizeObserver(() => { if (!paper && Math.abs(el.clientWidth - w) > 1) { w = el.clientWidth; queue(); } }); ro.observe(el);
  const mo = new MutationObserver((ms) => { if (ms.some((m) => m.target === el || m.target.parentElement === el || m.target.localName === 'script')) queue(); }); mo.observe(el, { attributes: true });
  el._chart = { redraw: queue, draw }; hosted.add(el);
  el._kill = () => { hosted.delete(el); ro.disconnect(); mo.disconnect(); (el._clean || []).forEach((f) => f()); fig.remove(); el._chart = null; tooltip().hide(); };
  render();
};

G.css('chart', `
gy-chart{-webkit-print-color-adjust:exact;print-color-adjust:exact}
gy-chart>table.gy-sr{display:block}
gy-chart>table:not(.gy-sr){display:block;max-width:100%;overflow-x:auto}
.gy-chart-heading{margin:0;color:var(--gy-text);font-weight:var(--gy-fw-bold);line-height:var(--gy-lh-snug);text-wrap:pretty}
/* beside a card title it is the same size */
.gy-card .gy-chart-heading{font-family:var(--gy-font-display);font-size:var(--gy-fs-lg);font-weight:var(--gy-fw-display);letter-spacing:-.015em}
.gy-chart-body{display:grid;grid-template-columns:minmax(0,1fr);gap:var(--gy-sp-3)}
.gy-chart-svg{display:block;width:100%;height:auto;overflow:visible;font-family:var(--gy-font-body)}
.gy-ax{font-size:12px;fill:var(--gy-text-3);font-variant-numeric:tabular-nums}
.gy-ax.is-strong{fill:var(--gy-text);font-weight:var(--gy-fw-medium)}
.gy-grid-line{stroke:color-mix(in oklab,var(--gy-text) 11%,transparent);stroke-width:1}
.gy-base{stroke:var(--gy-line-2);stroke-width:1}
.gy-cross{stroke:var(--gy-text-3);stroke-width:1;stroke-dasharray:3 3}
.gy-dot{stroke:var(--gy-surface);stroke-width:2}
.gy-hit{outline:none;cursor:crosshair;touch-action:pan-y}
.gy-hit:focus-visible{stroke:var(--gy-focus);stroke-width:2}
.gy-mark{outline:none;transition:opacity 150ms,filter 150ms}
.gy-mark:hover{filter:brightness(1.08) saturate(1.1)}
.gy-mark:focus-visible{stroke:var(--gy-text);stroke-width:2}
/* a group in focus outlines its shapes, also those with a stroke of their own, and leaves its words alone */
:where(g.gy-mark:focus-visible)>:not(text,g){stroke:var(--gy-text);stroke-width:2}
:where(.gy-mark:focus-visible) text{stroke:none}
.gy-chart-legend{display:flex;flex-wrap:wrap;gap:.35rem 1rem;font-size:var(--gy-fs-sm);color:var(--gy-text-2)}
.gy-chart-key{display:inline-flex;align-items:center;gap:.45rem}
.gy-chart-key i{width:.7rem;height:.7rem;border-radius:3px;background:var(--k)}
.gy-chart-key i.is-line{height:3px;width:1rem;border-radius:2px}
.gy-chart-key i.is-dot{border-radius:50%}
.gy-chart-key i.is-dash{height:0;width:1rem;border-radius:0;background:none;border-top:2px dashed var(--k)}
.gy-chart-empty{display:grid;place-items:center;min-height:10rem;color:var(--gy-text-3);font-size:var(--gy-fs-sm);border:1px dashed var(--gy-line);border-radius:var(--gy-r-card)}
.gy-chart-tip{position:fixed;inset:auto;margin:0;border:var(--gy-border) solid var(--gy-line);border-radius:var(--gy-r-sm);background:var(--gy-overlay);color:var(--gy-text);box-shadow:var(--gy-shadow-2);padding:.5rem .7rem;font-size:var(--gy-fs-xs);line-height:1.6;pointer-events:none;max-width:18rem;overflow:hidden}
.gy-chart-tip b{display:block;font-weight:var(--gy-fw-bold)}
.gy-chart-tip span{display:flex;align-items:center;gap:.45rem}
.gy-chart-tip span i{width:.55rem;height:.55rem;border-radius:2px;flex:none}
.gy-chart-tip em{font-style:normal;color:var(--gy-text-2)}
.gy-chart-tip .is-on em{color:var(--gy-text);font-weight:var(--gy-fw-bold)}
.gy-chart-tip .is-on i{outline:2px solid var(--gy-text);outline-offset:1px}
.gy-chart-tip strong{margin-inline-start:auto;padding-inline-start:.9rem;font-variant-numeric:tabular-nums;font-weight:var(--gy-fw-bold)}
.gy-chart-table{font-size:var(--gy-fs-sm)}
.gy-chart-table summary{cursor:pointer;color:var(--gy-text-2);width:max-content}
.gy-chart-table table{border-collapse:collapse;width:100%;margin-top:.5rem}
.gy-chart-table th,.gy-chart-table td{text-align:start;padding:.4rem .75rem;border-bottom:1px solid var(--gy-line);font-variant-numeric:tabular-nums;white-space:nowrap}
@media print{
.gy-chart-body{--ground:var(--gy-bg)!important}
.gy-print .gy-chart-body{--ground:#fff!important}
.gy-chart-table .gy-scroll-x{overflow:visible}
.gy-chart-table :is(th,td){padding:.2rem .35rem;white-space:normal}
}
`);
