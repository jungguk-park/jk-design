import G from '@gyeol/core';
G.element('gy-wheel-picker', class extends G.Element {
  setup() { this.$$('.gy-wheel-picker-wheel').forEach((w) => w.remove()); this.wheels = this.$$('select').map((s) => this.wheel(s)); }
  get value() { const v = {}; this.$$('select').forEach((s) => (v[s.name || s.id] = s.value)); return v; }
  /* the select stays the source of truth, so forms, defaults and no-JS keep working */
  wheel(sel) {
    const name = sel.getAttribute('aria-label') || sel.closest('label')?.firstChild.textContent.trim() || '';
    const el = G.h('div', { class: 'gy-wheel-picker-wheel', role: 'listbox', tabindex: '0', 'aria-label': name }); sel.after(el);
    let on = -1, quiet = 0, raf = 0, typed = '', tt = 0;
    const H = () => el.firstElementChild?.offsetHeight || 44;
    const mark = (i) => {
      if (i === on && el.children[i]?.hasAttribute('data-on')) return;
      const old = el.children[on], now = el.children[i]; on = i;
      if (old) { old.removeAttribute('data-on'); old.setAttribute('aria-selected', 'false'); }
      if (now) { now.dataset.on = ''; now.setAttribute('aria-selected', 'true'); el.setAttribute('aria-activedescendant', now.id); }
    };
    const go = (i, smooth) => { i = G.clamp(i, 0, el.children.length - 1); el.scrollTo({ top: i * H(), behavior: smooth && !G.reduced ? 'smooth' : 'instant' }); if (!smooth || G.reduced) mark(i); };
    const commit = () => { if (!el.offsetHeight || on === sel.selectedIndex || on < 0) return; sel.selectedIndex = on; sel.dispatchEvent(new Event('change', { bubbles: true })); this.emit('gy-change', { name: sel.name, value: this.value }); };
    const fill = () => { el.replaceChildren(...[...sel.options].map((o) => { const d = G.h('div', { role: 'option', 'aria-selected': 'false' }, G.h('span', null, o.text)); G.id(d, 'gy-wheel'); return d; })); on = -1; go(sel.selectedIndex); };
    fill();
    this.on(el, 'scroll', () => { raf ||= requestAnimationFrame(() => { raf = 0; if (el.offsetHeight) mark(G.clamp(Math.round(el.scrollTop / H()), 0, el.children.length - 1)); }); clearTimeout(quiet); quiet = setTimeout(commit, 140); }, { passive: true });
    this.on(el, 'click', (e) => { const i = [...el.children].indexOf(e.target.closest('[role="option"]')); if (i >= 0) { e.preventDefault(); go(i, true); } });
    this.on(el, 'keydown', (e) => {
      const n = el.children.length, base = target ?? on, to = { ArrowUp: base - 1, ArrowDown: base + 1, PageUp: base - 5, PageDown: base + 5, Home: 0, End: n - 1 }[e.key];
      if (to != null) { e.preventDefault(); jump(to); }
      else if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey) { clearTimeout(tt); tt = setTimeout(() => (typed = ''), 700); typed += e.key; const i = [...sel.options].findIndex((o) => o.text.replace(/^0+(?=\d)/, '').startsWith(typed.replace(/^0+(?=\d)/, ''))); if (i >= 0) jump(i); }
    });
    /* repeated arrow presses add up even while the wheel is still turning */
    let target = null; const jump = (i) => { target = G.clamp(i, 0, el.children.length - 1); jump.r ||= requestAnimationFrame(() => { jump.r = 0; go(target ?? on, true); }); clearTimeout(jump.t); jump.t = setTimeout(() => (target = null), 260); };
    this.on(sel, 'change', () => { if (sel.selectedIndex !== on) go(sel.selectedIndex, true); });
    const mo = new MutationObserver(fill); mo.observe(sel, { childList: true });
    /* inside a closed sheet the wheel has no height yet, so place it again when it appears */
    let tall = el.offsetHeight; /* only a height change: a late first report must not throw a turning wheel back */
    const ro = new ResizeObserver(() => { const h = el.offsetHeight; if (h && h !== tall) go(sel.selectedIndex); tall = h; }); ro.observe(el);
    this.off(() => { mo.disconnect(); ro.disconnect(); clearTimeout(quiet); clearTimeout(tt); clearTimeout(jump.t); cancelAnimationFrame(jump.r); cancelAnimationFrame(raf); el.remove(); });
    return el;
  }
});
