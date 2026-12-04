// Arayüz yardımcıları: simgeler, bildirim balonu, alt pencere, kutlama katmanı
import { S, TEMALAR } from './core.js';

export const ui = { tab: 'bugun', planDay: null, sheet: null, ed: null, pickSkip: new Set(), showDone: false, showSkip: false, focusTask: '', focusDur: 25, deferredInstall: null };

const p = d => `<path d="${d}"/>`;
const svg = (inner, w = 22) => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
export const I = {
  check: (w = 16) => svg(p('M20 6 9 17l-5-5'), w),
  plus: (w = 24) => svg(p('M12 5v14M5 12h14'), w),
  x: (w = 20) => svg(p('M18 6 6 18M6 6l12 12'), w),
  play: (w = 22) => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z"/></svg>`,
  pause: (w = 22) => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1.5"/><rect x="14" y="4" width="4" height="16" rx="1.5"/></svg>`,
  stop: (w = 20) => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="5" width="14" height="14" rx="3"/></svg>`,
  chev: (w = 18) => svg(p('m9 18 6-6-6-6'), w),
  edit: (w = 18) => svg(p('M12 20h9') + p('M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z'), w),
  trash: (w = 18) => svg(p('M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6'), w),
  home: () => svg(p('M3 10.5 12 3l9 7.5') + p('M5 9.5V20h14V9.5')),
  cal: () => svg('<rect x="3" y="4.5" width="18" height="16.5" rx="3"/>' + p('M3 9.5h18M8 2.5v4M16 2.5v4')),
  timer: () => svg('<circle cx="12" cy="13.5" r="7.5"/>' + p('M12 10v4l2.5 1.5M9.5 2.5h5')),
  gift: () => svg('<rect x="3" y="8" width="18" height="4.5" rx="1"/>' + p('M5 12.5V21h14v-8.5M12 8v13') + p('M12 8S10.5 3 8 3.5 6.5 8 12 8Zm0 0s1.5-5 4-4.5S17.5 8 12 8Z')),
  user: () => svg('<circle cx="12" cy="8" r="4"/>' + p('M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6')),
};

// ---------- tema ----------
export function applyTheme() {
  const t = TEMALAR.find(x => x.id === S.settings.theme) || TEMALAR[0];
  const r = document.documentElement.style;
  r.setProperty('--a1', t.a1); r.setProperty('--a2', t.a2);
  document.documentElement.classList.toggle('reduce', !!S.settings.reduce);
}

// ---------- bildirim balonu ----------
export function toast(html, o = {}) {
  const box = document.getElementById('toasts');
  const el = document.createElement('div');
  el.className = 'toast ' + (o.type || '');
  el.innerHTML = `<div class="tmsg">${html}</div>` + (o.undo ? `<button class="tundo">Geri al</button>` : '');
  box.appendChild(el);
  while (box.children.length > 3) box.firstChild.remove();
  let gone = false;
  const kill = () => { if (gone) return; gone = true; el.classList.add('out'); setTimeout(() => el.remove(), 300); };
  if (o.undo) el.querySelector('.tundo').onclick = () => { o.undo(); kill(); };
  el.addEventListener('click', e => { if (!e.target.closest('.tundo')) kill(); });
  setTimeout(kill, o.ms || (o.undo ? 5000 : 2600));
}

// ---------- alt pencere (sheet) ----------
let sheetRender = null;
export function openSheet(renderFn) {
  sheetRender = renderFn;
  ui.sheet = true;
  const w = document.getElementById('sheetWrap');
  w.classList.add('on');
  drawSheet(true);
}
export function drawSheet(first) {
  if (!sheetRender) return;
  const s = document.getElementById('sheet');
  const sc = s.scrollTop;
  s.innerHTML = `<div class="grab"></div>` + sheetRender();
  if (!first) s.scrollTop = sc; else s.scrollTop = 0;
  const af = s.querySelector('[autofocus]');
  if (first && af && !matchMedia('(pointer:coarse)').matches) setTimeout(() => af.focus(), 250);
}
export function closeSheet() {
  sheetRender = null; ui.sheet = null; ui.ed = null;
  document.getElementById('sheetWrap').classList.remove('on');
}
export const sheetOpen = () => !!sheetRender;

// ---------- onay penceresi ----------
export function confirmBox(title, text, okText, cb, danger) {
  openSheet(() => `<div class="sh-h"><h3>${title}</h3></div><p class="muted">${text}</p>
    <div class="row2"><button class="btn ghost" data-a="sheetClose">Vazgeç</button><button class="btn ${danger ? 'danger' : 'pri'}" data-a="confirmOk">${okText}</button></div>`);
  ui.confirmCb = cb;
}

// ---------- kutlama katmanı (sıralı) ----------
const queue = [];
let showing = false;
export function celebrate(html, onShow) {
  queue.push({ html, onShow });
  if (!showing) nextCele();
}
function nextCele() {
  const it = queue.shift();
  const ov = document.getElementById('cele');
  if (!it) { showing = false; ov.classList.remove('on'); ov.innerHTML = ''; return; }
  showing = true;
  ov.innerHTML = `<div class="cele-card">${it.html}</div>`;
  ov.classList.add('on');
  it.onShow && setTimeout(it.onShow, 60);
}
export function celeNext() { nextCele(); }

// ---------- halka (progress ring) ----------
export function ring(pct, size = 120, stroke = 10, inner = '', id = 'g') {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, off = c * (1 - Math.max(0, Math.min(1, pct)));
  return `<div class="ring" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--a1)"/><stop offset="1" stop-color="var(--a2)"/></linearGradient></defs>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="rgba(255,255,255,.08)" stroke-width="${stroke}" fill="none"/>
    <circle class="ring-fg" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="url(#${id})" stroke-width="${stroke}" fill="none" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${off}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
  </svg><div class="ring-in">${inner}</div></div>`;
}
export const fmtNum = n => Math.round(n).toLocaleString('tr-TR');
