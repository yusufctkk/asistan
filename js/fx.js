// Ses, titreşim, konfeti, arka plan sesi
import { S } from './core.js';

let ctx = null;
function ac() {
  if (!ctx) {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return null;
    ctx = new A();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}
// Tarayıcılar sesi ilk dokunuştan sonra açar
export function unlockAudio() { const c = ac(); if (c) { const b = c.createBuffer(1, 1, 22050); const s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); } }

function tone(f, t0, dur, vol = 0.08, type = 'sine', f2) {
  const c = ctx; const o = c.createOscillator(); const g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t0);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
  o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + dur + 0.02);
}
export function sound(kind, n = 1) {
  if (!S.settings.sound) return;
  const c = ac(); if (!c) return;
  const t = c.currentTime + 0.01;
  try {
    switch (kind) {
      case 'tap': tone(1400, t, 0.04, 0.025); break;
      case 'check': { // seri büyüdükçe ses yükselir
        const base = 660 * Math.pow(1.06, Math.min(n - 1, 8));
        tone(base, t, 0.12, 0.07, 'triangle'); tone(base * 1.5, t + 0.07, 0.22, 0.06, 'sine'); break;
      }
      case 'step': tone(990, t, 0.08, 0.05, 'triangle'); break;
      case 'crit': [784, 988, 1175, 1568].forEach((f, i) => tone(f, t + i * 0.06, 0.25, 0.06, 'triangle')); break;
      case 'coin': tone(1318, t, 0.08, 0.05, 'square'); tone(1760, t + 0.07, 0.18, 0.04, 'square'); break;
      case 'level': [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * 0.09, 0.4, 0.07, 'triangle')); tone(2093, t + 0.5, 0.8, 0.04); break;
      case 'badge': [880, 1109, 1319, 1760].forEach((f, i) => tone(f, t + i * 0.07, 0.35, 0.06)); break;
      case 'chest': tone(200, t, 0.3, 0.1, 'sawtooth', 600); [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, t + 0.3 + i * 0.05, 0.5, 0.05)); break;
      case 'undo': tone(500, t, 0.15, 0.05, 'sine', 300); break;
      case 'soft': tone(523, t, 0.3, 0.05); tone(659, t + 0.1, 0.4, 0.04); break;
      case 'bell': [0, 0.5, 1.0].forEach(d => { tone(880, t + d, 0.8, 0.07); tone(1320, t + d, 0.6, 0.03); }); break;
    }
  } catch (e) {}
}
export function buzz(p) { if (S.settings.haptics && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} }

// ---------- konfeti ----------
let cv, cx, parts = [], raf = 0;
function ensureCanvas() {
  if (cv) return;
  cv = document.createElement('canvas'); cv.id = 'fx';
  document.body.appendChild(cv); cx = cv.getContext('2d');
  const rs = () => { const r = devicePixelRatio || 1; cv.width = innerWidth * r; cv.height = innerHeight * r; cx.setTransform(r, 0, 0, r, 0, 0); };
  rs(); addEventListener('resize', rs);
}
const COLS = () => {
  const st = getComputedStyle(document.documentElement);
  return [st.getPropertyValue('--a1').trim() || '#34d399', st.getPropertyValue('--a2').trim() || '#22d3ee', '#fde047', '#f472b6', '#ffffff', '#a78bfa'];
};
export function confetti(x, y, amount = 40, spread = 1) {
  if (S.settings.reduce || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  ensureCanvas();
  x ??= innerWidth / 2; y ??= innerHeight / 2.5;
  const cols = COLS();
  for (let i = 0; i < amount; i++) {
    const a = Math.random() * Math.PI * 2, v = (2 + Math.random() * 6) * spread;
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 4 * spread, g: 0.18, s: 4 + Math.random() * 5, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, c: cols[i % cols.length], life: 70 + Math.random() * 40, sh: Math.random() < 0.3 ? 1 : 0 });
  }
  if (!raf) loop();
}
export function rain(amount = 120) {
  if (S.settings.reduce) return;
  ensureCanvas(); const cols = COLS();
  for (let i = 0; i < amount; i++) parts.push({ x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * 0.6, vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 3, g: 0.05, s: 5 + Math.random() * 5, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, c: cols[i % cols.length], life: 220, sh: Math.random() < 0.3 ? 1 : 0 });
  if (!raf) loop();
}
function loop() {
  cx.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter(p => p.life > 0 && p.y < innerHeight + 30);
  for (const p of parts) {
    p.vy += p.g; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life--;
    cx.save(); cx.globalAlpha = Math.min(1, p.life / 30); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c;
    if (p.sh) { cx.beginPath(); cx.arc(0, 0, p.s / 2, 0, 7); cx.fill(); } else cx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
    cx.restore();
  }
  raf = parts.length ? requestAnimationFrame(loop) : (cx.clearRect(0, 0, innerWidth, innerHeight), 0);
}

// Uçan "+12 XP" yazısı
export function floatText(x, y, txt, cls = '') {
  const el = document.createElement('div');
  el.className = 'floatxp ' + cls; el.textContent = txt;
  el.style.left = x + 'px'; el.style.top = y + 'px';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1400);
}

// ---------- arka plan sesi (odak) ----------
let amb = null;
export const AMBIENT = [
  { id: 'yok', ad: 'Sessiz', e: '🔇' },
  { id: 'kahve', ad: 'Kahverengi gürültü', e: '🌊' },
  { id: 'yagmur', ad: 'Yağmur', e: '🌧️' },
  { id: 'beyaz', ad: 'Beyaz gürültü', e: '🌫️' },
];
export function ambient(id) {
  stopAmbient();
  if (!id || id === 'yok') return;
  const c = ac(); if (!c) return;
  const len = c.sampleRate * 4, buf = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch); let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (id === 'beyaz') d[i] = w * 0.25;
      else { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
    }
  }
  const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
  const g = c.createGain(); g.gain.value = 0;
  let node = src;
  if (id === 'yagmur') {
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 400;
    const pk = c.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 2500; pk.gain.value = 8;
    const wn = c.createBufferSource(); const b2 = c.createBuffer(1, len, c.sampleRate); const d2 = b2.getChannelData(0);
    for (let i = 0; i < len; i++) d2[i] = (Math.random() * 2 - 1) * (Math.random() < 0.002 ? 0.9 : 0.12);
    wn.buffer = b2; wn.loop = true; wn.connect(hp); hp.connect(pk); pk.connect(g); wn.start();
    amb = { src, wn, g };
  } else amb = { src, g };
  node.connect(g); g.connect(c.destination); src.start();
  g.gain.linearRampToValueAtTime(id === 'beyaz' ? 0.18 : 0.35, c.currentTime + 1.5);
}
export function stopAmbient() {
  if (!amb) return;
  const a = amb; amb = null;
  try { a.g.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4); setTimeout(() => { try { a.src.stop(); a.wn?.stop(); } catch (e) {} }, 500); } catch (e) {}
}
