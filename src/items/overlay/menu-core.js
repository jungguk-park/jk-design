/* Menu keyboard and selection logic shared by menu and context-menu. Not an item. */
import { cho, KEY } from './hangul.js';
export const wireMenu = (host, panel, close) => {
  const all = () => [...panel.querySelectorAll('button, a[href]')];
  const items = () => all().filter((i) => !i.disabled && i.getAttribute('aria-disabled') !== 'true');
  panel.setAttribute('role', 'menu'); panel.tabIndex = -1;
  for (const i of all()) { if (!i.hasAttribute('role')) i.setAttribute('role', 'menuitem'); i.tabIndex = -1; if (i.localName === 'button') i.type = 'button'; }
  const label = (i) => (i.querySelector('span') || i).textContent.trim().toLowerCase();
  let latin = '', korean = '', timer;
  host.on(panel, 'keydown', (e) => {
    const list = items(), at = list.indexOf(document.activeElement), go = (i) => { e.preventDefault(); list[(i + list.length) % list.length]?.focus(); };
    if (e.key === 'ArrowDown') go(at + 1);
    else if (e.key === 'ArrowUp') go(at < 0 ? -1 : at - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(-1);
    else if (e.key === 'Tab') { e.preventDefault(); close(); }
    else if (e.key === ' ' && document.activeElement.localName === 'a') { e.preventDefault(); document.activeElement.click(); }
    else if (!e.ctrlKey && !e.metaKey && !e.altKey && (/^Key|^Digit/.test(e.code))) {
      clearTimeout(timer); timer = setTimeout(() => { latin = korean = ''; }, 600);
      latin += e.code.slice(-1).toLowerCase(); korean += KEY[e.code] || '?';
      const again = latin.length > 1 ? 0 : 1, order = [...list.slice(Math.max(0, at) + again), ...list.slice(0, Math.max(0, at) + again)];
      const hit = order.find((i) => label(i).startsWith(latin) || cho(label(i)).startsWith(korean));
      if (hit) { e.preventDefault(); hit.focus(); }
    }
  });
  host.on(panel, 'pointermove', (e) => { const i = e.target.closest('button, a[href]'); if (e.pointerType !== 'touch' && i !== document.activeElement) (items().includes(i) ? i : panel).focus({ preventScroll: true }); });
  host.on(panel, 'pointerleave', () => { if (panel.matches(':popover-open')) panel.focus({ preventScroll: true }); });
  host.on(panel, 'click', (e) => {
    const i = e.target.closest('button, a[href]'); if (!items().includes(i)) { if (i) e.preventDefault(); return; }
    const role = i.getAttribute('role');
    if (role === 'menuitemcheckbox') i.setAttribute('aria-checked', i.getAttribute('aria-checked') !== 'true');
    if (role === 'menuitemradio') (i.closest('[role="group"]') || panel).querySelectorAll('[role="menuitemradio"]').forEach((r) => r.setAttribute('aria-checked', r === i));
    host.emit('gy-select', { value: i.dataset.value ?? label(i), checked: i.getAttribute('aria-checked') === 'true', item: i });
    if (role === 'menuitem') close();
  });
  host.off(() => clearTimeout(timer));
  return { first: () => items()[0]?.focus(), last: () => items().at(-1)?.focus() };
};
