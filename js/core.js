// Corthon çekirdek: veri, tarih, oyunlaştırma kuralları
export const VERSION = '2.0.0';
const KEY = 'corthon_v2';

// ---------- yardımcılar ----------
export const pad = n => String(n).padStart(2, '0');
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Seedli rastgele (günlük görevler her açılışta aynı kalsın diye)
export function seeded(seedStr) {
  let h = 2166136261;
  for (const ch of seedStr) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; };
}

// ---------- tarih (yerel saat; gün başlangıcı ayarlanabilir) ----------
export const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
export const parseYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); };
export const diffDays = (a, b) => Math.round((parseYmd(b) - parseYmd(a)) / 864e5); // b - a
export const wd = s => parseYmd(s).getDay();
export const hm = d => pad(d.getHours()) + ':' + pad(d.getMinutes());
export function today() {
  const ds = S?.settings?.dayStart ?? 4;
  return ymd(new Date(Date.now() - ds * 3600e3));
}
export const GUN = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
export const GUNK = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
export const AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
export const trDate = s => { const d = parseYmd(s); return d.getDate() + ' ' + AY[d.getMonth()] + ' ' + GUN[d.getDay()]; };
export function weekStart(s) { const w = wd(s); return addDays(s, w === 0 ? -6 : 1 - w); } // pazartesi

// ---------- sabitler ----------
export const CATS = [
  { id: 'is', ad: 'İş / Okul', renk: '#60a5fa' },
  { id: 'ev', ad: 'Ev', renk: '#fbbf24' },
  { id: 'saglik', ad: 'Sağlık', renk: '#34d399' },
  { id: 'spor', ad: 'Hareket', renk: '#f472b6' },
  { id: 'gelisim', ad: 'Gelişim', renk: '#a78bfa' },
  { id: 'sosyal', ad: 'Sosyal', renk: '#fb923c' },
  { id: 'diger', ad: 'Diğer', renk: '#94a3b8' },
];
export const catOf = id => CATS.find(c => c.id === id) || CATS[CATS.length - 1];
export const ENERJI = [
  { v: 1, ad: 'Düşük', e: '🪫', ip: 'Kolay ve kısa işler' },
  { v: 2, ad: 'Orta', e: '🙂', ip: 'Normal tempo' },
  { v: 3, ad: 'Yüksek', e: '⚡', ip: 'Zor işlerin zamanı' },
];
export const EMOJI = ['✅', '💧', '🛏️', '💊', '🚶', '🏃', '🏋️', '📚', '📝', '💻', '📞', '📧', '🧹', '🧺', '🍳', '🛒', '🦷', '🧘', '😴', '🎯', '💰', '🎨', '🎵', '🌱', '🐶', '🚿', '📵', '🧠', '❤️', '⭐'];

export const SABLON = [
  { e: '💧', t: 'Bir bardak su iç', cat: 'saglik', dur: 5, en: 1, time: '09:00' },
  { e: '🛏️', t: 'Yatağı topla', cat: 'ev', dur: 5, en: 1, time: '08:30' },
  { e: '💊', t: 'İlaç / vitamin', cat: 'saglik', dur: 5, en: 1, time: '09:00' },
  { e: '🚶', t: '10 dakika yürüyüş', cat: 'spor', dur: 15, en: 2, time: '18:00' },
  { e: '📚', t: '10 sayfa oku', cat: 'gelisim', dur: 15, en: 2, time: '21:30' },
  { e: '🧹', t: '5 dakika toparlan', cat: 'ev', dur: 5, en: 1, time: '20:00' },
  { e: '🧘', t: '2 dakika nefes', cat: 'saglik', dur: 5, en: 1, time: '' },
  { e: '📝', t: 'Yarını planla', cat: 'gelisim', dur: 5, en: 1, time: '22:00' },
  { e: '📵', t: 'Yatmadan önce ekran yok', cat: 'saglik', dur: 30, en: 2, time: '23:00' },
  { e: '🦷', t: 'Diş fırçala', cat: 'saglik', dur: 5, en: 1, time: '23:15' },
];

