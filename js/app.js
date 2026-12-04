// Corthon ana uygulama: çizim, olaylar, eylemler
import * as C from './core.js';
import { S, today, addDays, esc, uid } from './core.js';
import { ui, icon, toast, openSheet, drawSheet, closeSheet, sheetOpen, confirmBox, celebrate, celeNext, applyTheme, fmtNum, isDark } from './ui.js';
import * as V from './views.js';
import { sound, buzz, confetti, rain, floatText, unlockAudio, ambient, stopAmbient } from './fx.js';
import * as N from './notify.js';
import { startTour } from './tour.js';

const $ = s => document.querySelector(s);

// ---------- çizim ----------
let lastDay = null;
export function render() {
  lastDay = today();
  const map = { bugun: V.vBugun, plan: V.vPlan, odak: V.vOdak, odul: V.vOdul, ben: V.vBen };
  const sc = window.scrollY;
  const v = $('#view');
  v.innerHTML = (map[ui.tab] || V.vBugun)();
  v.dataset.tab = ui.tab;
  $('#tabs').innerHTML = V.vTabs();
  $('#fab').hidden = !(ui.tab === 'bugun' || ui.tab === 'plan');
  if (ui.keepScroll) window.scrollTo(0, sc);
  ui.keepScroll = false;
  if (ui.tab === 'plan') { const s = $('#dstrip .on'); s && s.scrollIntoView({ inline: 'center', block: 'nearest' }); }
  N.updateBadge();
  if (S.profile.onboarded) setTimeout(checkLevel, 0);
}
const rerender = () => { ui.keepScroll = true; render(); };
function afterChange() { C.save(); N.schedule(); rerender(); }

// ---------- kutlamalar ----------
function showLevelUp(lv) {
  const u = C.unvan(lv), prev = C.unvan(lv - 1);
  const theme = C.TEMALAR.find(t => t.seviye === lv);
  celebrate(`<div class="cico">${icon(u.ic, 34)}</div><div class="cl">Seviye atladın</div><div class="lvnum">${lv}</div>
    ${u.ad !== prev.ad ? `<p>Yeni unvanın: <b>${u.ad}</b></p>` : '<p>Her seviye, kendine verdiğin bir sözün tutulması demek.</p>'}
    ${theme ? `<p>Yeni renk açıldı: <b>${theme.ad}</b></p>` : ''}
    <button class="btn pri wide" data-a="celeOk">Devam</button>`, () => { sound('level'); buzz([40, 40, 80, 40, 160]); rain(110); });
}
function showBadges(list) {
  for (const b of list) celebrate(`<div class="cico">${icon(b.ic, 34)}</div><div class="cl">Yeni rozet</div><h2>${b.ad}</h2><p>${b.ac}</p><div class="rew">+20 XP · +10 kıvılcım</div><button class="btn pri wide" data-a="celeOk">Harika</button>`, () => { sound('badge'); buzz([30, 30, 60]); confetti(innerWidth / 2, innerHeight / 2.4, 50, 1.1); });
}
function postReward() {
  const nb = C.checkBadges();
  if (nb.length) showBadges(nb);
  checkLevel();
}
// Seviye kutlaması tek yerden: yalnızca daha önce hiç ulaşılmamış seviyede ve bir kez
function checkLevel() {
  const lv = C.levelInfo(S.xp).lv;
  if (S.maxLv == null) { S.maxLv = lv; C.save(); return; }
  if (lv > S.maxLv) { S.maxLv = lv; C.save(true); showLevelUp(lv); }
}

// ---------- tamamlama ----------
const PRAISE = ['Harika.', 'Bir tane daha bitti.', 'Süpersin.', 'Akıyorsun.', 'İşte bu.', 'Güzel iş.', 'Devam.', 'Kendinle gurur duy.'];
function doCheck(id, D, btn) {
  const t = S.tasks.find(x => x.id === id); if (!t) return;
  unlockAudio();
  if (!C.canMark(D) && !C.isDone(t, D)) { toast('Yalnızca bugünün ve dünün işleri işaretlenebilir', { ic: 'lock' }); return; }
  if (C.isDone(t, D)) { C.uncompleteTask(t, D); sound('undo'); buzz(15); toast('Geri alındı', { ic: 'undo-2' }); afterChange(); return; }
  const qBefore = C.questsFor(D).filter(q => q.ok).length;
  const r = C.completeTask(t, D); if (!r) return;
  const rect = btn?.getBoundingClientRect?.() || { left: innerWidth / 2, top: innerHeight / 2.5, width: 0, height: 0 };
  const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
  const card = btn?.closest?.('.task');
  if (card) card.classList.add('popdone');
  sound(r.crit ? 'crit' : 'check', r.combo); buzz(r.crit ? [20, 30, 20, 30, 60] : [18, 20, 30]);
  confetti(cx, cy, r.crit ? 50 : 18 + r.combo * 5, r.crit ? 1.1 : 0.75);
  floatText(cx + 40, cy - 6, `+${r.xp} XP`);
  if (r.crit) setTimeout(() => floatText(cx + 40, cy - 36, 'Şanslı ×2', 'crit'), 120);
  const msgs = []; let ic = 'check';
  if (r.combo >= 2) { msgs.push(`${r.combo} iş art arda · XP ×${r.mult.toLocaleString('tr-TR')}`); ic = 'zap'; }
  if (r.streak?.type === 'freeze') { msgs.push(`Kalkan serini korudu, ${r.streak.cur}. gün`); ic = 'shield-check'; }
  else if (r.streak?.type === 'comeback') { msgs.push('Tekrar hoş geldin. Geri dönmek en zor adımdı.'); ic = 'refresh-cw'; }
  else if (r.streak && r.streak.cur > 1) { msgs.push(`${r.streak.cur} günlük seri`); ic = 'flame'; }
  if (r.streak?.freezeEarned) msgs.push('Yeni seri kalkanı kazandın');
  const p = C.dayProgress(D);
  if (r.perfect) { setTimeout(() => { rain(140); sound('level'); }, 400); msgs.push('Kusursuz gün: listedeki her şey bitti.'); ic = 'party-popper'; }
  else if (p.total >= 4 && p.done === Math.ceil(p.total / 2)) msgs.push('Yarıyı geçtin');
  if (C.questsFor(D).filter(q => q.ok).length > qBefore) { msgs.push('Bir günlük hedef tamamlandı, ödülünü al'); ic = 'target'; }
  toast(msgs.length ? msgs.join('<br>') : PRAISE[Math.floor(Math.random() * PRAISE.length)], { type: 'ok', ic, undo: () => { C.uncompleteTask(t, D); sound('undo'); afterChange(); } });
  setTimeout(() => { postReward(r); afterChange(); }, card ? 420 : 0);
}

