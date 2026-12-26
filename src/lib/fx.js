/* Host for <gy-fx> and <gy-media>: lazy mount, pause when unseen, resolution governor,
   context cap, reduced-motion still frame, live theme colours, pointer smoothing. */
import G from '@gyeol/core';

const MAX = 8;                       // live contexts allowed at once
const alive = new Set();             // mounted stages, oldest first
const DPR_CAP = 1.75;

/* [data-fallback] child: shown when the effect cannot run, and until it runs if there is nothing else to see.
   Without WebGL the fixed height goes too, unless the page sets min-height. */
G.css('fx-host', `gy-fx.is-live > [data-fallback], gy-fx:not(.is-fallback):has(> :not([data-fallback], canvas)) > [data-fallback], gy-media:not(.is-fallback) > [data-fallback] { display: none; }
gy-media.is-fallback:has(> [data-fallback]) > :not([data-fallback]) { display: none; }
gy-fx.is-fallback:not([data-back]):is([transparent], :has(> *)) { height: auto !important; aspect-ratio: auto !important; }
[data-scene-track]:has(> gy-fx.is-fallback:only-child) { height: auto !important; }
gy-fx.is-fallback .gy-fx-words { margin: 0; padding: var(--gy-sp-6) var(--gy-sp-4); text-align: center; color: var(--gy-text); font-family: var(--gy-font-display); font-weight: var(--gy-fw-display); font-size: var(--gy-fs-5xl); line-height: 1.15; letter-spacing: var(--gy-tracking-display); word-break: keep-all; }`);
/* one line for the whole page, however many effects it has */
let told = false;
const noGL = () => { if (!told) { told = true; console.info('Gyeol: WebGL2를 쓸 수 없어 효과 대신 대체 내용을 보입니다.'); } };
/* a page may register { glsl } or { three } instead of { setup }; the library it needs loads here */
const prepare = async (def, kind) => {
  if (def.setup) return def;
  const lib = def.three ? 'three' : 'gl'; await G.need(lib);
  const L = G.lib[lib]; def.setup = def.three ? L.scene((api) => def.three(api, L), def) : L[kind === 'media' ? 'filter' : 'shader'](def.params, def.glsl, def);
  return def;
};

export const host = (el, tag) => {
  if (el._stage) return;
  const kind = tag === 'gy-fx' ? 'fx' : 'media';
  const st = el._stage = new Stage(el, kind);
  el._kill = () => { st.dispose(); el._stage = null; };
  st.start();
};