// Seviye: n → n+1 için gereken XP = 60 + 40n (ilk seviyeler hızlı gelir)
export const needFor = n => 60 + 40 * n;
export function levelInfo(xp) {
  let lv = 1, rest = xp;
  while (rest >= needFor(lv)) { rest -= needFor(lv); lv++; }
  return { lv, cur: rest, need: needFor(lv), pct: rest / needFor(lv) };
}
export const UNVAN = [
  [1, 'Kıvılcım', '✨'], [3, 'Alev', '🔥'], [5, 'Meşale', '🕯️'], [8, 'Işık', '💡'], [12, 'Yıldız', '⭐'],
  [16, 'Takımyıldız', '🌌'], [20, 'Süpernova', '💥'], [25, 'Galaksi', '🌀'], [30, 'Efsane', '👑'],
];
export const unvan = lv => { let u = UNVAN[0]; for (const x of UNVAN) if (lv >= x[0]) u = x; return { ad: u[1], e: u[2] }; };

export const TEMALAR = [
  { id: 'zumrut', ad: 'Zümrüt', a1: '#34d399', a2: '#22d3ee', fiyat: 0 },
  { id: 'okyanus', ad: 'Okyanus', a1: '#38bdf8', a2: '#818cf8', fiyat: 0 },
  { id: 'gunbatimi', ad: 'Gün batımı', a1: '#fb923c', a2: '#f43f5e', fiyat: 120 },
  { id: 'lavanta', ad: 'Lavanta', a1: '#c084fc', a2: '#f472b6', fiyat: 120 },
  { id: 'altin', ad: 'Altın', a1: '#fde047', a2: '#f59e0b', fiyat: 0, seviye: 10 },
  { id: 'neon', ad: 'Gece neonu', a1: '#a3e635', a2: '#06b6d4', fiyat: 300 },
  { id: 'kiraz', ad: 'Kiraz', a1: '#fb7185', a2: '#e879f9', fiyat: 250 },
  { id: 'buz', ad: 'Buz', a1: '#e0f2fe', a2: '#7dd3fc', fiyat: 0, seviye: 15 },
];

// ---------- durum ----------
function fresh() {
  return {
    v: 2,
    profile: { name: '', created: Date.now(), onboarded: false },
    tasks: [],       // {id,title,emoji,cat,time,dur,en,star,repeat:{t:'once'|'daily'|'weekdays'|'days',days[],date},since,steps[{id,t}],note,remind}
    done: {},        // done[gün][taskId] = {ts,xp,c}
    stepsDone: {},   // stepsDone[gün][taskId] = [stepId]
    skip: {},        // skip[gün][taskId] = neden
    later: {},       // later[gün][taskId] = 'HH:MM'
    inbox: [],       // {id,t,ts}
    xp: 0, coins: 0,
    streak: { cur: 0, best: 0, last: '', freezes: 1 },
    day: {},         // day[gün] = {tasks,xp,focusMin,focusN,early,steps,star,dump,comboMax,plan,energy,night}
    tot: { tasks: 0, focusMin: 0, focusN: 0, steps: 0, dump: 0, quests: 0, chests: 0, redeemed: 0, comebacks: 0, skips: 0, perfect: 0 },
    combo: { n: 0, ts: 0 },
    badges: {},
    quests: {},      // quests[gün] = {claimed:{qid:true}, bonus:false}
    chest: {},       // chest[haftaBaşı] = true (açıldı)
    rewards: [
      { id: 'r1', e: '☕', t: 'Sevdiğim kahveyi al', cost: 60 },
      { id: 'r2', e: '📺', t: 'Bir bölüm dizi izle', cost: 100 },
      { id: 'r3', e: '🎮', t: '30 dakika oyun', cost: 80 },
      { id: 'r4', e: '🍫', t: 'Bir tatlı', cost: 50 },
    ],
    redeemed: [],    // {id,t,e,cost,ts}
    themes: ['zumrut', 'okyanus'],
    focus: null,     // {taskId,endAt,dur,paused,left,mode}
    settings: { sound: true, haptics: true, notif: false, lead: 0, dayStart: 4, theme: 'zumrut', ambient: 'yok', reduce: false },
    notifSent: {},
  };
}
export let S = null;

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      const f = fresh();
      S = { ...f, ...d, settings: { ...f.settings, ...(d.settings || {}) }, tot: { ...f.tot, ...(d.tot || {}) }, profile: { ...f.profile, ...(d.profile || {}) }, streak: { ...f.streak, ...(d.streak || {}) } };
      return S;
    }
  } catch (e) { console.error('Veri okunamadı', e); }
  S = fresh();
  return S;
}

