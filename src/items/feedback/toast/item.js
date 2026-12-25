import G from '@gyeol/core';
const ICON = { info: 'info', success: 'circle-check', warning: 'triangle-alert', danger: 'circle-alert' };
let host;
G.element('gy-toast', class extends G.Element {
  setup() {
    host = this; this.items ||= [];
    if (!this.polite) {
      this.polite = G.h('div', { class: 'gy-sr', 'aria-live': 'polite' }); this.now = G.h('div', { class: 'gy-sr', 'aria-live': 'assertive' });
      this.append(this.polite, this.now); this.home = this.parentNode;
      this.popover = 'manual'; this.setAttribute('role', 'region'); this.setAttribute('aria-label', '알림'); this.tabIndex = -1;
    }
    this.showPopover();
    const hold = () => this.pause(true), go = () => { if (!this.matches(':hover, :focus-within') && !document.hidden) this.pause(false); };
    this.on(this, 'pointerenter', hold); this.on(this, 'pointerleave', () => setTimeout(go)); this.on(this, 'focusin', hold); this.on(this, 'focusout', () => setTimeout(go));
    this.on(document, 'visibilitychange', () => (document.hidden ? hold() : go()));
    this.on(document, 'keydown', (e) => { if (e.key === 'F8' && this.items.length) { e.preventDefault(); this.back = document.activeElement; this.items[0].el.querySelector('button').focus(); } if (e.key === 'Escape' && this.contains(document.activeElement)) { e.preventDefault(); this.items.find((t) => t.el.contains(document.activeElement))?.close(); } });
    /* a modal makes the rest of the page inert, so live inside it while it is open */
    this.on(document, 'close', (e) => { if (e.target.contains(this)) this.move(); }, { capture: true });
    this.on(window, 'resize', () => this.clear()); this.on(document, 'transitionend', (e) => { if (e.target === this.parentNode) this.clear(); });
    if (this.items.length) { // put back after its dialog was removed
      this.items.forEach((t) => t.left && this.arm(t)); this.lay();
    }
  }
  teardown() {
    this.items.forEach((t) => clearTimeout(t.timer)); this.held = false; if (host === this) host = null;
    if (this.parentNode && this.home.isConnected) this.home.append(this); // the dialog around it was removed
  }
  move() { const to = [...document.querySelectorAll('dialog:modal')].at(-1) || this.home; if (this.parentNode !== to) { to.append(this); this.showPopover(); } this.clear(); }
  /* stay above the button row of the dialog or drawer we are in */
  clear() {
    this.style.removeProperty('--_lift'); if (this.parentNode === this.home || this.str('position').startsWith('top')) return;
    const foot = this.parentNode.querySelector('.gy-drawer-foot, .gy-dialog-foot, footer'); if (!foot) return;
    const f = foot.getBoundingClientRect(), a = this.getBoundingClientRect(), tall = this.items[0]?.el.offsetHeight || 52;
    if (f.left < a.right && f.right > a.left && f.bottom > a.bottom - tall) this.style.setProperty('--_lift', innerHeight - f.top + 12 + 'px');
  }
  pause(on) {
    if (on === !!this.held) return; this.held = on; this.toggleAttribute('data-open', on);
    for (const t of this.items) { if (!t.left) continue; if (on) { clearTimeout(t.timer); t.left = Math.max(1200, t.left - (Date.now() - t.from)); } else this.arm(t); }
    this.lay();
  }
  arm(t) { t.from = Date.now(); t.timer = setTimeout(t.close, t.left); }
  lay() {
    let y = 0;
    this.items.forEach((t, i) => { t.el.toggleAttribute('data-back', i > 0); }); const hs = this.items.map((t) => t.el.offsetHeight);
    this.items.forEach((t, i) => { const s = t.el.style; s.setProperty('--_i', i); s.setProperty('--_y', y + 'px'); s.setProperty('--_front', hs[0] + 'px'); s.zIndex = 100 - i; t.el.toggleAttribute('data-far', i > 2); y += hs[i] + 10; });
    this.style.setProperty('--_h', (this.held ? y : (hs[0] || 0) + 24) + 'px');
  }
  add(msg, { type = 'info', action, duration = type === 'danger' ? 0 : action ? 10000 : 5000 } = {}) {
    const t = { left: duration };
    const close = t.close = (dir) => {
      const i = this.items.indexOf(t); if (i < 0) return;
      clearTimeout(t.timer); this.items.splice(i, 1);
      if (t.el.contains(document.activeElement)) (this.items[0]?.el.querySelector('button') || (this.back?.isConnected ? this.back : null) || document.body).focus?.();
      if (typeof dir === 'number') t.el.style.setProperty('--_x', dir * 120 + '%');
      t.el.toggleAttribute('data-out', true); t.el.inert = true; setTimeout(() => t.el.remove(), G.reduced ? 0 : 260);
      this.lay(); if (!this.items.length) setTimeout(() => { if (!this.matches(':hover')) this.pause(false); }, 0);
      this.emit('gy-dismiss', { type });
    };
    t.el = G.h('div', { class: 'gy-toast-item', 'data-type': type },
      G.h('span', { class: 'gy-toast-icon', html: G.svg(ICON[type]) }), G.h('p', null, msg),
      action && G.h('button', { type: 'button', class: 'gy-toast-action', onclick: () => { close(); action.onClick?.(); } }, action.label),
      G.h('button', { type: 'button', class: 'gy-toast-x', 'aria-label': '알림 닫기', onclick: () => close(), html: G.svg('x') }));
    this.swipe(t); this.items.unshift(t); this.append(t.el); this.move(); this.lay();
    const live = type === 'danger' ? this.now : this.polite, line = G.h('p', null, msg + (action ? `. ${action.label} 버튼은 F8` : ''));
    live.append(line); setTimeout(() => line.remove(), 4000);
    if (duration && !this.held) this.arm(t);
    return { close };
  }
  swipe(t) {
    let x0 = null, t0, dx = 0; const el = t.el;
    this.on(el, 'pointerdown', (e) => { if (e.button) return; x0 = e.clientX; t0 = e.timeStamp; dx = 0; if (e.pointerType === 'touch') this.pause(true); });
    this.on(el, 'pointermove', (e) => { if (x0 == null) return; dx = e.clientX - x0; if (Math.abs(dx) > 6 && !el.hasAttribute('data-drag')) { el.toggleAttribute('data-drag', true); el.setPointerCapture(e.pointerId); } if (el.hasAttribute('data-drag')) el.style.setProperty('--_x', dx + 'px'); });
    const end = (e) => { if (x0 == null) return; x0 = null; if (!el.hasAttribute('data-drag')) return; el.removeAttribute('data-drag'); if (e.type === 'pointerup' && (Math.abs(dx) > 90 || Math.abs(dx) / (e.timeStamp - t0) > 0.5)) t.close(Math.sign(dx)); else el.style.setProperty('--_x', '0px'); };
    this.on(el, 'pointerup', end); this.on(el, 'pointercancel', end);
    this.on(document, 'pointerdown', (e) => { if (e.pointerType === 'touch' && !this.contains(e.target)) this.pause(false); });
  }
});
G.toast = (msg, o) => { if (!host) document.body.append(document.createElement('gy-toast')); return host.add(msg, o); };
