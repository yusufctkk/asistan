// Arayüz yardımcıları: tema, bildirim balonu, alt pencere, kutlama katmanı, halka
import { S, TEMALAR } from './core.js';
import { icon } from './icons.js';
export { icon };

export const ui = { tab: 'bugun', planDay: null, pickSkip: new Set(), showDone: false, showSkip: false, focusTask: '', focusDur: 25, deferredInstall: null, prevTab: 'bugun' };

// ---------- tema ----------
const mq = matchMedia('(prefers-color-scheme: dark)');
export function isDark() { const m = S.settings.mode || 'auto'; return m === 'dark' || (m === 'auto' && mq.matches); }
export function applyTheme() {
  const t = TEMALAR.find(x => x.id === S.settings.theme) || TEMALAR[0];
  const de = document.documentElement;
  de.style.setProperty('--ac', t.a1);
  de.style.setProperty('--on', t.on || '#fff');
  de.dataset.mode = isDark() ? 'dark' : 'light';
  de.classList.toggle('reduce', !!S.settings.reduce);
  const meta = document.querySelector('meta[name=theme-color]');
  if (meta) meta.content = isDark() ? '#141311' : '#F6F4F0';
}
mq.addEventListener?.('change', () => S && applyTheme());

// ---------- bildirim balonu ----------
export function toast(text, o = {}) {
  const box = document.getElementById('toasts');
  const el = document.createElement('div');
  el.className = 'toast ' + (o.type || '');
  el.innerHTML = (o.ic ? `<span class="tic">${icon(o.ic, 18)}</span>` : '') + `<div class="tmsg">${text}</div>` + (o.undo ? `<button class="tundo">Geri al</button>` : '');
  box.appendChild(el);
  while (box.children.length > 2) box.firstChild.remove();
  let gone = false;
  const kill = () => { if (gone) return; gone = true; el.classList.add('out'); setTimeout(() => el.remove(), 250); };
  if (o.undo) el.querySelector('.tundo').onclick = () => { o.undo(); kill(); };
  el.addEventListener('click', e => { if (!e.target.closest('.tundo')) kill(); });
  setTimeout(kill, o.ms || (o.undo ? 4500 : 2400));
}

// ---------- alt pencere ----------
let sheetRender = null;
export function openSheet(renderFn) {
  sheetRender = renderFn;
  document.getElementById('sheetWrap').classList.add('on');
  drawSheet(true);
}
export function drawSheet(first) {
  if (!sheetRender) return;
  const s = document.getElementById('sheet');
  const sc = s.scrollTop;
  s.innerHTML = `<div class="grab"></div>` + sheetRender();
  s.scrollTop = first ? 0 : sc;
  const af = s.querySelector('[autofocus]');
  if (first && af) setTimeout(() => af.focus({ preventScroll: true }), 280);
}
export function closeSheet() {
  sheetRender = null; ui.ed = null;
  document.getElementById('sheetWrap').classList.remove('on');
  document.activeElement?.blur?.();
}
export const sheetOpen = () => !!sheetRender;

export function confirmBox(title, text, okText, cb, danger) {
  ui.confirmCb = cb;
  openSheet(() => `<h3 class="sh-t">${title}</h3><p class="mu">${text}</p>
    <div class="row2"><button class="btn sec" data-a="sheetClose">Vazgeç</button><button class="btn ${danger ? 'dan' : 'pri'}" data-a="confirmOk">${okText}</button></div>`);
}

// ---------- kutlama katmanı (sıralı) ----------
const queue = [];
let showing = false;
export function celebrate(html, onShow) { queue.push({ html, onShow }); if (!showing) nextCele(); }
function nextCele() {
  const it = queue.shift();
  const ov = document.getElementById('cele');
  if (!it) { showing = false; ov.classList.remove('on'); ov.innerHTML = ''; return; }
  showing = true;
  ov.innerHTML = `<div class="cele-card">${it.html}</div>`;
  ov.classList.add('on');
  it.onShow && setTimeout(it.onShow, 80);
}
export const celeNext = () => nextCele();

// ---------- halka ----------
export function ring(pct, size = 120, stroke = 10, inner = '') {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, off = c * (1 - Math.max(0, Math.min(1, pct)));
  return `<div class="ring" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="ring-bg" stroke-width="${stroke}" fill="none"/>
    <circle class="ring-fg" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}" fill="none" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${off}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
  </svg><div class="ring-in">${inner}</div></div>`;
}
export const fmtNum = n => Math.round(n).toLocaleString('tr-TR');