let saveT = null;
export function save(now) {
  clearTimeout(saveT);
  const w = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { console.error('Kaydedilemedi', e); } };
  if (now) w(); else saveT = setTimeout(w, 250);
}
export function replaceState(obj) { S = obj; save(true); }
export function resetAll() { localStorage.removeItem(KEY); localStorage.removeItem('corthon_pro_v1'); S = fresh(); }

// Eski sürümden taşıma (IndexedDB CorthonOS_DB / localStorage corthon_pro_v1)
function oldIdb() {
  return new Promise(res => {
    try {
      const rq = indexedDB.open('CorthonOS_DB', 1);
      rq.onupgradeneeded = () => { try { rq.result.createObjectStore('neural_data', { keyPath: 'id' }); } catch (e) {} };
      rq.onerror = () => res(null);
      rq.onsuccess = () => {
        const db = rq.result;
        try {
          const g = db.transaction(['neural_data'], 'readonly').objectStore('neural_data').get('corthon_core');
          g.onsuccess = () => { res(g.result ? g.result.value : null); db.close(); };
          g.onerror = () => { res(null); db.close(); };
        } catch (e) { res(null); }
      };
    } catch (e) { res(null); }
  });
}
const OLDCAT = { 'İş/Okul': 'is', 'Spor': 'spor', 'Gelişim': 'gelisim', 'Sağlık': 'saglik', 'Sosyal': 'sosyal', 'Diğer': 'diger' };
export async function migrateOld() {
  if (localStorage.getItem(KEY)) return false;
  let old = await oldIdb();
  if (!old) { try { old = JSON.parse(localStorage.getItem('corthon_pro_v1') || 'null'); } catch (e) {} }
  if (!old || !old.tasks) return false;
  const groups = new Map();
  for (const [dayId, list] of Object.entries(old.tasks)) {
    if (!Array.isArray(list)) continue;
    for (const t of list) {
      if (!t || !t.title || t.id === 'sample_task_1' || t.category === 'NAMAZ') continue;
      const k = t.title + '|' + (t.time || '') + '|' + (t.category || '');
      if (!groups.has(k)) groups.set(k, { t, days: [] });
      groups.get(k).days.push(Number(dayId));
    }
  }
  const td = today();
  for (const { t, days } of groups.values()) {
    const ds = [...new Set(days)].sort();
    const rep = ds.length === 7 ? { t: 'daily' } : (ds.length === 5 && [1, 2, 3, 4, 5].every(x => ds.includes(x))) ? { t: 'weekdays' } : { t: 'days', days: ds };
    S.tasks.push({
      id: uid(), title: t.title, emoji: '✅', cat: OLDCAT[t.category] || 'diger', time: t.time || '', dur: 15,
      en: 2, star: t.impact === 'HIGH' || t.impact === 'CRITICAL', repeat: rep, since: td, steps: [], note: t.note || '', remind: true,
    });
  }
  S.xp = Math.round((old.xp || 0) / 5); // eski puanlar 5 kat büyüktü
  S.coins = Math.round(S.xp / 4);
  S.streak.best = old.streak || 0;
  S.profile.onboarded = false;
  S.profile.migrated = true;
  save(true);
  return true;
}

