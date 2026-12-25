import G from '@gyeol/core';
import { params } from './item.json';
let current = null; // a new swap skips the running one, which must not clean up after it
G.behavior('page-transition', {
  params,
  mount(el, o) {
    const root = document.documentElement, body = el === document.body, ac = new AbortController();
    // the outgoing page opts in here; the incoming page needs the same rule in its own head
    const rule = body && !G.reduced ? document.head.appendChild(G.h('style', { html: '@view-transition{navigation:auto}' })) : null;
    const find = (id) => id && el.querySelector(`#${CSS.escape(id)}[data-page]`), home = el.querySelector('[data-page]:not([hidden])');
    const turn = (to) => { for (const p of to.parentNode.children) if (p.hasAttribute('data-page')) p.hidden = p !== to; };
    const go = (to, still) => {
      const swap = () => {
        turn(to); to.tabIndex = -1; to.focus({ preventScroll: true }); if (to.getBoundingClientRect().top < 0) to.scrollIntoView();
        el.dispatchEvent(new CustomEvent('gy-page', { bubbles: true, detail: { id: to.id } }));
      };
      if (!document.startViewTransition || G.reduced || still) return swap();
      if (!body) { root.dataset.gySwap = o.variant; root.style.setProperty('--gy-swap-r', getComputedStyle(el).borderRadius); el.style.viewTransitionName = 'gy-page'; }
      const vt = current = document.startViewTransition(swap); vt.ready.catch(() => {});
      vt.finished.finally(() => { if (current !== vt) { if (current.el !== el) el.style.viewTransitionName = ''; return; } delete root.dataset.gySwap; root.style.removeProperty('--gy-swap-r'); el.style.viewTransitionName = ''; }); vt.el = el;
    };
    // the back button returns to the previous inner page. Each container keeps its own place in history.state
    const here = () => find(history.state && history.state.gyPage && history.state.gyPage[home.id]) || find(decodeURIComponent(location.hash.slice(1))) || home;
    if (home) {
      if (here() !== home) turn(here());
      addEventListener('popstate', (e) => { const to = here(); if (to.hidden) go(to, e.hasUAVisualTransition); }, { signal: ac.signal });
    }
    el.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]'), to = a && find(decodeURIComponent(a.hash.slice(1)));
      if (!to || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault(); if (!to.hidden) return;
      history.pushState({ ...history.state, gyPage: { ...(history.state && history.state.gyPage), [home.id]: to.id } }, '', a.hash); go(to);
    }, { signal: ac.signal });
    return () => { ac.abort(); if (rule) rule.remove(); };
  },
});
