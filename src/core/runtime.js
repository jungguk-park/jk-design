/* Gyeol runtime. One small classic script: finds gy-* elements and data-gy-* attributes,
   then loads only the item files the page really uses. Works over http and file://. */
import { MAP, VERSION, PACKS } from 'virtual:map';
import { BUILTIN } from 'virtual:icons';

const doc = document, root = doc.documentElement, win = window;
const prev = win.Gyeol || {};
const script = doc.currentScript;
const base = prev.base || (script && script.src ? script.src.replace(/[^/]*$/, '') : '');

const G = win.Gyeol = {
  version: VERSION, base, map: MAP, lib: {}, icons: Object.assign({}, BUILTIN),
  defs: { element: {}, behavior: {}, fx: {}, chart: {}, media: {} },
};

/* ---------- environment ---------- */
const mq = (q) => win.matchMedia(q);
const mqReduce = mq('(prefers-reduced-motion: reduce)');
Object.defineProperties(G, {
  reduced: { get: () => root.dataset.motion === 'off' || (mqReduce.matches && root.dataset.motion !== 'on') },
  touch: { get: () => mq('(hover: none), (pointer: coarse)').matches },
  saveData: { get: () => !!(navigator.connection && navigator.connection.saveData) },
});

/* ---------- small helpers shared by items ---------- */
G.clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
G.lerp = (a, b, t) => a + (b - a) * t;
G.map01 = (v, a, b) => G.clamp((v - a) / (b - a || 1));
G.rand = (seed = 1) => { let s = seed >>> 0 || 1; return () => ((s = (s + 0x6d2b79f5) | 0, s = Math.imul(s ^ (s >>> 15), 1 | s), s = (s + Math.imul(s ^ (s >>> 7), 61 | s)) ^ s, (s ^ (s >>> 14)) >>> 0) / 4294967296); };
G.esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
let uid = 0;
G.id = (el, p = 'gy') => el.id || (el.id = `${p}-${++uid}`);
/* element factory: G.h('div', {class:'x', onclick:fn}, child, ...) */
G.h = (tag, props, ...kids) => {
  const el = doc.createElement(tag);
  for (const k in props || {}) {
    const v = props[k];
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'style' && typeof v === 'object') for (const s in v) el.style.setProperty(s, v[s]);
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter((x) => x != null && x !== false));
  return el;
};
/* critically damped-ish spring. returns {set(target), jump(v), value, stop()} */
G.spring = (onUpdate, { stiffness = 170, damping = 22, value = 0 } = {}) => {
  let v = value, vel = 0, to = value, raf = 0, last = 0;
  const step = (now) => {
    const dt = Math.min(0.032, (now - last) / 1000 || 0.016); last = now;
    for (let i = 0; i < 2; i++) { vel += (stiffness * (to - v) - damping * vel) * dt / 2; v += vel * dt / 2; }
    if (Math.abs(vel) < 0.002 && Math.abs(to - v) < 0.001) { v = to; vel = 0; raf = 0; onUpdate(v); return; }
    onUpdate(v); raf = requestAnimationFrame(step);
  };
  return {
    get value() { return v; }, get target() { return to; },
    set(t) { to = t; if (G.reduced) { v = t; vel = 0; onUpdate(v); return; } if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } },
    jump(t) { v = to = t; vel = 0; onUpdate(v); },
    stop() { cancelAnimationFrame(raf); raf = 0; },
  };
};
/* tween 0..1 with easing; resolves when done */
G.tween = (ms, fn, ease = (t) => 1 - Math.pow(1 - t, 4)) => {
  let raf = 0, done;
  const p = new Promise((r) => (done = r));
  if (G.reduced || ms <= 0) { fn(1); done(); return Object.assign(p, { cancel() {} }); }
  const t0 = performance.now();
  const step = (n) => { const t = Math.min(1, (n - t0) / ms); fn(ease(t)); t < 1 ? (raf = requestAnimationFrame(step)) : done(); };
  raf = requestAnimationFrame(step);
  return Object.assign(p, { cancel() { cancelAnimationFrame(raf); done(); } });
};
/* run once when the element comes near the viewport */
G.inView = (el, cb, opts = {}) => {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting || opts.both) cb(e.isIntersecting, e); if (e.isIntersecting && !opts.both) io.disconnect(); }), { rootMargin: opts.margin || '0px', threshold: opts.threshold || 0 });
  io.observe(el);
  return () => io.disconnect();
};
/* 0..1 progress of el through the viewport, batched on scroll. returns cleanup */
const scrollers = new Set(); let sraf = 0;
const pump = () => { sraf = 0; scrollers.forEach((f) => f()); };
const kick = () => { if (!sraf) sraf = requestAnimationFrame(pump); };
G.onScroll = (fn) => {
  if (!scrollers.size) { addEventListener('scroll', kick, { passive: true, capture: true }); addEventListener('resize', kick, { passive: true }); }
  scrollers.add(fn); fn();
  return () => { scrollers.delete(fn); if (!scrollers.size) { removeEventListener('scroll', kick, { capture: true }); removeEventListener('resize', kick); } };
};
G.progress = (el, cb, { from = 1, to = 0 } = {}) => G.onScroll(() => {
  const r = el.getBoundingClientRect(), h = innerHeight; // 0 when top hits from*h, 1 when bottom hits to*h
  const a = r.top - from * h, b = r.bottom - to * h;
  cb(G.clamp(-a / (b - a || 1)), r);
});