// ---------- "Ne yapayım?" ----------
function pickNext() {
  const D = today(), en = S.day[D]?.energy || 2;
  const now = new Date(), nowM = now.getHours() * 60 + now.getMinutes();
  const c = C.tasksOn(D).filter(t => !C.isDone(t, D) && !C.isSkipped(t, D) && !ui.pickSkip.has(t.id));
  if (!c.length) return { t: null };
  return c.map(t => {
    let s = Math.random() * 0.8; const why = [];
    const tm = C.timeOf(t, D);
    if (tm) { const m = +tm.slice(0, 2) * 60 + +tm.slice(3); if (m <= nowM) { s += 4; why.push('Saati geldi'); } else if (m - nowM <= 45) { s += 2.5; why.push('Saati yaklaşıyor'); } else s -= 1; }
    if (C.overdueFrom(t, D)) { s += 2; why.push('Bir süredir bekliyor'); }
    if (t.star) { s += 2; why.push('Önemli'); }
    if (t.en <= en) s += 1.5; else s -= 2.5;
    if (en === 1 && (t.dur || 15) <= 15) { s += 2; why.push('Kısa ve kolay'); }
    if (en === 3 && t.en === 3) { s += 1.5; why.push('Enerjin buna yeter'); }
    if ((t.dur || 15) <= 5) { s += 0.8; if (!why.length) why.push('5 dakikalık iş'); }
    if (!why.length) why.push('İyi bir başlangıç');
    return { t, s, why };
  }).sort((a, b) => b.s - a.s)[0];
}
function showPick() { const p = pickNext(); openSheet(() => V.shPick(p.t, p.why || [])); sound('soft'); }

// ---------- odak ----------
let fTick = null;
function focusStart(taskId, dur) {
  unlockAudio();
  S.focus = { taskId: taskId || '', dur, endAt: Date.now() + dur * 60e3, paused: false, left: 0, mode: 'odak' };
  C.save(true); ambient(S.settings.ambient); sound('soft'); buzz(30);
  ui.tab = 'odak'; closeSheet(); window.scrollTo(0, 0); render(); runTick(); N.schedule();
}
function runTick() {
  clearInterval(fTick);
  if (!S.focus) return;
  fTick = setInterval(() => {
    const f = S.focus; if (!f) return clearInterval(fTick);
    if (f.paused) return;
    const left = f.endAt - Date.now();
    if (left <= 0) return focusFinish(true);
    const el = document.getElementById('ftime');
    if (el) {
      el.textContent = V.fmtT(left);
      const fg = el.closest('.ring')?.querySelector('.ring-fg');
      if (fg) { const c = +fg.getAttribute('stroke-dasharray'); fg.setAttribute('stroke-dashoffset', c * (left / (f.dur * 60e3))); }
    }
    document.title = V.fmtT(left) + ' · Corthon';
  }, 500);
}
function focusFinish(full) {
  const f = S.focus; if (!f) return;
  clearInterval(fTick); stopAmbient(); document.title = 'Corthon';
  const D = today();
  const used = full ? f.dur : Math.floor((f.paused ? f.dur * 60e3 - f.left : Date.now() - (f.endAt - f.dur * 60e3)) / 60e3);
  S.focus = null;
  if (f.mode === 'mola') { C.save(true); render(); sound('bell'); toast('Mola bitti. Hazırsan devam.', { ic: 'coffee' }); return; }
  if (used < 1 && !full) { C.save(); render(); toast('Odak kapatıldı'); return; }
  const r = C.dayRec(D);
  r.focusMin += used; S.tot.focusMin += used;
  if (full || used >= 5) { r.focusN++; S.tot.focusN++; }
  const xp = Math.max(full ? 5 : 2, used), coins = Math.max(1, Math.round(used / 5));
  S.coins += coins;
  C.addXp(xp, D);
  C.touchStreak(D); C.save(true);
  const t = S.tasks.find(x => x.id === f.taskId);
  if (document.visibilityState !== 'visible') N.notify('Odak süresi bitti', `${used} dakika odaklandın. +${xp} XP kazandın.`, { tag: 'focus' });
  sound('bell'); buzz([200, 100, 200]);
  celebrate(`<div class="cico">${icon(full ? 'trophy' : 'leaf', 34)}</div><div class="cl">${full ? 'Odak tamamlandı' : 'Güzel çaba'}</div><h2>${used} dakika</h2>
    <p>${full ? 'Dikkatin dağılmadan bitirdin. Bu bir kas, her seferinde güçleniyor.' : 'Erken bitirdin ama her dakika sayılır.'}</p><div class="rew">+${xp} XP · +${coins} kıvılcım</div>
    ${t && !C.isDone(t, D) ? `<button class="btn pri wide" data-a="celeDone" data-id="${t.id}">${icon('check', 18)} “${esc(t.title)}” bitti</button>` : ''}
    <div class="row2"><button class="btn sec" data-a="celeBreak">${icon('coffee', 16)} 5 dk mola</button><button class="btn ${t && !C.isDone(t, D) ? 'sec' : 'pri'}" data-a="celeOk">Tamam</button></div>`, () => confetti(innerWidth / 2, innerHeight / 2.6, 45, 1));
  postReward();
  render();
}
function breakStart() {
  S.focus = { taskId: '', dur: 5, endAt: Date.now() + 5 * 60e3, paused: false, left: 0, mode: 'mola' };
  C.save(true); ui.tab = 'odak'; render(); runTick();
}

