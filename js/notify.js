// Bildirimler, hatırlatma zamanlayıcısı, uygulama rozeti, takvim (.ics) aktarımı
import { S, save, today, tasksOn, isDone, isSkipped, timeOf, addDays, pad, ymd, wd } from './core.js';

export const notifSupported = () => 'Notification' in window && 'serviceWorker' in navigator;
export const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export async function askPermission() {
  if (!notifSupported()) return 'unsupported';
  let p = Notification.permission;
  if (p === 'default') { try { p = await Notification.requestPermission(); } catch (e) { p = 'denied'; } }
  S.settings.notif = p === 'granted'; save();
  return p;
}

export async function notify(title, body, opt = {}) {
  if (!notifSupported() || Notification.permission !== 'granted') return false;
  const o = { body, icon: 'icons/icon-192.png', badge: 'icons/badge-96.png', tag: opt.tag || 'corthon', renotify: true, vibrate: [120, 60, 120], data: opt.data || {}, actions: opt.actions || [] };
  try {
    const reg = await navigator.serviceWorker.ready;
    await reg.showNotification(title, o);
    return true;
  } catch (e) {
    try { new Notification(title, o); return true; } catch (e2) { return false; }
  }
}

// ---------- zamanlayıcı ----------
// Uygulama açıkken / arka plandayken hatırlatmalar. Tamamen kapalıyken tarayıcı
// kod çalıştırmaz; o durum için "Takvime ekle" (.ics) kesin çözümdür.
let timers = [];
let onFire = null;
export function setOnFire(fn) { onFire = fn; }

function dueList(D) {
  const lead = S.settings.lead || 0;
  return tasksOn(D).filter(t => t.remind !== false && timeOf(t, D) && !isDone(t, D) && !isSkipped(t, D)).map(t => {
    const [h, m] = timeOf(t, D).split(':').map(Number);
    const d = new Date(); d.setHours(h, m, 0, 0);
    // gün başlangıcı (ör. 04:00) öncesindeki saatler ertesi takvim gününe aittir
    if (h < (S.settings.dayStart ?? 4) && ymd(new Date()) === D) d.setDate(d.getDate() + 1);
    return { t, at: d.getTime() - lead * 60e3, key: D + '|' + t.id + '|' + timeOf(t, D) };
  });
}
function fire(item) {
  if (S.notifSent[item.key]) return;
  S.notifSent[item.key] = Date.now(); save();
  const lead = S.settings.lead || 0;
  const t = item.t;
  const title = (t.emoji || '⏰') + ' ' + t.title;
  const body = lead ? lead + ' dakika sonra başlıyor. Hazırlanmaya başla.' : (t.steps?.length ? 'İlk adım: ' + t.steps[0].t : 'Şimdi tam zamanı. Sadece başla, gerisi gelir.');
  notify(title, body, { tag: 't-' + t.id, data: { taskId: t.id, d: today() }, actions: [{ action: 'done', title: '✓ Bitti' }, { action: 'later', title: '⏰ 15 dk sonra' }] });
  onFire && onFire(t);
}
export function schedule() {
  timers.forEach(clearTimeout); timers = [];
  if (!S.settings.notif || !notifSupported() || Notification.permission !== 'granted') return;
  const now = Date.now();
  // eski kayıtları temizle (3 günden eski)
  const lim = addDays(today(), -3);
  for (const k of Object.keys(S.notifSent)) if (k.slice(0, 10) < lim) delete S.notifSent[k];
  for (const it of dueList(today())) {
    if (S.notifSent[it.key]) continue;
    const dt = it.at - now;
    if (dt <= 0 && dt > -20 * 60e3) fire(it);            // kaçırılmış (20 dk içinde) → hemen
    else if (dt > 0 && dt < 864e5) timers.push(setTimeout(() => fire(it), dt));
  }
}
// arka planda setTimeout yavaşlayabilir; her 30 sn'de bir yedek kontrol
setInterval(() => { if (S) schedule(); }, 30e3);

// ---------- uygulama rozeti (ana ekran simgesindeki sayı) ----------
export function updateBadge() {
  const D = today();
  const left = tasksOn(D).filter(t => !isDone(t, D) && !isSkipped(t, D)).length;
  try {
    if ('setAppBadge' in navigator) { left ? navigator.setAppBadge(left) : navigator.clearAppBadge(); }
  } catch (e) {}
}

// ---------- .ics takvim aktarımı ----------
const icsEsc = s => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
const BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
export function buildIcs() {
  const D = today();
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Corthon//TR', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Corthon'];
  let n = 0;
  for (const t of S.tasks) {
    if (t.archived || !t.time) continue;
    const r = t.repeat || { t: 'once' };
    let start = r.t === 'once' ? (r.date || D) : D;
    if (r.t === 'once' && (t.doneAt || start < D)) continue;
    if (r.t === 'days' && !(r.days || []).length) continue;
    // tekrarlı işte ilk uygun günü bul
    if (r.t !== 'once') { for (let i = 0; i < 7; i++) { const c = addDays(D, i); const w = wd(c); if (r.t === 'daily' || (r.t === 'weekdays' && w >= 1 && w <= 5) || (r.t === 'days' && r.days.includes(w))) { start = c; break; } } }
    const [h, m] = t.time.split(':').map(Number);
    const ds = start.replace(/-/g, '') + 'T' + pad(h) + pad(m) + '00';
    const endD = new Date(+start.slice(0, 4), +start.slice(5, 7) - 1, +start.slice(8, 10), h, m + (t.dur || 15));
    const de = ymd(endD).replace(/-/g, '') + 'T' + pad(endD.getHours()) + pad(endD.getMinutes()) + '00';
    lines.push('BEGIN:VEVENT', 'UID:' + t.id + '@corthon', 'DTSTAMP:' + stamp, 'DTSTART:' + ds, 'DTEND:' + de, 'SUMMARY:' + icsEsc((t.emoji || '') + ' ' + t.title));
    if (t.note) lines.push('DESCRIPTION:' + icsEsc(t.note));
    if (r.t === 'daily') lines.push('RRULE:FREQ=DAILY');
    if (r.t === 'weekdays') lines.push('RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR');
    if (r.t === 'days') lines.push('RRULE:FREQ=WEEKLY;BYDAY=' + r.days.map(x => BYDAY[x]).join(','));
    lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc(t.title), 'TRIGGER:-PT' + (S.settings.lead || 0) + 'M', 'END:VALARM', 'END:VEVENT');
    n++;
  }
  lines.push('END:VCALENDAR');
  return { text: lines.join('\r\n'), count: n };
}
export async function shareFile(name, text, mime) {
  const blob = new Blob([text], { type: mime });
  const file = new File([blob], name, { type: mime });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return 'shared'; } catch (e) { if (e.name === 'AbortError') return 'cancel'; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  return 'download';
}