// ---------- görev kuralları ----------
export function repeatText(r) {
  if (!r || r.t === 'once') return r?.date ? (r.date === today() ? 'Bugün' : r.date === addDays(today(), 1) ? 'Yarın' : trDate(r.date)) : 'Bir kez';
  if (r.t === 'daily') return 'Her gün';
  if (r.t === 'weekdays') return 'Hafta içi';
  const d = (r.days || []).slice().sort((a, b) => ((a || 7) - (b || 7)));
  if (d.length === 2 && d.includes(0) && d.includes(6)) return 'Hafta sonu';
  return d.map(x => GUNK[x]).join(' · ');
}
export const isRecurring = t => t.repeat && t.repeat.t !== 'once';

export function occurs(t, D) {
  if (t.archived) return false;
  const r = t.repeat || { t: 'once', date: t.since };
  if (r.t === 'once') {
    if (r.date === D) return true;
    // kaçırılan tek seferlik iş bugüne taşınır (kaybolmaz)
    return D === today() && r.date < D && !t.doneAt;
  }
  if (t.since && D < t.since) return false;
  const w = wd(D);
  if (r.t === 'daily') return true;
  if (r.t === 'weekdays') return w >= 1 && w <= 5;
  return (r.days || []).includes(w);
}
export const isDone = (t, D) => !!S.done[D]?.[t.id];
export const isSkipped = (t, D) => !!S.skip[D]?.[t.id];
export const timeOf = (t, D) => S.later[D]?.[t.id] || t.time || '';
export const overdueFrom = (t, D) => (t.repeat?.t === 'once' && t.repeat.date < D) ? t.repeat.date : null;

export function tasksOn(D) {
  return S.tasks.filter(t => occurs(t, D)).sort((a, b) => {
    const ta = timeOf(a, D) || '99:99', tb = timeOf(b, D) || '99:99';
    return ta.localeCompare(tb) || (b.star ? 1 : 0) - (a.star ? 1 : 0);
  });
}
export function dayProgress(D) {
  const l = tasksOn(D).filter(t => !isSkipped(t, D) || isDone(t, D));
  const d = l.filter(t => isDone(t, D)).length;
  return { done: d, total: l.length, pct: l.length ? d / l.length : 0 };
}

export function baseXp(t) {
  let x = 10 + Math.round((t.dur || 15) / 5);
  if (t.star) x += 5;
  if (t.en === 3) x += 5;
  return x;
}
export function dayRec(D) {
  return S.day[D] || (S.day[D] = { tasks: 0, xp: 0, focusMin: 0, focusN: 0, early: 0, steps: 0, star: 0, dump: 0, comboMax: 0, plan: 0, energy: 0, night: 0 });
}
export function addXp(x, D = today()) {
  const before = levelInfo(S.xp).lv;
  S.xp = Math.max(0, S.xp + x);
  dayRec(D).xp += x;
  const after = levelInfo(S.xp).lv;
  return after > before ? after : 0;
}