// ---------- düzenleyici ----------
function edFrom(t, presetDate) {
  const D = today();
  if (!t) return { id: null, title: '', ic: 'circle-check', icAuto: true, cat: 'diger', time: '', dur: 15, en: 2, star: false, rep: 'once', date: presetDate || D, days: [], steps: [], note: '', remind: true, more: false };
  const r = t.repeat || { t: 'once', date: D };
  return { id: t.id, title: t.title, ic: t.ic || 'circle-check', cat: t.cat, time: t.time || '', dur: t.dur || 15, en: t.en || 2, star: !!t.star, rep: r.t, date: r.date || D, days: [...(r.days || [])], steps: (t.steps || []).map(s => ({ ...s })), note: t.note || '', remind: t.remind !== false, more: false };
}
function openEditor(t, presetDate) { ui.ed = edFrom(t, presetDate); openSheet(V.shEditor); }
function edSync() {
  const e = ui.ed; if (!e) return;
  const ti = $('#edTitle'); if (ti) e.title = ti.value;
  const tm = $('#edTime'); if (tm) e.time = tm.value;
  const no = $('#edNote'); if (no) e.note = no.value;
  document.querySelectorAll('[data-step]').forEach(inp => { const s = e.steps[+inp.dataset.step]; if (s) s.t = inp.value; });
}
function edSave() {
  edSync();
  const e = ui.ed, D = today();
  if (!e.id) { // "18:30 yürüyüş", "yarın market", "her gün su iç" gibi yazımları anla
    const q = C.parseQuick(e.title);
    if (q.title) { e.title = q.title; if (q.time && !e.time) e.time = q.time; if (q.rep && e.rep === 'once') e.rep = q.rep.t; if (q.date !== D && e.rep === 'once' && e.date === D) e.date = q.date; if (q.star) e.star = true; }
    if (e.icAuto) e.ic = C.guessIcon(e.title);
  }
  if (!e.title.trim()) { toast('Önce ne yapacağını yaz', { type: 'warn', ic: 'pencil' }); $('#edTitle')?.focus(); return; }
  if (e.rep === 'days' && !e.days.length) { toast('En az bir gün seç', { type: 'warn' }); return; }
  const rep = e.rep === 'once' ? { t: 'once', date: e.date } : e.rep === 'days' ? { t: 'days', days: e.days.slice().sort() } : { t: e.rep };
  const data = { title: e.title.trim(), ic: e.ic, cat: e.cat, time: e.time, dur: e.dur, en: e.en, star: e.star, repeat: rep, steps: e.steps.filter(s => s.t.trim()).map(s => ({ id: s.id || uid(), t: s.t.trim() })), note: e.note.trim(), remind: e.remind };
  if (e.id) {
    const t = S.tasks.find(x => x.id === e.id);
    Object.assign(t, data);
    if (rep.t === 'once' && t.doneAt && t.doneAt !== rep.date) delete t.doneAt;
    toast('Kaydedildi', { ic: 'check' });
  } else {
    S.tasks.push({ id: uid(), since: D, ...data });
    if (rep.t === 'once' && rep.date > D) C.dayRec(D).plan++;
    sound('step'); buzz(15);
    toast(rep.t === 'once' && rep.date > D ? `${C.repeatText(rep)} için planlandı` : `Eklendi${data.time ? ' · ' + data.time : ''}${rep.t !== 'once' ? ' · ' + C.repeatText(rep) : ''}`, { ic: 'check' });
  }
  closeSheet(); afterChange();
  const nb = C.checkBadges(); if (nb.length) showBadges(nb);
}

