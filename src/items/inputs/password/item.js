import G from '@gyeol/core';
const EASY = /^(?:password|passw0rd|qwerty|asdf|abc|iloveyou|admin|welcome|dkssud|tkfkd|qlalfqjsgh)/i; // the last three are Korean words typed on a Latin keyboard
const RUNS = 'abcdefghijklmnopqrstuvwxyz 01234567890 qwertyuiop asdfghjkl zxcvbnm';
/* 0 empty .. 4 strong, plus the one thing that would help most */
const judge = (v) => {
  if (!v) return [0, ''];
  const low = v.toLowerCase(); let weak = 0;
  for (let i = 0; i + 3 <= low.length; i++) { const s = low.slice(i, i + 3); if (s[0] === s[1] && s[1] === s[2] || !/\s/.test(s) && RUNS.includes(s)) weak++; }
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^a-zA-Z0-9]/].filter((r) => r.test(v)).length, len = v.length - weak;
  if (v.length < 8) return [1, `${8 - v.length}자를 더 써 주세요`];
  if (EASY.test(v)) return [1, '널리 쓰이는 낱말로 시작합니다'];
  if (weak > 1 && len < 12) return [1, '이어지거나 반복되는 글자를 줄여 주세요'];
  const score = (len >= 14 ? 3 : len >= 11 ? 2 : 1) + (kinds >= 3 ? 1 : 0) + (kinds >= 2 ? 0 : -1);
  const level = G.clamp(score, 1, 4);
  return [level, level > 3 ? '' : len < 14 ? '길수록 안전합니다. 낱말 서너 개를 이어 보세요' : '숫자나 기호를 섞어 보세요'];
};
const NAMES = ['', '약함', '보통', '좋음', '아주 좋음'];
G.element('gy-password', class extends G.Element {
  setup() {
    const input = this.$('input');
    this.$$('[data-part]').forEach((n) => n.remove());
    const eye = G.h('button', { type: 'button', class: 'gy-password-eye', 'data-part': '', 'aria-label': '비밀번호 보기', 'aria-pressed': 'false', html: G.svg('eye') });
    const say = G.h('span', { class: 'gy-sr', role: 'status', 'data-part': '' });
    input.after(eye); this.append(say);
    const reveal = (on) => { const s = input.selectionStart; input.type = on ? 'text' : 'password'; eye.setAttribute('aria-pressed', on); eye.innerHTML = G.svg(on ? 'eye-off' : 'eye'); if (document.activeElement === input) input.setSelectionRange(s, s); };
    input.spellcheck = false; input.setAttribute('autocapitalize', 'off');
    this.on(eye, 'pointerdown', (e) => e.preventDefault()); // keep the caret where it is
    this.on(eye, 'click', () => reveal(input.type === 'password'));
    if (input.form) this.on(input.form, 'submit', () => reveal(false));
    this.off(() => reveal(false));
    const caps = (e) => {
      const on = !!(e.getModifierState && e.getModifierState('CapsLock')) && document.activeElement === input;
      if (on === this.hasAttribute('data-caps')) return; this.toggleAttribute('data-caps', on);
      this.$('.gy-password-caps')?.remove(); if (on) eye.before(G.h('span', { class: 'gy-password-caps', 'data-part': '', role: 'status' }, 'Caps Lock 켜짐'));
    };
    this.on(input, 'keydown', caps); this.on(input, 'keyup', caps); this.on(input, 'blur', () => caps({}));
    if (!this.bool('strength')) return;
    const bars = [0, 1, 2, 3].map(() => G.h('i')), text = G.h('span'), meter = G.h('div', { class: 'gy-password-meter', 'data-part': '', id: G.id(input) + '-meter' }, bars, text);
    this.append(meter); let t = 0;
    const d = input.getAttribute('aria-describedby') || ''; if (!d.includes(meter.id)) input.setAttribute('aria-describedby', `${d} ${meter.id}`.trim());
    const draw = () => {
      const [level, tip] = judge(input.value); meter.dataset.level = level;
      bars.forEach((b, i) => b.toggleAttribute('data-on', i < level));
      text.replaceChildren(...level ? [G.h('b', {}, NAMES[level]), tip && ` · ${tip}`].filter(Boolean) : ['8자 이상으로 만들어 주세요']);
      return level;
    };
    draw(); this.off(() => clearTimeout(t));
    this.on(input, 'input', () => { const level = draw(); clearTimeout(t); t = setTimeout(() => (say.textContent = level ? '안전도 ' + text.textContent : ''), 900); this.emit('gy-strength', { level }); });
    this.on(document, 'reset', (e) => { if (e.target === input.form) setTimeout(draw); });
  }
});