// Görevi tamamla → ödül hesabı
export function completeTask(t, D) {
  if (isDone(t, D)) return null;
  const now = Date.now();
  const isToday = D === today();
  // seri çarpanı: 25 dakika içinde art arda tamamlananlar
  if (isToday && now - S.combo.ts < 25 * 60e3) S.combo.n++; else S.combo.n = 1;
  S.combo.ts = now;
  const combo = isToday ? S.combo.n : 1;
  const mult = Math.min(2, 1 + 0.25 * (combo - 1));
  const crit = Math.random() < 0.12;
  let xp = Math.round(baseXp(t) * mult * (crit ? 2 : 1));
  const coins = Math.max(1, Math.round(xp / 5));
  (S.done[D] ||= {})[t.id] = { ts: now, xp, c: coins };
  if (S.skip[D]) delete S.skip[D][t.id];
  if (t.repeat?.t === 'once') t.doneAt = D;
  const r = dayRec(D);
  r.tasks++; S.tot.tasks++;
  if (t.star) r.star++;
  const h = new Date().getHours();
  if (isToday && h >= 4 && h < 10) r.early++;
  if (isToday && (h >= 22 || h < 4)) r.night++;
  r.comboMax = Math.max(r.comboMax, combo);
  S.coins += coins;
  const lvUp = addXp(xp, D);
  const st = isToday ? touchStreak(D) : null;
  const p = dayProgress(D);
  let perfect = false;
  if (p.total >= 3 && p.done === p.total && !r.perfect) { r.perfect = 1; S.tot.perfect++; perfect = true; }
  save();
  return { xp, coins, combo, crit, lvUp, streak: st, perfect, mult };
}
export function uncompleteTask(t, D) {
  const rec = S.done[D]?.[t.id];
  if (!rec) return;
  delete S.done[D][t.id];
  if (t.repeat?.t === 'once') delete t.doneAt;
  const r = dayRec(D);
  r.tasks = Math.max(0, r.tasks - 1);
  S.tot.tasks = Math.max(0, S.tot.tasks - 1);
  if (t.star) r.star = Math.max(0, r.star - 1);
  S.coins = Math.max(0, S.coins - (rec.c || 0));
  addXp(-rec.xp, D);
  S.combo.n = Math.max(0, S.combo.n - 1);
  save();
}
export function toggleStep(t, stepId, D) {
  const m = (S.stepsDone[D] ||= {});
  const arr = (m[t.id] ||= []);
  const i = arr.indexOf(stepId);
  if (i >= 0) { arr.splice(i, 1); dayRec(D).steps = Math.max(0, dayRec(D).steps - 1); addXp(-3, D); save(); return { on: false }; }
  arr.push(stepId); dayRec(D).steps++; S.tot.steps++;
  const lvUp = addXp(3, D);
  if (D === today()) touchStreak(D);
  save();
  return { on: true, lvUp, all: (t.steps || []).every(s => arr.includes(s.id)) };
}
export const stepDone = (t, sid, D) => (S.stepsDone[D]?.[t.id] || []).includes(sid);

// ---------- seri (streak) ----------
// Gün aktif sayılır: en az 1 görev / adım / odak. Kaçırılan gün için kalkan kullanılır.
export function touchStreak(D) {
  const s = S.streak;
  if (s.last === D) return null;
  let ev = { type: 'up' };
  if (!s.last) s.cur = 1;
  else {
    const gap = diffDays(s.last, D);
    if (gap === 1) s.cur++;
    else if (gap > 1) {
      const miss = gap - 1;
      if (s.freezes >= miss && miss <= 3) { s.freezes -= miss; s.cur++; ev = { type: 'freeze', used: miss }; }
      else { if (gap >= 3) { S.tot.comebacks++; ev = { type: 'comeback', gap }; } else ev = { type: 'restart' }; s.cur = 1; }
    }
  }
  s.last = D;
  if (s.cur > s.best) s.best = s.cur;
  if (s.cur > 0 && s.cur % 7 === 0 && s.freezes < 3) { s.freezes++; ev.freezeEarned = true; }
  ev.cur = s.cur;
  return ev;
}
export function streakView() {
  const s = S.streak, D = today();
  if (!s.last) return { cur: 0, alive: false, risk: false };
  const gap = diffDays(s.last, D);
  if (gap <= 0) return { cur: s.cur, alive: true, risk: false, doneToday: true };
  if (gap === 1) return { cur: s.cur, alive: true, risk: true };
  if (gap - 1 <= s.freezes && gap - 1 <= 3) return { cur: s.cur, alive: true, risk: true, frozen: gap - 1 };
  return { cur: 0, alive: false, lost: s.cur };
}