// ---------- tanıtım ----------
let ob = { step: 0, picks: new Set([0, 1, 7]), name: '' };
function onboarding(stepOverride) {
  if (stepOverride != null) ob.step = stepOverride;
  const el = $('#onb'); el.classList.add('on');
  const dots = `<div class="obdots">${[0, 1, 2].map(i => `<i class="${i === ob.step ? 'on' : ''}"></i>`).join('')}</div>`;
  let html = '';
  if (ob.step === 0) html = `<img class="ob-logo" src="icons/icon-192.png" alt=""><h1>Corthon</h1><p class="lead">Gününü küçük zaferlere çevir.</p>
    <p>İşlerini ekle, bitirdikçe XP, seviye ve kendi seçtiğin ödülleri kazan. Günde tek iş bile sayılır.</p>
    <input id="obName" placeholder="Adın ne?" maxlength="24" value="${esc(ob.name || S.profile.name)}" autocomplete="given-name">
    <button class="btn pri wide big" data-a="obNext">Devam</button>`;
  else if (ob.step === 1) html = S.profile.migrated && S.tasks.length
    ? `<div class="ob-ic">${icon('package', 30)}</div><h2>Eski verilerin taşındı</h2><p><b>${S.tasks.length}</b> işin ve <b>${fmtNum(S.xp)} XP</b>'n yeni sürüme aktarıldı. Ceza sistemi kaldırıldı; artık sadece kazanıyorsun.</p><button class="btn pri wide big" data-a="obNext">Devam</button>`
    : `<h2>Küçük başla</h2><p>Her gün tekrar edecek 2-3 kolay alışkanlık seç. Sonra istediğin kadar ekleyebilirsin.</p>
    <div class="list ob-list">${C.SABLON.map((s, i) => `<button class="mrow ${ob.picks.has(i) ? 'sel' : ''}" data-a="obPick" data-i="${i}"><span class="tic" style="--c:${C.catOf(s.cat).renk}">${icon(s.ic, 18)}</span><div><b>${s.t}</b><small>${s.time || 'Saatsiz'}</small></div><i class="box">${icon('check', 14)}</i></button>`).join('')}</div>
    <button class="btn pri wide big" data-a="obNext">${ob.picks.size ? ob.picks.size + ' alışkanlıkla devam' : 'Boş başla'}</button>`;
  else html = `<div class="ob-ic">${icon('bell', 30)}</div><h2>Hatırlatayım mı?</h2>
    <p>İşinin saati gelince bildirim gönderebilirim. Sonra ayarlardan değiştirebilirsin.</p>
    ${N.isIOS() && !N.isStandalone() ? `<button class="btn sec wide" data-a="install">${icon('smartphone', 16)} Ana ekrana nasıl eklenir?</button>` : N.notifSupported() && !S.settings.notif ? `<button class="btn sec wide" data-a="obNotif">${icon('bell', 16)} Hatırlatmalara izin ver</button>` : ''}
    <button class="btn pri wide big" data-a="obDone">Başlayalım</button>`;
  el.innerHTML = `<div class="ob-card">${dots}${html}${ob.step < 2 ? `<button class="obskip" data-a="obDone">Atla</button>` : ''}</div>`;
}
function obFinish() {
  const nm = $('#obName'); if (nm) S.profile.name = nm.value.trim();
  $('#onb').classList.remove('on');
  if (!S.profile.onboarded) {
    if (!(S.profile.migrated && S.tasks.length)) for (const i of ob.picks) addTemplate(i, true);
    S.profile.onboarded = true; S.coins += 20; C.addXp(20); C.save(true); render();
    setTimeout(() => { rain(100); sound('level'); toast('Hoş geldin. İlk hediyen: 20 XP ve 20 kıvılcım', { type: 'ok', ic: 'gift', ms: 2200 }); }, 300);
    setTimeout(runTour, 2000);
  } else { C.save(true); render(); }
}
// kısa uygulama turu (ilk açılışta ve mevcut kullanıcılara bir kez)
function runTour() {
  if (document.getElementById('tour') || $('#cele').classList.contains('on') || $('#onb').classList.contains('on')) return;
  ui.tab = 'bugun'; closeSheet(); window.scrollTo(0, 0); render();
  setTimeout(() => startTour(() => { S.profile.tour = 1; C.save(true); window.scrollTo({ top: 0, behavior: 'smooth' }); }), 150);
}
function addTemplate(i, silent) {
  const s = C.SABLON[i]; if (!s) return;
  if (S.tasks.some(t => !t.archived && t.title === s.t)) { if (!silent) toast('Bu zaten listende'); return; }
  S.tasks.push({ id: uid(), title: s.t, ic: s.ic, cat: s.cat, time: s.time, dur: s.dur, en: s.en, star: false, repeat: { t: 'daily' }, since: today(), steps: [], note: '', remind: true });
  if (!silent) { sound('step'); toast(`Her güne eklendi: ${s.t}`, { ic: 'repeat' }); }
}

// ---------- sandık ----------
function openChest(kind) {
  const D = today();
  if (kind === 'week') { const wc = C.weekChest(); if (!wc.ready) return; S.chest[wc.ws] = true; }
  else { const q = (S.quests[D] ||= { claimed: {}, bonus: false }); if (q.bonus) return; q.bonus = true; }
  const res = C.rollChest(kind);
  C.save(true);
  celebrate(`<div class="chest"><button class="cbox" id="cbox" aria-label="Aç">${icon(kind === 'week' ? 'package' : 'gift', 56)}</button><div class="cl">${kind === 'week' ? 'Haftalık sandık' : 'Bonus kutu'}</div><p id="chint">Açmak için dokun</p>
    <div id="cres" hidden>${res.jackpot ? '<div class="jp">Büyük ikramiye ×3</div>' : ''}<div class="rew big">+${res.xp} XP</div><div class="rew big">+${res.coins} kıvılcım</div>${res.freeze ? '<div class="rew">+1 seri kalkanı</div>' : ''}<button class="btn pri wide" data-a="celeOk">Topla</button></div></div>`, () => {
    const b = $('#cbox');
    b.onclick = () => {
      if (b.classList.contains('open')) return;
      b.classList.add('shake'); sound('chest'); buzz([30, 30, 30, 30, 120]);
      setTimeout(() => {
        b.classList.remove('shake'); b.classList.add('open'); b.innerHTML = icon(res.jackpot ? 'gem' : 'party-popper', 56);
        $('#chint').hidden = true; $('#cres').hidden = false;
        C.applyChest(res); confetti(innerWidth / 2, innerHeight / 2.6, res.jackpot ? 120 : 70, 1.2); if (res.jackpot) rain(160);
        postReward();
        render();
      }, 700);
    };
  });
}