class Stage {
  constructor(el, kind) { this.el = el; this.kind = kind; this.t = 0; this.scale = 1; this.visible = false; this.slow = 0; this.offs = []; this.hover = 0; this.progress = kind === 'media' ? 1 : 0; }
  async start() {
    const { el, kind } = this;
    this.watch = new MutationObserver((ms) => {
      if (ms.some((m) => m.attributeName === (kind === 'fx' ? 'name' : 'fx'))) { this.unmount(); this.def = null; this.failed = false; el.classList.remove('is-fallback'); el.querySelectorAll(':scope > [data-auto]').forEach((n) => n.remove()); this.load(); } else { if (ms.some((m) => /^(style|class|colors|background|data-.*)$/.test(m.attributeName))) this.tint = {}; this.refresh(); }
    });
    this.watch.observe(el, { attributes: true });
    this.io = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; this.visible ? this.wake() : this.sleep(); }, { rootMargin: '80px' });
    this.io.observe(el);
    const on = (t, n, f) => { t.addEventListener(n, f, { passive: true }); this.offs.push(() => t.removeEventListener(n, f)); };
    on(document, 'visibilitychange', () => (document.hidden ? this.stop() : this.visible && this.wake()));
    on(document, 'gy:theme', () => { this.tint = {}; this.refresh(); this.visible && this.wake(); });
    /* pointer is tracked on window so effects behind content still react */
    const p = this.raw = { x: 0.5, y: 0.5, over: 0 };
    this.pointer = { x: 0.5, y: 0.5, vx: 0, vy: 0, over: 0, down: false };
    on(window, 'pointermove', (e) => { if (!this.live) return; const r = this.rect || (this.rect = el.getBoundingClientRect()); p.x = (e.clientX - r.left) / r.width; p.y = (e.clientY - r.top) / r.height; p.over = p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1 ? 1 : 0; if (!this.raf) this.kick(); });
    on(window, 'scroll', () => { this.rect = null; }); on(document.documentElement, 'pointerleave', () => { p.over = 0; });
    on(window, 'pointerdown', () => { this.pointer.down = !!p.over; }); on(window, 'pointerup', () => { this.pointer.down = false; });
    this.ro = new ResizeObserver(() => { this.rect = null; this.size(); }); this.ro.observe(el);
    this.focusOn = 0;
    if (kind === 'media') { on(el, 'focusin', () => { this.focusOn = 1; this.kick(); }); on(el, 'focusout', () => { this.focusOn = 0; }); this.api(); }
    await this.load();
  }
  async load() {
    const name = this.el.getAttribute(this.kind === 'fx' ? 'name' : 'fx');
    if (!name) return;
    if (!G.defs[this.kind][name] && !G.map[name]) { /* registered by the page, maybe later than this */
      const late = setTimeout(() => console.warn(`Gyeol: unknown ${this.kind} "${name}"`), 4000), add = (e) => { if (e.detail.name === name && e.detail.kind === this.kind) { off(); if (!this.gone) this.load(); } }, off = () => { clearTimeout(late); document.removeEventListener('gy:defined', add); };
      document.addEventListener('gy:defined', add); this.offs.push(off); return;
    }
    try { const def = await prepare(await G.use(this.kind, name), this.kind); if (this.el.getAttribute(this.kind === 'fx' ? 'name' : 'fx') !== name) return; this.def = def; } catch (e) { this.fail(e); return; }
    if (this.visible && !this.gone) this.wake();
  }
  parse() {
    const o = {}, ps = this.def.params || {};
    for (const k in ps) o[k] = this.el.hasAttribute(k) ? G.cast(this.el.getAttribute(k), ps[k]) : ps[k].default;
    return o;
  }
  ctx() {
    const s = this, el = this.el;
    return this._ctx ||= {
      host: el, get canvas() { return s.canvas; }, get params() { return s.params; }, get pointer() { return s.pointer; },
      get width() { return s.w; }, get height() { return s.h; }, get dpr() { return s.dpr; }, get reduced() { return G.reduced; }, get dark() { return G.isDark(el); },
      get hover() { return s.hover; }, get progress() { return s.progress; }, get scroll() { return s.scroll || 0; }, get velocity() { return s.vel || 0; }, get sources() { return s.sources; },
      get low() { return G.saveData || (navigator.hardwareConcurrency || 8) <= 4 || el.getAttribute('quality') === 'low'; },
      color: (n) => [...((s.tint ||= {})[n] ||= G.color(el, n))],
      /* four effect colours + .bg ; override with colors="#a,#b,var(--x)" */
      colors: () => { const c = (el.getAttribute('colors') || '').split(/,(?![^(]*\))/).map((x) => x.trim()).filter(Boolean); const get = this._ctx.color, out = [0, 1, 2, 3].map((i) => get(c.length ? c[i % c.length] : 'fx-' + (i + 1)).slice(0, 3)); out.bg = get(el.getAttribute('background') || 'fx-bg').slice(0, 3); return out; },
      redraw: () => s.kick(),
    };
  }
  async mount() {
    if (this.live || this.mounting || !this.def || this.gone) return;
    this.mounting = true;
    try {
      if (this.kind === 'media') await this.collect();
      if (this.gone) return;
      if (this.still) this.unmount();
      /* over the cap the oldest unseen one goes; when all are on screen the oldest stays as a still picture of its last frame */
      while (alive.size >= MAX) { const old = [...alive].find((s) => !s.visible) || alive.values().next().value; old.visible ? old.freeze() : old.unmount(); }
      this.params = this.parse();
      this.canvas = G.h('canvas', { 'aria-hidden': 'true' }); this.el.appendChild(this.canvas);
      /* lost while showing (GPU reset, a browser's own context limit): come back shortly, and give the place to the fallback if it keeps happening */
      const cv = this.canvas; cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (!this.live || this.canvas !== cv) return; this.unmount(); this.lost = (this.lost || 0) + 1; if (this.lost > 3) this.fail(new Error('WebGL context lost')); else this.back = setTimeout(() => this.visible && this.wake(), 500); });
      this.measure();
      this.live = await this.def.setup(this.ctx());
      if (this.gone) { this.unmount(); return; }
      alive.add(this);
      this.size(true);
      if (this.kind === 'media' && this.reveal !== undefined) this.enter();
      this.draw(0);
      this.el.classList.add('is-live'); this.el.dispatchEvent(new CustomEvent('gy:live', { bubbles: true }));
    } catch (e) { this.fail(e); }
    finally { this.mounting = false; }
  }
  /* say why once, then hand the place over to ordinary HTML */
  fail(e) {
    const el = this.el; this.failed = true; if (this.canvas) this.canvas.remove(); this.canvas = null; this.live = null;
    e.name === 'NoWebGL' ? noGL() : console.warn(`Gyeol fx "${el.getAttribute('name') || el.getAttribute('fx')}":`, e.message);
    if (!el.childElementCount && this.def && this.def.fallback) { const f = this.def.fallback(el, this.parse()); if (f) el.append(G.h('div', { 'data-fallback': '', 'data-auto': '' }, f)); }
    el.classList.add('is-fallback'); el.dispatchEvent(new CustomEvent('gy:fallback', { bubbles: true }));
  }
  measure() { this.w = Math.max(1, this.el.clientWidth); this.h = Math.max(1, this.el.clientHeight); const q = parseFloat(this.el.getAttribute('quality')); this.dpr = Math.min(devicePixelRatio || 1, DPR_CAP) * (q > 0 ? q : 1) * this.scale; const cap = this.def && this.def.maxPixels || 2.6e6; const px = this.w * this.h * this.dpr * this.dpr; if (px > cap) this.dpr *= Math.sqrt(cap / px); }
  size(force) {
    if (!this.live) return;
    const w = this.w, h = this.h, d = this.dpr; this.measure();
    if (!force && w === this.w && h === this.h && d === this.dpr) return;
    this.canvas.width = Math.round(this.w * this.dpr); this.canvas.height = Math.round(this.h * this.dpr);
    this.live.resize && this.live.resize(this.w, this.h, this.dpr);
    if (!force) this.draw(0);
  }
  refresh() { if (!this.live) return; this.params = this.parse(); this.live.update && this.live.update(this.params); this.kick(); }
  wake() { clearTimeout(this.bye); if (this.failed) return; if (!this.live) { this.mount().then(() => this.kick()); return; } this.kick(); }
  sleep() { this.stop(); clearTimeout(this.bye); this.bye = setTimeout(() => { if (!this.visible) this.unmount(); }, 6000); }
  kick() { if (this.raf || !this.live || !this.visible || document.hidden) return; this.last = performance.now(); this.raf = requestAnimationFrame((n) => this.loop(n)); }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  loop(now) {
    this.raf = 0; if (!this.live) return;
    const ms = now - this.last, dt = G.clamp(ms / 1000, 0, 0.05); this.last = now;
    this.draw(dt);
    /* governor: sustained slow frames lower the resolution, never the frame rate */
    this.slow = ms > 24 && ms < 200 ? this.slow + 1 : Math.max(0, this.slow - 0.5);
    if (this.slow > 24 && this.scale > 0.45) { this.scale *= 0.78; this.slow = 0; this.size(); }
    const still = G.reduced || this.el.hasAttribute('paused');
    const settling = Math.abs(this.hover - this.hoverTo) > 0.002 || this.tw;
    if ((!still && !(this.def.still && !settling && !this.raw.over && !this.vel)) || (settling && !G.reduced)) this.raf = requestAnimationFrame((n) => this.loop(n));
  }
  draw(dt) {
    if (!this.live) return;
    const p = this.pointer, r = this.raw, k = 1 - Math.exp(-dt * 9);
    if (!G.reduced) { const ox = p.x, oy = p.y; p.x += (r.x - p.x) * k; p.y += (r.y - p.y) * k; const inv = dt ? 1 / dt : 0; p.vx += ((p.x - ox) * inv - p.vx) * k; p.vy += ((oy - p.y) * inv - p.vy) * k; p.over += (r.over - p.over) * (1 - Math.exp(-dt * 5)); }
    this.hoverTo = this.kind === 'media' && (r.over || this.focusOn || this.el.hasAttribute('active')) ? 1 : 0;
    this.hover = G.reduced ? 0 : this.hover + (this.hoverTo - this.hover) * (1 - Math.exp(-dt * 6));
    if (this.kind === 'media' && !G.reduced) { const b = this.el.getBoundingClientRect(), s = G.clamp((innerHeight - b.top) / (innerHeight + b.height)); const v = dt && this.scroll !== undefined ? (s - this.scroll) / dt : 0; this.vel = (this.vel || 0) + (v - (this.vel || 0)) * k; if (Math.abs(this.vel) < 0.001) this.vel = 0; this.scroll = s; }
    const sp = this.params.speed;
    this.t += dt * (typeof sp === 'number' ? sp : 1);
    this.live.frame && this.live.frame(this.t + (this.def.start ?? 8), dt);
  }
  unmount() { this.stop(); alive.delete(this); const l = this.live; this.live = null; this.el.classList.remove('is-live'); if (l && l.destroy) l.destroy(); this.canvas && this.canvas.remove(); this.canvas = null; this.still && this.still.remove(); this.still = null; }
  freeze() { this.draw(0); const c = this.canvas, s = G.h('canvas', { 'aria-hidden': 'true' }); s.width = c.width; s.height = c.height; s.getContext('2d').drawImage(c, 0, 0); this.unmount(); this.still = s; this.el.append(s); this.el.classList.add('is-live'); }
  dispose() { this.gone = true; clearTimeout(this.bye); clearTimeout(this.back); clearInterval(this.auto); this.unmount(); this.io.disconnect(); this.ro.disconnect(); this.watch.disconnect(); this.offs.forEach((f) => f()); }

  /* ---- media only ---- */
  async collect() {
    const all = [...this.el.querySelectorAll('img,video')].filter((m) => !m.closest('[data-fallback]'));
    if (!all.length) throw new Error('gy-media needs an <img> or <video> child');
    this.all = all; this.index = this.index || 0;
    await Promise.all(all.map((m) => { if (m.localName === 'img') { m.loading = 'eager'; return m.decode().catch(() => {}); } return m.readyState > 1 || m.error ? 0 : new Promise((r) => { m.addEventListener('loadeddata', r, { once: true }); m.addEventListener('error', r, { once: true }); }); }));
    if (all[this.index].localName === 'img' ? !all[this.index].naturalWidth : all[this.index].readyState < 2) throw new Error('image or video did not load');
    this.sources = [all[this.index], all[(this.index + 1) % all.length]];
    this.reveal = this.def.reveal ? 1 : undefined;
    if (this.def.reveal && !this.shown) this.progress = G.reduced ? 1 : 0;
    if (this.def.slides) this.progress = 0;
  }
  enter() {
    if (this.shown || G.reduced || this.el.getAttribute('trigger') === 'manual') { return; }
    this.shown = true;
    G.inView(this.el, () => this.play(), { threshold: 0.25 });
  }
  play(from = 0, to = 1) {
    const ms = parseFloat(this.el.getAttribute('duration')) || 1400;
    this.tw && this.tw.cancel(); this.kick();
    const tw = this.tw = G.tween(ms, (v) => { this.progress = from + (to - from) * v; if (!this.raf) this.kick(); }, (t) => t * t * (3 - 2 * t));
    return tw.then(() => { if (this.tw === tw) this.tw = null; });
  }
  async go(i) {
    if (!(this.live || this.failed) || !this.all || this.tw) return;
    const n = this.all.length; i = ((i % n) + n) % n; if (i === this.index) return;
    if (this.failed) { this.index = i; this.all.forEach((m, k) => { m.style.display = k === i ? 'block' : 'none'; }); this.el.dispatchEvent(new CustomEvent('gy:slide', { bubbles: true, detail: { index: i } })); return; } /* no WebGL: plain swap */
    this.sources = [this.all[this.index], this.all[i]]; this.live.put(0, this.sources[0]); this.live.put(1, this.sources[1]);
    this.el.dispatchEvent(new CustomEvent('gy:slide', { bubbles: true, detail: { index: i } }));
    await this.play(); if (!this.live) return;
    this.index = i; this.sources = [this.all[i], this.all[(i + 1) % n]]; this.live.put(0, this.all[i]); this.live.put(1, this.sources[1]); this.progress = 0; this.draw(0);
  }
  api() {
    const el = this.el, s = this;
    el.play = () => (s.shown = true, s.play()); el.reset = () => { s.progress = 0; s.draw(0); s.kick(); };
    el.go = (i) => s.go(i); el.next = () => s.go(s.index + 1); el.prev = () => s.go(s.index - 1);
    Object.defineProperty(el, 'index', { get: () => s.index || 0, configurable: true });
    const auto = parseFloat(el.getAttribute('autoplay'));
    if (auto > 0) this.auto = setInterval(() => { if (this.visible && !this.raw.over && !this.focusOn && !G.reduced && !document.hidden && !el.hasAttribute('paused')) el.next(); }, auto * 1000);
  }
}