// ---------- günlük görevler (quests) ----------
const QPOOL = [
  { id: 'd3', ad: '3 görev tamamla', e: '🎯', m: 'tasks', g: 3, xp: 30, c: 15 },
  { id: 'd5', ad: '5 görev tamamla', e: '🏆', m: 'tasks', g: 5, xp: 50, c: 25 },
  { id: 'f1', ad: '1 odak seansı bitir', e: '⏳', m: 'focusN', g: 1, xp: 30, c: 15 },
  { id: 'f25', ad: 'Toplam 25 dakika odaklan', e: '🧠', m: 'focusMin', g: 25, xp: 40, c: 20 },
  { id: 'e1', ad: "Saat 10'dan önce bir görev bitir", e: '🌅', m: 'early', g: 1, xp: 25, c: 12 },
  { id: 's3', ad: '3 küçük adım işaretle', e: '🪜', m: 'steps', g: 3, xp: 25, c: 12 },
  { id: 'st1', ad: 'Yıldızlı bir görevi bitir', e: '⭐', m: 'star', g: 1, xp: 35, c: 18 },
  { id: 'b2', ad: 'Kafandakileri boşalt: 2 not yaz', e: '💭', m: 'dump', g: 2, xp: 20, c: 10 },
  { id: 'c3', ad: "Art arda 3'lü seri yap", e: '🔗', m: 'comboMax', g: 3, xp: 35, c: 18 },
  { id: 'p1', ad: 'Yarın için 1 görev planla', e: '🗓️', m: 'plan', g: 1, xp: 20, c: 10 },
  { id: 'en', ad: 'Bugünkü enerjini seç', e: '🔋', m: 'energy', g: 1, xp: 10, c: 5 },
];
export function questsFor(D) {
  const rnd = seeded('q' + D);
  const pool = QPOOL.filter(q => q.id !== 'en');
  const pick = [];
  // her gün 1 kolay (enerji / not / plan) + 2 karışık
  const easy = ['en', 'b2', 'p1'];
  pick.push(QPOOL.find(q => q.id === easy[Math.floor(rnd() * easy.length)]));
  while (pick.length < 3) {
    const q = pool[Math.floor(rnd() * pool.length)];
    if (!pick.includes(q) && !(q.m === 'tasks' && pick.some(p => p.m === 'tasks'))) pick.push(q);
  }
  const r = S.day[D] || {};
  const cl = S.quests[D]?.claimed || {};
  return pick.map(q => {
    const v = q.m === 'energy' ? (r.energy ? 1 : 0) : (r[q.m] || 0);
    return { ...q, prog: Math.min(v, q.g), ok: v >= q.g, claimed: !!cl[q.id] };
  });
}
export function claimQuest(D, qid) {
  const q = questsFor(D).find(x => x.id === qid);
  if (!q || !q.ok || q.claimed) return null;
  const rec = (S.quests[D] ||= { claimed: {}, bonus: false });
  rec.claimed[qid] = true;
  S.tot.quests++;
  S.coins += q.c;
  const lvUp = addXp(q.xp, D);
  const all = questsFor(D).every(x => x.claimed);
  save();
  return { q, lvUp, all: all && !rec.bonus };
}

// ---------- sandık ----------
export function rollChest(kind) {
  const big = kind === 'week';
  const rnd = Math.random();
  const xp = big ? 80 + Math.round(Math.random() * 120) : 25 + Math.round(Math.random() * 40);
  const coins = big ? 40 + Math.round(Math.random() * 80) : 15 + Math.round(Math.random() * 25);
  const freeze = big ? rnd < 0.5 : rnd < 0.15;
  const jackpot = rnd > (big ? 0.9 : 0.95);
  return { xp: jackpot ? xp * 3 : xp, coins: jackpot ? coins * 3 : coins, freeze, jackpot };
}
export function applyChest(res) {
  S.coins += res.coins;
  const lvUp = addXp(res.xp);
  if (res.freeze && S.streak.freezes < 3) S.streak.freezes++;
  S.tot.chests++;
  save();
  return lvUp;
}
export function weekChest() {
  const D = today(), ws = weekStart(D);
  let active = 0;
  for (let i = 0; i < 7; i++) { const d = addDays(ws, i); if (d > D) break; const r = S.day[d]; if (r && (r.tasks || r.focusN || r.steps)) active++; }
  return { ws, active, goal: 5, ready: active >= 5 && !S.chest[ws], opened: !!S.chest[ws] };
}