// ---------- eylemler ----------
const A = {
  tab: b => { const t = b.dataset.t; if (t === 'ben' && ui.tab !== 'ben') ui.prevTab = ui.tab; ui.tab = t; if (t === 'plan' && !ui.planDay) ui.planDay = today(); window.scrollTo(0, 0); render(); sound('tap'); },
  back: () => { ui.tab = ui.prevTab || 'bugun'; window.scrollTo(0, 0); render(); },
  sheetClose: () => closeSheet(),
  confirmOk: () => { const cb = ui.confirmCb; ui.confirmCb = null; closeSheet(); cb && cb(); },
  celeOk: () => celeNext(),
  celeDone: b => { celeNext(); doCheck(b.dataset.id, today()); },
  celeBreak: () => { celeNext(); breakStart(); },
  check: b => { if (b.closest('.task')?.classList.contains('popdone')) return; if (b.dataset.close) closeSheet(); doCheck(b.dataset.id, b.dataset.d, b.dataset.close ? null : b); },
  detail: b => { const t = S.tasks.find(x => x.id === b.dataset.id); if (!t) return; ui.detail = { id: t.id, d: b.dataset.d }; openSheet(() => { const tt = S.tasks.find(x => x.id === ui.detail.id); return tt ? V.shDetail(tt, ui.detail.d) : ''; }); },
  step: b => {
    const t = S.tasks.find(x => x.id === b.dataset.id); if (!t) return;
    const D = b.dataset.d, r = C.toggleStep(t, b.dataset.s, D);
    if (r.on) { sound('step'); buzz(12); const rc = b.getBoundingClientRect(); floatText(rc.right - 40, rc.top + 4, '+3 XP'); postReward(); }
    else sound('undo');
    if (sheetOpen()) drawSheet(); rerender();
    if (r.all && !C.isDone(t, D) && C.canMark(D)) setTimeout(() => doCheck(t.id, D, null), 600);
  },
  energy: b => {
    const D = today(), r = C.dayRec(D), v = +b.dataset.v, first = !r.energy;
    r.energy = v; C.save();
    if (first) { C.addXp(5); sound('coin'); }
    ui.pickSkip.clear(); showPick();
  },
  nextPick: () => showPick(),
  pickAnother: b => { ui.pickSkip.add(b.dataset.id); showPick(); },
  pickReset: () => { ui.pickSkip.clear(); showPick(); },
  newTask: b => openEditor(null, b.dataset.d),
  edit: b => { const t = S.tasks.find(x => x.id === b.dataset.id); if (t) openEditor(t); },
  stuck: b => { const t = S.tasks.find(x => x.id === b.dataset.id); if (!t) return; ui.tinyFor = null; openSheet(() => V.shStuck(t, b.dataset.d || today())); },
  stuckTiny: b => { ui.tinyFor = b.dataset.id; drawSheet(); setTimeout(() => $('#tinyIn')?.focus(), 50); },
  stuck2: b => { S.tot.skips++; focusStart(b.dataset.id, 2); toast('Sadece 2 dakika. Başla.', { ic: 'timer' }); },
  later: b => {
    const t = S.tasks.find(x => x.id === b.dataset.id), D = b.dataset.d, v = b.dataset.v; if (!t) return;
    if (v === 'tmr') {
      if (t.repeat?.t === 'once') { t.repeat.date = addDays(D, 1); toast('Yarına taşındı', { ic: 'calendar' }); }
      else { (S.skip[D] ||= {})[t.id] = 'yarın'; toast('Bugünlük geçildi, yarın yine listende', { ic: 'calendar' }); }
    } else {
      const d = new Date(); let m = d.getHours() * 60 + d.getMinutes();
      if (v === 'eve') m = Math.max(m + 15, 19 * 60); else m += +v;
      if (m >= 24 * 60) m = 23 * 60 + 59;
      const hhmm = String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
      (S.later[D] ||= {})[t.id] = hhmm; toast(`${hhmm}'e alındı. O zaman hatırlatırım.`, { ic: 'alarm-clock' });
    }
    S.tot.skips++; closeSheet(); afterChange();
  },
  skipToday: b => { const D = b.dataset.d, id = b.dataset.id; (S.skip[D] ||= {})[id] = 'atla'; S.tot.skips++; closeSheet(); sound('soft'); toast('Tamam, bugün değil. Kendine iyi bak.', { ic: 'coffee', undo: () => { delete S.skip[D][id]; afterChange(); } }); afterChange(); },
  unskip: b => { delete S.skip[b.dataset.d]?.[b.dataset.id]; closeSheet(); afterChange(); },
  toggleDone: () => { ui.showDone = !ui.showDone; rerender(); },
  toggleSkip: () => { ui.showSkip = !ui.showSkip; rerender(); },
  planDay: b => { ui.planDay = b.dataset.d; rerender(); sound('tap'); },
  templates: () => openSheet(V.shTemplates),
  addTpl: b => { addTemplate(+b.dataset.i); C.save(); if (sheetOpen()) drawSheet(); afterChange(); },
  inbox: () => openSheet(V.shInbox),
  dumpDel: b => { S.inbox = S.inbox.filter(n => n.id !== b.dataset.id); sound('step'); C.save(); drawSheet(); rerender(); },
  dumpToTask: b => { const n = S.inbox.find(x => x.id === b.dataset.id); if (!n) return; S.inbox = S.inbox.filter(x => x !== n); C.save(); ui.ed = edFrom(null); ui.ed.title = n.t; openSheet(V.shEditor); },
  streakInfo: () => openSheet(V.shStreak),
  claim: b => {
    const r = C.claimQuest(today(), b.dataset.q); if (!r) return;
    sound('coin'); buzz([20, 30, 40]); const rc = b.getBoundingClientRect(); confetti(rc.left + rc.width / 2, rc.top, 36, 0.9); floatText(rc.left, rc.top - 8, `+${r.q.xp} XP`);
    toast(`Hedef ödülü: +${r.q.xp} XP · +${r.q.c} kıvılcım`, { type: 'ok', ic: r.q.ic });
    if (r.all) setTimeout(() => toast('Üç hedef de tamam. Bonus kutun hazır.', { type: 'ok', ic: 'gift', ms: 3500 }), 800);
    postReward(r); rerender();
  },
  openChest: b => openChest(b.dataset.k),
  redeem: b => {
    const r = S.rewards.find(x => x.id === b.dataset.id); if (!r || S.coins < r.cost) return;
    confirmBox(esc(r.t), `${r.cost} kıvılcım harcanacak. Bu ödülü şimdi alıyor musun?`, 'Evet, hak ettim', () => {
      S.coins -= r.cost; S.redeemed.push({ id: r.id, t: r.t, ic: r.ic, cost: r.cost, ts: Date.now() }); S.tot.redeemed++; C.save(true);
      sound('chest'); rain(90); buzz([40, 40, 80]);
      celebrate(`<div class="cico">${icon(r.ic, 34)}</div><div class="cl">Ödül zamanı</div><h2>${esc(r.t)}</h2><p>Bunu kazandın. Suçluluk duymadan, tadını çıkararak yap.</p><button class="btn pri wide" data-a="celeOk">Keyfini çıkar</button>`);
      const nb = C.checkBadges(); if (nb.length) showBadges(nb);
      render();
    });
  },
  rewardNew: () => { ui.rw = { ic: 'gift', t: '', cost: 80 }; openSheet(() => V.shReward(ui.rw)); },
  rewardEdit: b => { ui.rw = { ...S.rewards.find(x => x.id === b.dataset.id) }; openSheet(() => V.shReward(ui.rw)); },
  rwIcon: b => { ui.rw.t = $('#rwT').value; ui.rw.ic = b.dataset.v; drawSheet(); },
  rwCost: b => { ui.rw.t = $('#rwT').value; ui.rw.cost = +b.dataset.v; drawSheet(); },
  rwSave: () => {
    const t = $('#rwT').value.trim(); if (!t) { toast('Ödülün adını yaz', { type: 'warn' }); return; }
    if (ui.rw.id) Object.assign(S.rewards.find(x => x.id === ui.rw.id), { t, ic: ui.rw.ic, cost: ui.rw.cost });
    else S.rewards.push({ id: uid(), t, ic: ui.rw.ic, cost: ui.rw.cost });
    closeSheet(); afterChange(); toast('Mağazaya eklendi', { ic: 'gift' });
  },
  rwDel: b => { S.rewards = S.rewards.filter(x => x.id !== b.dataset.id); closeSheet(); afterChange(); },
  theme: b => {
    const t = C.TEMALAR.find(x => x.id === b.dataset.id), lv = C.levelInfo(S.xp).lv;
    const own = S.themes.includes(t.id) || (t.seviye && lv >= t.seviye);
    if (own) { S.settings.theme = t.id; applyTheme(); sound('coin'); afterChange(); return; }
    if (t.seviye) { toast(`Seviye ${t.seviye}'te açılır`, { ic: 'lock' }); return; }
    if (S.coins < t.fiyat) { toast(`${t.fiyat - S.coins} kıvılcım daha lazım`, { ic: 'coins' }); return; }
    confirmBox(`${t.ad} rengi`, `${t.fiyat} kıvılcım karşılığında açılsın mı?`, 'Aç', () => { S.coins -= t.fiyat; S.themes.push(t.id); S.settings.theme = t.id; applyTheme(); sound('chest'); confetti(innerWidth / 2, innerHeight / 2, 60, 1); afterChange(); });
  },
  badgeInfo: b => { const x = C.BADGES.find(y => y.id === b.dataset.id); const on = S.badges[x.id]; toast(`<b>${x.ad}</b><br>${x.ac}${on ? ' · ' + new Date(on).toLocaleDateString('tr-TR') : ''}`, { ic: on ? x.ic : 'lock' }); },
  ambient: b => { S.settings.ambient = b.dataset.v; C.save(); unlockAudio(); ambient(b.dataset.v); rerender(); },
  ambientPick: b => { S.settings.ambient = b.dataset.v; C.save(); rerender(); },
  fTask: b => { ui.focusTask = b.dataset.id; const t = S.tasks.find(x => x.id === ui.focusTask); if (t) ui.focusDur = [2, 5, 15, 25, 45, 60].reduce((a, v) => Math.abs(v - (t.dur || 25)) < Math.abs(a - (t.dur || 25)) ? v : a, 25); rerender(); },
  fDur: b => { ui.focusDur = +b.dataset.v; rerender(); },
  focusStart: () => focusStart(ui.focusTask, ui.focusDur),
  focusThis: b => { const t = S.tasks.find(x => x.id === b.dataset.id); focusStart(b.dataset.id, Math.min(45, Math.max(5, t?.dur || 25))); },
  focusPause: () => { const f = S.focus; if (!f) return; if (f.paused) { f.endAt = Date.now() + f.left; f.paused = false; ambient(S.settings.ambient); } else { f.left = f.endAt - Date.now(); f.paused = true; stopAmbient(); } C.save(true); sound('tap'); rerender(); },
  focusAdd: () => { const f = S.focus; if (!f) return; f.dur += 5; if (f.paused) f.left += 5 * 60e3; else f.endAt += 5 * 60e3; C.save(true); toast('+5 dakika', { ic: 'timer' }); rerender(); },
  focusStop: () => confirmBox('Odağı bitir?', 'Şu ana kadarki süre yine sayılacak.', 'Bitir', () => focusFinish(false)),
  mode: b => { S.settings.mode = b.dataset.v; applyTheme(); afterChange(); },
  modeToggle: () => { S.settings.mode = isDark() ? 'light' : 'dark'; applyTheme(); sound('tap'); afterChange(); toast(S.settings.mode === 'dark' ? 'Koyu tema' : 'Açık tema', { ic: S.settings.mode === 'dark' ? 'moon' : 'sun', ms: 1400 }); },
  set: b => {
    const k = b.dataset.k;
    if (k === 'notif') {
      if (!S.settings.notif || Notification.permission !== 'granted') {
        if (!N.notifSupported()) { openSheet(V.shInstall); return; }
        N.askPermission().then(p => { if (p === 'granted') { toast('Hatırlatmalar açık', { type: 'ok', ic: 'bell' }); N.notify('Corthon', 'Hatırlatmalar hazır. İşin saati gelince böyle haber vereceğim.'); } else toast('İzin verilmedi. Tarayıcı ayarlarından açabilirsin.', { type: 'warn', ic: 'bell-off', ms: 4000 }); N.schedule(); rerender(); });
        return;
      }
      S.settings.notif = false;
    } else S.settings[k] = !S.settings[k];
    if (k === 'reduce') applyTheme();
    sound('tap'); afterChange();
  },
  testNotif: () => N.notify('Deneme bildirimi', 'Bildirimler çalışıyor. İşin saati gelince böyle göreceksin.', { tag: 'test' }).then(ok => toast(ok ? 'Gönderildi, ekranın üstüne bak' : 'Gönderilemedi, izinleri kontrol et', { type: ok ? 'ok' : 'warn', ic: 'bell' })),
  ics: async () => { const { text, count } = N.buildIcs(); if (!count) { toast('Saati olan iş yok. Önce işlerine saat ekle.', { type: 'warn', ic: 'clock' }); return; } const r = await N.shareFile('corthon-gorevler.ics', text, 'text/calendar'); if (r !== 'cancel') toast(`${count} iş hazır. Açılan dosyayı takvimine ekle.`, { ic: 'calendar-plus', ms: 4500 }); },
  install: () => openSheet(V.shInstall),
  installNow: async () => { const p = ui.deferredInstall; if (!p) return; p.prompt(); const r = await p.userChoice; ui.deferredInstall = null; closeSheet(); if (r.outcome === 'accepted') toast('Yüklendi', { type: 'ok', ic: 'smartphone' }); },
  backup: async () => { const r = await N.shareFile('corthon-yedek-' + today() + '.json', JSON.stringify(S), 'application/json'); if (r !== 'cancel') toast('Yedek hazır', { ic: 'download' }); },
  tour: () => runTour(),
  reset: () => confirmBox('Her şeyi sıfırla?', 'Tüm işler, XP, rozetler ve geçmiş silinecek. Geri alınamaz. Önce yedek almanı öneririm.', 'Evet, sil', () => { C.resetAll(); location.reload(); }, true),
  // düzenleyici
  edIconOpen: () => { edSync(); ui.ed.iconOpen = !ui.ed.iconOpen; drawSheet(); },
  edIcon: b => { edSync(); ui.ed.ic = b.dataset.v; ui.ed.icAuto = false; ui.ed.iconOpen = false; drawSheet(); },
  edMore: () => { edSync(); ui.ed.more = !ui.ed.more; drawSheet(); },
  edDate: b => { edSync(); ui.ed.rep = 'once'; ui.ed.date = b.dataset.v; drawSheet(); },
  edRep: b => { edSync(); ui.ed.rep = b.dataset.v; if (b.dataset.v === 'days' && !ui.ed.days.length) ui.ed.days = [C.wd(today())]; drawSheet(); },
  edDay: b => { edSync(); const v = +b.dataset.v, d = ui.ed.days, i = d.indexOf(v); i >= 0 ? d.splice(i, 1) : d.push(v); drawSheet(); },
  edNoTime: () => { edSync(); ui.ed.time = ''; drawSheet(); },
  edRemind: () => { edSync(); ui.ed.remind = !ui.ed.remind; drawSheet(); },
  edDur: b => { edSync(); ui.ed.dur = +b.dataset.v; drawSheet(); },
  edEn: b => { edSync(); ui.ed.en = +b.dataset.v; drawSheet(); },
  edCat: b => { edSync(); ui.ed.cat = b.dataset.v; drawSheet(); },
  edStar: () => { edSync(); ui.ed.star = !ui.ed.star; drawSheet(); },
  edStepAdd: () => { edSync(); ui.ed.steps.push({ id: uid(), t: '' }); drawSheet(); const l = document.querySelectorAll('[data-step]'); l[l.length - 1]?.focus(); },
  edStepDel: b => { edSync(); ui.ed.steps.splice(+b.dataset.i, 1); drawSheet(); },
  edSave: () => edSave(),
  edDelete: () => {
    const t = S.tasks.find(x => x.id === ui.ed.id);
    confirmBox('Bu işi sil?', `“${esc(t.title)}” silinecek. Kazandığın XP sende kalır.`, 'Sil', () => { t.archived = true; afterChange(); toast('Silindi', { ic: 'trash-2', undo: () => { t.archived = false; afterChange(); } }); }, true);
  },
  // tanıtım
  obNext: () => { const nm = $('#obName'); if (nm) { ob.name = nm.value.trim(); S.profile.name = ob.name; } ob.step++; sound('tap'); onboarding(); },
  obPick: b => { const i = +b.dataset.i; ob.picks.has(i) ? ob.picks.delete(i) : ob.picks.add(i); sound('tap'); onboarding(); },
  obNotif: () => N.askPermission().then(p => { if (p === 'granted') { sound('coin'); N.notify('Corthon', 'Hatırlatmalar hazır.'); } onboarding(); }),
  obDone: () => obFinish(),
};