/* ---------- colour: resolve any token or CSS colour to numbers ---------- */
let c2d;
const rgbOf = (css) => {
  c2d ||= Object.assign(doc.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  c2d.clearRect(0, 0, 1, 1); c2d.fillStyle = '#000'; c2d.fillStyle = css; c2d.fillRect(0, 0, 1, 1);
  const d = c2d.getImageData(0, 0, 1, 1).data;
  return [d[0] / 255, d[1] / 255, d[2] / 255, d[3] / 255];
};
/* G.color(el, 'primary' | '--gy-fx-1' | '#f00' | 'var(--x)') -> [r,g,b,a] in 0..1 */
G.color = (el, name) => {
  const v = /^[a-z][\w-]*$/i.test(name) && getComputedStyle(el).getPropertyValue('--gy-' + name) ? `var(--gy-${name})` : name.startsWith('--') ? `var(${name})` : name;
  const probe = doc.createElement('i');
  probe.style.cssText = `position:absolute;visibility:hidden;color:${v}`;
  (el.shadowRoot || el).appendChild(probe);
  const css = getComputedStyle(probe).color;
  probe.remove();
  return rgbOf(css);
};
G.hex = (el, name) => '#' + G.color(el, name).slice(0, 3).map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');

/* ---------- icons ---------- */
G.svg = (name) => {
  const body = G.icons[name];
  return body ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>` : '';
};
G.addIcons = (set) => { Object.assign(G.icons, set); doc.querySelectorAll('gy-icon').forEach((i) => i.draw && i.draw()); };

/* ---------- file loading ---------- */
const files = {};
const inline = win.__GY_INLINE__;
G.load = (file) => files[file] ||= new Promise((ok, no) => {
  if (inline) return ok(); // single-file pages already contain every script they need
  const s = doc.createElement('script');
  s.src = base + file + '?v=' + VERSION; s.async = true;
  s.onload = () => ok(); s.onerror = () => { delete files[file]; no(new Error('Gyeol: cannot load ' + file)); };
  doc.head.appendChild(s);
});
const libs = {};
G.need = (lib) => libs[lib] ||= G.load(`lib/${lib}.js`).then(() => G.lib[lib], (e) => { delete libs[lib]; throw e; }); /* a failed download can be tried again */
/* G.use('fx', 'aurora') -> definition. Loads libraries first, then the item. */
G.use = async (kind, name) => {
  if (G.defs[kind][name]) return G.defs[kind][name];
  const e = MAP[name];
  if (!e || e.k !== kind) throw new Error(`Gyeol: unknown ${kind} "${name}"`);
  for (const l of e.n || []) await G.need(l);
  await G.load(`items/${name}.js`);
  return G.defs[kind][name];
};
const reg = (kind) => (name, def) => { G.defs[kind][name] = def; doc.dispatchEvent(new CustomEvent('gy:defined', { detail: { kind, name } })); return def; };
G.fx = reg('fx'); G.chart = reg('chart'); G.media = reg('media');
/* styles shipped inside an item file */
G.css = (id, text) => {
  if (doc.querySelector(`style[data-gy="${id}"]`)) return;
  doc.head.appendChild(G.h('style', { 'data-gy': id, html: `@layer gy.components{${text}}` }));
};

/* ---------- custom elements ---------- */
G.Element = class extends HTMLElement {
  connectedCallback() { if (this._ac) return; this._ac = new AbortController(); this._off = []; this.setup && this.setup(); this.toggleAttribute('ready', true); }
  disconnectedCallback() { queueMicrotask(() => { if (this.isConnected || !this._ac) return; this._ac.abort(); this._ac = null; this._off.forEach((f) => f()); this.teardown && this.teardown(); }); }
  on(t, type, fn, o) { t.addEventListener(type, fn, Object.assign({ signal: this._ac.signal }, o)); return this; }
  off(fn) { this._off.push(fn); return fn; }        /* register a cleanup */
  emit(name, detail, o) { return this.dispatchEvent(new CustomEvent(name, Object.assign({ detail, bubbles: true, cancelable: true }, o))); }
  $(s) { return this.querySelector(s); }
  $$(s) { return [...this.querySelectorAll(s)]; }
  str(n, d = '') { return this.getAttribute(n) ?? d; }
  num(n, d = 0) { const v = parseFloat(this.getAttribute(n)); return Number.isFinite(v) ? v : d; }
  bool(n) { return this.hasAttribute(n) && this.getAttribute(n) !== 'false'; }
};
G.element = (tag, cls) => { G.defs.element[tag.replace(/^gy-/, '')] = cls; if (!customElements.get(tag)) customElements.define(tag, cls); };

/* ---------- behaviours: data-gy-<name>="value" or "key: value; key: value" ---------- */
const live = new Map(); // element -> {name: cleanup}
G.parse = (raw, params) => {
  const o = {}, keys = Object.keys(params || {});
  for (const k of keys) o[k] = params[k].default;
  raw = (raw || '').trim();
  if (raw) {
    if (!/^[\w-]+\s*:/.test(raw)) { if (keys[0]) o[keys[0]] = cast(raw, params[keys[0]]); }
    else for (const part of raw.split(';')) { const i = part.indexOf(':'); if (i > 0) { const k = part.slice(0, i).trim(); o[k] = cast(part.slice(i + 1).trim(), (params || {})[k]); } }
  }
  return o;
};
const cast = (v, p) => {
  const t = p ? p.type : null;
  if (t === 'number') { const n = parseFloat(v); return Number.isFinite(n) ? n : p.default; }
  if (t === 'bool') return v !== 'false' && v !== '0' && v !== 'off';
  return v;
};
G.cast = cast;
G.behavior = (name, def) => { G.defs.behavior[name] = def; scan(doc); };
const attach = (el, name) => {
  const def = G.defs.behavior[name];
  const mine = live.get(el) || {};
  if (mine[name]) return;
  if (!def) { G.use('behavior', name).catch(warn); return; }
  mine[name] = () => {}; live.set(el, mine);
  const clean = def.mount(el, G.parse(el.getAttribute('data-gy-' + name), def.params), G);
  if (typeof clean === 'function') mine[name] = clean;
};
const detach = (el, name) => { const m = live.get(el); if (!m) return; for (const k in m) if (!name || k === name) { m[k](); delete m[k]; } if (!Object.keys(m).length) live.delete(el); };
const warn = (e) => console.warn(e.message || e);

/* ---------- discovery ---------- */
const behaviors = Object.keys(MAP).filter((k) => MAP[k].k === 'behavior');
const bsel = behaviors.map((b) => `[data-gy-${b}]`).join(',');
const each = (node, sel, fn) => { if (!sel) return; if (node.matches && node.matches(sel)) fn(node); node.querySelectorAll && node.querySelectorAll(sel).forEach(fn); };
const seen = new Set();
const packClass = {}; for (const p in PACKS) for (const c of PACKS[p]) packClass[c] = p;
const needPack = (p) => { if (packs[p] || inline) return; packs[p] = 1; if (!doc.querySelector(`link[href*="packs/${p}.css"]`)) doc.head.appendChild(G.h('link', { rel: 'stylesheet', href: `${base}packs/${p}.css` })); };
const packs = {};
const checkTag = (el) => {
  const t = el.localName;
  if (el.classList.length) for (const c of el.classList) if (packClass[c]) needPack(packClass[c]);
  if (!t.startsWith('gy-') || seen.has(t)) return;
  seen.add(t);
  if (MAP[t.slice(3)] && MAP[t.slice(3)].p) needPack(MAP[t.slice(3)].p);
  if (customElements.get(t)) return;
  const n = t.slice(3);
  if (MAP[n] && MAP[n].k === 'element') G.use('element', n).catch(warn);
  else if (t !== 'gy-fx' && t !== 'gy-chart' && t !== 'gy-media' && !MAP[n]) warn(`Gyeol: unknown element <${t}>`);
};
function scan(node) {
  if (node.localName) checkTag(node);
  if (!node.querySelectorAll) return;
  node.querySelectorAll('*').forEach(checkTag);
  each(node, bsel, (el) => { for (const b of behaviors) if (el.hasAttribute('data-gy-' + b)) attach(el, b); });
}
G.scan = scan;

/* ---------- theme ---------- */
const themeChanged = () => { clearTimeout(themeChanged.t); themeChanged.t = setTimeout(() => doc.dispatchEvent(new CustomEvent('gy:theme')), 30); };
G.theme = (o = {}) => {
  const apply = () => { for (const k of ['theme', 'mode', 'density', 'motion']) if (k in o) o[k] ? (root.dataset[k] = o[k]) : delete root.dataset[k]; };
  if (o.animate && doc.startViewTransition && !G.reduced) doc.startViewTransition(apply); else apply();
  return { theme: root.dataset.theme || 'gyeol', mode: root.dataset.mode || 'auto' };
};
G.isDark = (el = doc.body) => { const s = getComputedStyle(el).colorScheme; return s === 'dark' || (s !== 'light' && mq('(prefers-color-scheme: dark)').matches); };
mq('(prefers-color-scheme: dark)').addEventListener('change', themeChanged);
mqReduce.addEventListener('change', themeChanged);

/* ---------- built-in elements ---------- */
G.element('gy-icon', class extends HTMLElement {
  static observedAttributes = ['name'];
  connectedCallback() { this.draw(); }
  attributeChangedCallback() { if (this.isConnected) this.draw(); }
  draw() {
    const n = (this.getAttribute('name') || '').replace(/^lucide[-:]/, ''); if (!n || this._n === n) return;
    if (!this.hasAttribute('aria-label')) this.setAttribute('aria-hidden', 'true'); else this.setAttribute('role', 'img');
    if (G.icons[n]) { this.innerHTML = G.svg(n); this._n = n; }
    else if (!inline) G.load(`icons/${/^[a-z]/.test(n) ? n[0] : '0'}.js`).then(() => { if (!G.icons[n]) warn(`Gyeol: unknown icon "${n}"`); }).catch(warn);
  }
});
/* heavy hosts: their controller file loads only when one comes near the viewport */
for (const [tag, lib] of [['gy-fx', 'fx'], ['gy-media', 'fx'], ['gy-chart', 'chart']]) {
  customElements.define(tag, class extends HTMLElement {
    connectedCallback() {
      if (this._stop) return;
      if (tag !== 'gy-chart' && !this.hasAttribute('role') && tag === 'gy-fx') this.setAttribute('aria-hidden', 'true');
      this._stop = G.inView(this, () => G.need(lib).then(() => this.isConnected && G.lib[lib].host(this, tag)).catch(warn), { margin: '300px' });
    }
    disconnectedCallback() { queueMicrotask(() => { if (this.isConnected) return; this._stop && this._stop(); this._stop = null; this._kill && this._kill(); this._kill = null; }); }
    /* charts take rows before or after they are drawn */
    get data() { return this._data; }
    set data(v) { this._data = v; this._chart && this._chart.redraw(); }
  });
}

/* ---------- small native polyfills ---------- */
if (!('commandForElement' in HTMLButtonElement.prototype)) doc.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('button[commandfor]'); if (!b) return;
  const t = doc.getElementById(b.getAttribute('commandfor')), c = b.getAttribute('command'); if (!t) return;
  if (c === 'show-modal') t.showModal(); else if (c === 'close') t.close(b.value); else if (c === 'toggle-popover') t.togglePopover(); else if (c === 'show-popover') t.showPopover(); else if (c === 'hide-popover') t.hidePopover();
  else t.dispatchEvent(Object.assign(new Event('command'), { command: c, source: b }));
});

/* ---------- fonts: loaded after first paint, only the families in use. <html data-fonts="off"> opts out ---------- */
const fonts = { 'Pretendard Variable': 'pretendard', 'Hahmlet Variable': 'hahmlet', 'Geist Mono Variable': 'geist-mono', 'Bricolage Grotesque Variable': 'bricolage' };
const loadFonts = () => {
  if (inline || root.dataset.fonts === 'off') return;
  const want = new Set(['Pretendard Variable']); let left = Object.keys(fonts).length - 1, n = 0;
  for (const el of [root, ...doc.querySelectorAll('body,[data-theme],h1,h2,h3,body *')]) {
    if (!left || ++n > 4000) break;
    const m = /^\s*"?([^",]+?)"?\s*(,|$)/.exec(getComputedStyle(el).fontFamily); /* Firefox and Safari drop the quotes */ if (m && fonts[m[1]] && !want.has(m[1])) { want.add(m[1]); left--; }
  }
  want.forEach((f) => { const href = `${base}fonts/${fonts[f]}.css`; if (!doc.querySelector(`link[href="${href}"]`)) doc.head.appendChild(G.h('link', { rel: 'stylesheet', href })); });
};
G.fonts = loadFonts;
doc.addEventListener('gy:theme', loadFonts);
win.addEventListener('load', loadFonts); /* Safari can run this script before the stylesheet has applied */

/* ---------- imperative helpers work before their file is loaded ---------- */
const later = (box, fn, kind, name) => { const stub = box()[fn] = (...a) => G.use(kind, name).then(() => { if (box()[fn] === stub) throw new Error(`Gyeol: "${name}" is not in this page. Add it with --with ${name}`); return box()[fn](...a); }).catch(warn); };
later(() => G, 'toast', 'element', 'toast'); later(() => G, 'confetti', 'behavior', 'confetti');
G.sfx = {}; for (const f of ['play', 'hold', 'enable', 'disable', 'toggle']) later(() => G.sfx, f, 'behavior', 'sfx');

/* draw every chart now, e.g. before making a PDF. Printing does it by itself */
const drawCharts = () => {
  if (!G.lib.chart) return; G.printing = true; setTimeout(() => { G.printing = false; }, 500); /* no entrance animation on paper */
  doc.querySelectorAll('gy-chart').forEach((c) => { G.lib.chart.host(c); c.getAnimations({ subtree: true }).forEach((a) => { try { a.finish(); } catch {} }); });
};
G.renderAll = async () => { const c = doc.querySelectorAll('gy-chart'); if (!c.length) return; await G.need('chart'); await Promise.all([...new Set([...c].map((x) => x.getAttribute('type')))].map((t) => G.use('chart', t).catch(warn))); drawCharts(); await new Promise((r) => setTimeout(r, 60)); };
win.addEventListener('beforeprint', drawCharts);

/* old engines give container-type layout containment, which would pin fixed UI to body instead of the viewport */
const fixedGuard = () => {
  const p = G.h('i', { style: 'position:fixed;top:0;left:0;visibility:hidden' }), pad = doc.body.style.marginTop; doc.body.append(p); doc.body.style.marginTop = '7px';
  const off = Math.round(p.getBoundingClientRect().top) !== 0; doc.body.style.marginTop = pad; p.remove(); if (off) root.classList.add('gy-fixfix');
};

/* ---------- start ---------- */
const boot = () => {
  fixedGuard(); root.classList.add('gy-js');
  scan(doc.body); loadFonts();
  new MutationObserver((ms) => {
    let gone = false;
    for (const m of ms) {
      if (m.type === 'attributes') {
        const n = m.attributeName;
        if (n.startsWith('data-gy-')) { const b = n.slice(8); if (MAP[b] && MAP[b].k === 'behavior') { detach(m.target, b); if (m.target.hasAttribute(n)) attach(m.target, b); } }
        else themeChanged(); /* a nested scope changed its theme or mode */
        continue;
      }
      m.addedNodes.forEach((n) => n.nodeType === 1 && scan(n));
      if (m.removedNodes.length) gone = true;
    }
    /* one pass for the whole batch, after moves have settled */
    if (gone && live.size) queueMicrotask(() => { for (const el of [...live.keys()]) if (!el.isConnected) detach(el); });
  }).observe(doc.body, { subtree: true, childList: true, attributes: true, attributeFilter: behaviors.map((b) => 'data-gy-' + b).concat('data-theme', 'data-mode') });
  new MutationObserver(themeChanged).observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-mode', 'data-motion', 'data-density', 'style'] });
  /* have chart code at hand so printing before scrolling still works */
  if (doc.querySelector('gy-chart')) (win.requestIdleCallback || setTimeout)(() => G.renderAll && G.need('chart').then(() => new Set([...doc.querySelectorAll('gy-chart')].map((x) => x.getAttribute('type'))).forEach((t) => t && G.use('chart', t).catch(() => {}))).catch(warn));
  /* deferred scripts after this one may still want to listen, so wait for them */
  const fire = () => doc.dispatchEvent(new CustomEvent('gy:ready')), nav = performance.getEntriesByType('navigation')[0];
  if (doc.readyState === 'interactive' && nav && !nav.domContentLoadedEventStart) doc.addEventListener('DOMContentLoaded', fire, { once: true }); else fire();
};
doc.readyState === 'loading' ? doc.addEventListener('DOMContentLoaded', boot) : boot();
