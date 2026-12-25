import G from '@gyeol/core';
import { params } from './item.json';
/* Every sound is a few short notes: [start s, length s, from Hz, to Hz, loudness, wave] or [start, length, filter from, filter to, loudness, 'noise'] */
const SOUNDS = {
  tap: [[0, 0.045, 1500, 620, 0.32, 'sine'], [0, 0.012, 4200, 4200, 0.12, 'noise']],
  tick: [[0, 0.016, 3200, 2600, 0.2, 'triangle']],
  pop: [[0, 0.09, 320, 880, 0.36, 'sine']],
  on: [[0, 0.06, 620, 640, 0.26, 'triangle'], [0.055, 0.1, 930, 940, 0.26, 'triangle']],
  off: [[0, 0.06, 760, 740, 0.24, 'triangle'], [0.055, 0.1, 500, 490, 0.24, 'triangle']],
  success: [[0, 0.16, 587, 587, 0.2, 'triangle'], [0.09, 0.18, 740, 740, 0.2, 'triangle'], [0.18, 0.42, 880, 880, 0.22, 'triangle'], [0.18, 0.3, 1760, 1760, 0.05, 'sine']],
  error: [[0, 0.11, 220, 196, 0.34, 'triangle'], [0.13, 0.17, 185, 165, 0.34, 'triangle']],
  notify: [[0, 0.5, 1175, 1175, 0.18, 'sine'], [0, 0.22, 2350, 2350, 0.05, 'sine'], [0.13, 0.6, 1568, 1568, 0.16, 'sine']],
  swipe: [[0, 0.17, 700, 3400, 0.3, 'noise']],
  wood: [[0, 0.07, 900, 760, 0.4, 'sine'], [0, 0.03, 2300, 2100, 0.14, 'sine']],
};
let ctx, out, hiss, last = 0, volume = 0.6, enabled = false;
try { enabled = localStorage.getItem('gy-sfx') === 'on'; } catch {}
const audio = () => {
  if (ctx) return ctx;
  const A = window.AudioContext; if (!A) return null;
  ctx = new A(); out = ctx.createGain(); out.gain.value = volume; out.connect(ctx.destination);
  hiss = ctx.createBuffer(1, ctx.sampleRate / 4, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return ctx;
};
/* play('note', { freq, length, wave, gain }): one struck or plucked note. No minimum gap, so chords work */
const note = ({ freq = 440, length = 0.9, wave = 'triangle', gain = 1 } = {}) => {
  if (!enabled || document.hidden || !audio()) return false;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  const t = ctx.currentTime + 0.005, f = G.clamp(freq, 30, 8000), body = ctx.createGain(); body.connect(out); let left = 2;
  for (const [mul, loud, w, len] of [[1, 0.2, wave, length], [2, 0.05, 'sine', length * 0.5]]) { /* the octave above fades first, as on a string */
    const g = ctx.createGain(), o = ctx.createOscillator(); o.type = w; o.frequency.value = f * mul; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, loud * gain), t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(body); o.start(t); o.stop(t + len + 0.02); o.onended = () => { g.disconnect(); if (!--left) body.disconnect(); };
  }
  return true;
};
/* Held sounds. Each builder returns { set({freq}), stop(at) }; wind, rain and waves are filtered noise, hum is two soft detuned voices */
const HELD = {
  hum(to, o) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; f.connect(to); const v = [[1, 0.13], [1.004, 0.11], [1.5, 0.05], [2.003, 0.03]].map(([m, k]) => { const x = ctx.createOscillator(), g = ctx.createGain(); x.type = 'triangle'; x.frequency.value = o.freq * m; g.gain.value = k; x.connect(g).connect(f); x.start(); return [x, m]; }); return { set: (n) => v.forEach(([x, m]) => x.frequency.setTargetAtTime(n.freq * m, ctx.currentTime, 0.12)), stop: (t) => v.forEach(([x]) => x.stop(t)) }; },
  note(to, o) { const v = [[1, 0.17, o.wave || 'triangle'], [2, 0.03, 'sine']].map(([m, k, w]) => { const x = ctx.createOscillator(), g = ctx.createGain(); x.type = w; x.frequency.value = o.freq * m; g.gain.value = k; x.connect(g).connect(to); x.start(); return [x, m]; }); return { set: (n) => v.forEach(([x, m]) => x.frequency.setTargetAtTime(n.freq * m, ctx.currentTime, 0.025)), stop: (t) => v.forEach(([x]) => x.stop(t)) }; },
  wind: (to) => air(to, 'bandpass', 380, 0.8, 0.11, 260, 0.9), rain: (to) => air(to, 'highpass', 2600, 0.4, 0.23, 300, 0.12), waves: (to) => air(to, 'lowpass', 620, 0.3, 0.12, 380, 0.7),
};
let long;
const air = (to, type, freq, q, rate, sweep, loud) => {
  if (!long) { long = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate); const d = long.getChannelData(0), n = d.length, m = ctx.sampleRate / 2; for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; for (let i = 0; i < m; i++) d[i] = d[i] * Math.sqrt(i / m) + (Math.random() * 2 - 1) * Math.sqrt(1 - i / m); }
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), l = ctx.createOscillator(), a = ctx.createGain(), b = ctx.createGain(); s.buffer = long; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = loud * 0.6; l.frequency.value = rate; a.gain.value = sweep; b.gain.value = loud * 0.35;
  s.connect(f).connect(g).connect(to); l.connect(a).connect(f.frequency); l.connect(b).connect(g.gain); s.start(); l.start(); return { set() {}, stop: (t) => { s.stop(t); l.stop(t); } };
};
const holds = new Set();
const hold = (name = 'hum', o = {}) => {
  if (!HELD[name]) throw new Error(`Gyeol.sfx: "${name}" 소리는 이어 낼 수 없습니다. ${Object.keys(HELD).join(', ')} 중에서 고르세요`);
  const st = { freq: name === 'hum' ? 110 : 440, gain: 1, ...o }; let v = null, bus = null, over = false;
  const h = {
    /* called whenever the switch changes: a held sound waits silently until sound is on */
    sync() { const on = enabled && !over; if (on === !!v || (on && !audio())) return; const t = ctx.currentTime; if (on) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); bus = ctx.createGain(); bus.gain.setValueAtTime(0, t); bus.gain.linearRampToValueAtTime(st.gain, t + (st.fade ?? (name === 'note' ? 0.03 : 1.2))); bus.connect(out); v = HELD[name](bus, st); } else { const f = Math.max(0.02, st.fade ?? (name === 'note' ? 0.18 : 0.7)), b = bus; b.gain.cancelScheduledValues(t); b.gain.setTargetAtTime(0, t, f / 4); v.stop(t + f * 1.5); v = bus = null; setTimeout(() => b.disconnect(), f * 1500 + 100); } },
    set(n) { Object.assign(st, n); if (v) { v.set(st); if ('gain' in n) { bus.gain.cancelScheduledValues(ctx.currentTime); bus.gain.setTargetAtTime(st.gain, ctx.currentTime, 0.08); } } return h; },
    stop() { over = true; h.sync(); holds.delete(h); }, get playing() { return !!v; },
  };
  holds.add(h); h.sync(); return h;
};
document.addEventListener('visibilitychange', () => { if (!ctx || !holds.size) return; document.hidden ? ctx.suspend() : enabled && ctx.resume().catch(() => {}); });
const play = (name, gain = 1) => {
  if (name === 'note') return note(gain);
  const notes = SOUNDS[name], now = performance.now(); if (!enabled || !notes || document.hidden || now - last < 35 || !audio()) return false;
  last = now; if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  const t0 = ctx.currentTime + 0.005;
  for (const [at, len, from, to, loud, wave] of notes) {
    const t = t0 + at, g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(loud * gain, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + len); g.connect(out);
    const noise = wave === 'noise', src = noise ? ctx.createBufferSource() : ctx.createOscillator(); let pitch = src.frequency;
    if (noise) { src.buffer = hiss; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.1; src.connect(f).connect(g); pitch = f.frequency; } else { src.type = wave; src.connect(g); }
    pitch.setValueAtTime(from, t); pitch.exponentialRampToValueAtTime(to, t + len); src.start(t); src.stop(t + len + 0.02); src.onended = () => g.disconnect();
  }
  return true;
};
const switches = new Set();
const set = (v) => {
  v = !!v; if (v === enabled) return v; enabled = v; try { localStorage.setItem('gy-sfx', v ? 'on' : 'off'); } catch {}
  switches.forEach((f) => f()); holds.forEach((h) => h.sync()); if (v) { last = 0; play('on'); } document.dispatchEvent(new CustomEvent('gy:sfx', { detail: { enabled: v } })); return v;
};
G.sfx = { play, hold, names: Object.keys(SOUNDS), holds: Object.keys(HELD), enable: () => set(true), disable: () => set(false), toggle: (v = !enabled) => set(v), get enabled() { return enabled; }, get volume() { return volume; }, set volume(v) { volume = G.clamp(v); if (out) out.gain.value = volume; } };