// ---------- olay dinleyicileri ----------
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (!b || b.disabled) return;
  const fn = A[b.dataset.a]; if (!fn) return;
  e.preventDefault(); e.stopPropagation();
  unlockAudio();
  try { fn(b, e); } catch (err) { console.error(err); toast('Bir şeyler ters gitti: ' + esc(err.message), { type: 'warn' }); }
});
document.addEventListener('submit', e => {
  const f = e.target.closest('form[data-f]'); if (!f) return;
  e.preventDefault();
  if (f.dataset.f === 'dump') {
    const inp = $('#dumpIn'), v = inp.value.trim(); if (!v) return;
    S.inbox.push({ id: uid(), t: v, ts: Date.now() }); C.dayRec(today()).dump++; S.tot.dump++;
    C.save(); sound('step'); drawSheet(); setTimeout(() => $('#dumpIn')?.focus(), 30);
    const nb = C.checkBadges(); if (nb.length) showBadges(nb);
    rerender();
  }
  if (f.dataset.f === 'tiny') {
    const v = $('#tinyIn').value.trim(); if (!v) return;
    const t = S.tasks.find(x => x.id === f.dataset.id); (t.steps ||= []).unshift({ id: uid(), t: v });
    closeSheet(); afterChange(); sound('coin');
    toast(`Şimdi sadece şunu yap: <b>${esc(v)}</b>`, { type: 'ok', ic: 'layers', ms: 4500 });
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'edDateIn' && ui.ed) { edSync(); ui.ed.rep = 'once'; ui.ed.date = t.value || today(); drawSheet(); }
  if (t.id === 'edTime' && ui.ed) ui.ed.time = t.value;
  if (t.id === 'leadSel') { S.settings.lead = +t.value; afterChange(); }
  if (t.id === 'dsSel') { S.settings.dayStart = +t.value; afterChange(); }
  if (t.id === 'pname') { S.profile.name = t.value.trim(); C.save(); }
  if (t.id === 'restoreIn' && t.files[0]) {
    t.files[0].text().then(txt => {
      try { const d = JSON.parse(txt); if (d.v !== 2 || !Array.isArray(d.tasks)) throw new Error('x'); confirmBox('Yedeği yükle?', 'Bu telefondaki mevcut veriler yedektekilerle değiştirilecek.', 'Yükle', () => { C.replaceState(d); location.reload(); }); }
      catch (err) { toast('Bu dosya Corthon yedeği değil', { type: 'warn' }); }
    });
  }
});
document.addEventListener('input', e => {
  if (e.target.id === 'edTitle' && ui.ed && ui.ed.icAuto && !ui.ed.id) {
    const g = C.guessIcon(e.target.value);
    if (g !== ui.ed.ic) { ui.ed.ic = g; const eb = document.querySelector('.ed-title .tic'); if (eb) eb.innerHTML = icon(g, 24); }
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if ($('#cele').classList.contains('on')) celeNext(); else if (sheetOpen()) closeSheet(); }
  if (e.key === 'Enter' && e.target.id === 'edTitle') { e.preventDefault(); edSave(); }
});
$('#sheetWrap .scrim').addEventListener('click', closeSheet);
$('#fab').addEventListener('click', () => { unlockAudio(); sound('tap'); openEditor(null, ui.tab === 'plan' ? ui.planDay : today()); });