// ---------- rozetler ----------
export const BADGES = [
  { id: 'ilk', e: '🌱', ad: 'İlk adım', ac: 'İlk görevini tamamla', ok: () => S.tot.tasks >= 1 },
  { id: 't10', e: '🔟', ad: 'Isınma turu', ac: '10 görev tamamla', ok: () => S.tot.tasks >= 10 },
  { id: 't50', e: '🚀', ad: 'Vites yükseldi', ac: '50 görev tamamla', ok: () => S.tot.tasks >= 50 },
  { id: 't100', e: '💯', ad: 'Yüzlük', ac: '100 görev tamamla', ok: () => S.tot.tasks >= 100 },
  { id: 't500', e: '🏛️', ad: 'Anıt', ac: '500 görev tamamla', ok: () => S.tot.tasks >= 500 },
  { id: 's3', e: '🔥', ad: 'Kıvılcım serisi', ac: '3 gün üst üste', ok: () => S.streak.best >= 3 },
  { id: 's7', e: '📅', ad: 'Tam hafta', ac: '7 gün üst üste', ok: () => S.streak.best >= 7 },
  { id: 's14', e: '⚡', ad: 'İki hafta', ac: '14 gün üst üste', ok: () => S.streak.best >= 14 },
  { id: 's30', e: '🌕', ad: 'Bir ay', ac: '30 gün üst üste', ok: () => S.streak.best >= 30 },
  { id: 's100', e: '💎', ad: 'Elmas seri', ac: '100 gün üst üste', ok: () => S.streak.best >= 100 },
  { id: 'lv5', e: '🕯️', ad: 'Meşale', ac: '5. seviyeye ulaş', ok: () => levelInfo(S.xp).lv >= 5 },
  { id: 'lv10', e: '⭐', ad: 'Yıldız adayı', ac: '10. seviyeye ulaş', ok: () => levelInfo(S.xp).lv >= 10 },
  { id: 'lv20', e: '💥', ad: 'Süpernova', ac: '20. seviyeye ulaş', ok: () => levelInfo(S.xp).lv >= 20 },
  { id: 'f1', e: '⏳', ad: 'Derin nefes', ac: 'İlk odak seansını bitir', ok: () => S.tot.focusN >= 1 },
  { id: 'f60', e: '🧠', ad: 'Bir saat odak', ac: 'Toplam 60 dakika odaklan', ok: () => S.tot.focusMin >= 60 },
  { id: 'f600', e: '🧘', ad: 'Zen ustası', ac: 'Toplam 10 saat odaklan', ok: () => S.tot.focusMin >= 600 },
  { id: 'fn10', e: '🎧', ad: 'Akış hali', ac: '10 odak seansı', ok: () => S.tot.focusN >= 10 },
  { id: 'c5', e: '🔗', ad: 'Zincirleme', ac: "Art arda 5'li seri yap", ok: () => Object.values(S.day).some(d => d.comboMax >= 5) },
  { id: 'erken', e: '🌅', ad: 'Erkenci kuş', ac: "10'dan önce 5 görev (toplam)", ok: () => Object.values(S.day).reduce((a, d) => a + (d.early || 0), 0) >= 5 },
  { id: 'gece', e: '🦉', ad: 'Gece kuşu', ac: "22:00'den sonra bir görev bitir", ok: () => Object.values(S.day).some(d => d.night > 0) },
  { id: 'dump', e: '💭', ad: 'Hafif kafa', ac: 'Not kutusuna 10 not yaz', ok: () => S.tot.dump >= 10 },
  { id: 'adim', e: '🪜', ad: 'Adım adım', ac: '20 küçük adım işaretle', ok: () => S.tot.steps >= 20 },
  { id: 'kusursuz', e: '🌈', ad: 'Kusursuz gün', ac: 'Bir günün tüm görevlerini bitir (en az 3)', ok: () => S.tot.perfect >= 1 },
  { id: 'donus', e: '🦸', ad: 'Geri dönüş', ac: 'Aradan sonra geri dön', ok: () => S.tot.comebacks >= 1 },
  { id: 'q10', e: '📜', ad: 'Görev avcısı', ac: '10 günlük görev topla', ok: () => S.tot.quests >= 10 },
  { id: 'odul', e: '🎁', ad: 'Hak ettin', ac: 'Mağazadan ilk ödülünü al', ok: () => S.tot.redeemed >= 1 },
  { id: 'sandik', e: '🧰', ad: 'Hazine', ac: 'Bir sandık aç', ok: () => S.tot.chests >= 1 },
];
export function checkBadges() {
  const yeni = [];
  for (const b of BADGES) {
    if (!S.badges[b.id] && b.ok()) { S.badges[b.id] = Date.now(); yeni.push(b); S.coins += 10; addXp(20); }
  }
  if (yeni.length) save();
  return yeni;
}