const state = (el) => { const b = el.matches('input[type="checkbox"], input[type="radio"]') ? el : el.querySelector('input[type="checkbox"]'); return b ? b.checked : (el.getAttribute('aria-pressed') ?? el.getAttribute('aria-expanded') ?? el.getAttribute('aria-checked')) === 'true'; };
G.behavior('sfx', {
  params,
  mount(el, o) {
    const ac = new AbortController(), sig = { signal: ac.signal };
    if (o.sound === 'switch') {
      const box = el.matches('input[type="checkbox"]') ? el : null, sync = () => (box ? (box.checked = enabled) : el.setAttribute('aria-pressed', enabled)); sync(); switches.add(sync);
      el.addEventListener(box ? 'change' : 'click', () => set(box ? box.checked : !enabled), sig);
      return () => { ac.abort(); switches.delete(sync); };
    }
    const type = o.on === 'hover' ? 'pointerenter' : o.on === 'auto' ? (el.matches('input, select, textarea') ? 'change' : el.localName === 'form' ? 'submit' : 'click') : o.on;
    /* the state is read after the page's own handler has changed it */
    el.addEventListener(type, (e) => { if (o.on === 'hover' && e.pointerType !== 'mouse') return; if (o.sound === 'toggle') setTimeout(() => play(state(el) ? "on" : "off", o.gain)); else if (o.sound === 'note') note(o); else play(o.sound, o.gain); }, sig);
    return () => ac.abort();
  },
});