// alt pencereyi aşağı çekip kapatma
(() => {
  const sh = $('#sheet'); let y0 = null, dy = 0;
  sh.addEventListener('touchstart', e => { if (sh.scrollTop > 0 || !e.target.closest('.grab, .sh-h, .dt-h')) { y0 = null; return; } y0 = e.touches[0].clientY; dy = 0; }, { passive: true });
  sh.addEventListener('touchmove', e => { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); sh.style.transform = `translateY(${dy}px)`; }, { passive: true });
  sh.addEventListener('touchend', () => { if (y0 == null) return; sh.style.transform = ''; if (dy > 90) closeSheet(); y0 = null; });
})();

// ---------- bildirimden gelen eylemler ----------
function handleAction(act, id, d) {
  const t = S.tasks.find(x => x.id === id); if (!t) return;
  const D = d || today();
  if (act === 'done' && !C.isDone(t, D)) doCheck(id, D, null);
  if (act === 'later') { const dd = new Date(Date.now() + 15 * 60e3); (S.later[D] ||= {})[id] = C.hm(dd); toast(`${C.hm(dd)}'de tekrar hatırlatırım`, { ic: 'alarm-clock' }); afterChange(); }
  if (act === 'open') { ui.tab = 'bugun'; render(); A.detail({ dataset: { id, d: D } }); }
}
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { const m = e.data || {}; if (m.type === 'notif-action') handleAction(m.action, m.taskId, m.d); });