// ---------- hızlı ekleme ayrıştırıcı ----------
// "18:30 spor", "spor 18.30", "yarın market", "her gün su iç", "rapor !"
export function parseQuick(txt) {
  let s = ' ' + txt.trim() + ' ';
  const out = { time: '', date: today(), rep: null, star: false };
  const tm = s.match(/\s(\d{1,2})[:.](\d{2})\s/) || s.match(/\ssaat\s(\d{1,2})(?:[:.](\d{2}))?\s/i);
  if (tm) { const h = +tm[1], m = +(tm[2] || 0); if (h < 24 && m < 60) { out.time = pad(h) + ':' + pad(m); s = s.replace(tm[0], ' '); } }
  if (/\syarın\s/i.test(s)) { out.date = addDays(today(), 1); s = s.replace(/\syarın\s/i, ' '); }
  if (/\sher\sgün\s/i.test(s)) { out.rep = { t: 'daily' }; s = s.replace(/\sher\sgün\s/i, ' '); }
  if (/\shafta\siçi\s/i.test(s)) { out.rep = { t: 'weekdays' }; s = s.replace(/\shafta\siçi\s/i, ' '); }
  if (/\s!+\s/.test(s) || /!\s*$/.test(s.trim() + ' ')) { out.star = true; s = s.replace(/!+/g, ' '); }
  out.title = s.replace(/\s+/g, ' ').trim();
  return out;
}

// Basit emoji tahmini (başlıktan)
const EKURAL = [
  [/su\b|su iç/i, '💧'], [/ilaç|vitamin/i, '💊'], [/yürü/i, '🚶'], [/koş/i, '🏃'], [/spor|antrenman|gym|ağırlık/i, '🏋️'],
  [/oku|kitap/i, '📚'], [/ders|çalış|ödev|sınav/i, '📝'], [/mail|e-posta|eposta/i, '📧'], [/ara\b|telefon|arama/i, '📞'],
  [/temizl|topla|süpür/i, '🧹'], [/çamaşır/i, '🧺'], [/yemek|pişir|kahvaltı/i, '🍳'], [/market|alışveriş/i, '🛒'],
  [/diş/i, '🦷'], [/meditasyon|nefes/i, '🧘'], [/uyu|yat/i, '😴'], [/fatura|ödeme|para|banka/i, '💰'], [/duş|banyo/i, '🚿'],
  [/köpek|kedi|mama/i, '🐶'], [/kod|bilgisayar|proje/i, '💻'], [/çiz|resim/i, '🎨'], [/müzik|gitar|piyano/i, '🎵'],
];
export const guessEmoji = t => { for (const [r, e] of EKURAL) if (r.test(t)) return e; return '✅'; };