// ---------- başlat ----------
async function boot() {
  C.load();
  if (!(await C.migrateOld()) && localStorage.getItem('corthon_v2')) C.save(true); // sürüm dönüşümlerini hemen yaz
  applyTheme();
  try { navigator.storage?.persist?.(); } catch (e) {}
  if (S.focus && !S.focus.paused && S.focus.endAt <= Date.now()) setTimeout(() => focusFinish(true), 600);
  else if (S.focus) { runTick(); if (!S.focus.paused) ambient(S.settings.ambient); }
  N.setOnFire(() => { if (document.visibilityState === 'visible') sound('bell'); });
  render();
  document.body.classList.add('ready');
  setTimeout(() => $('#splash')?.remove(), 600);
  if (!S.profile.onboarded) onboarding(0);
  else if (!S.profile.tour) setTimeout(runTour, 900);
  else { const sv = C.streakView(); if (!sv.alive && sv.lost) setTimeout(() => toast(`Tekrar hoş geldin. Önceki serin ${sv.lost} gündü. Bugün yeni bir başlangıç, tek iş yeter.`, { ic: 'sprout', ms: 5500 }), 800); }
  N.schedule();
  const qp = new URLSearchParams(location.search);
  if (qp.get('a')) { handleAction(qp.get('a'), qp.get('id'), qp.get('d')); history.replaceState(null, '', location.pathname); }
  if (qp.get('yeni')) { history.replaceState(null, '', location.pathname); openEditor(null); }
  if (qp.get('odak')) { history.replaceState(null, '', location.pathname); ui.tab = 'odak'; render(); }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  if (S.focus && !S.focus.paused && S.focus.endAt <= Date.now()) focusFinish(true);
  else if (!sheetOpen()) rerender();
  N.schedule();
});
setInterval(() => { if (today() !== lastDay && !sheetOpen()) { ui.planDay = null; render(); N.schedule(); } }, 60e3);
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ui.deferredInstall = e; });
addEventListener('appinstalled', () => { ui.deferredInstall = null; toast('Corthon ana ekranda', { type: 'ok', ic: 'smartphone' }); });

boot().catch(err => { console.error(err); document.getElementById('view').innerHTML = '<div class="card" style="margin:20px">Uygulama başlatılamadı: ' + esc(err.message) + '</div>'; });
