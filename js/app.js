// Corthon ana uygulama: çizim, olaylar, eylemler
import * as C from './core.js';
import { S, today, addDays, esc, uid } from './core.js';
import { ui, toast, openSheet, drawSheet, closeSheet, sheetOpen, confirmBox, celebrate, celeNext, applyTheme, I, fmtNum } from './ui.js';
import * as V from './views.js';
import { sound, buzz, confetti, rain, floatText, unlockAudio, ambient, stopAmbient } from './fx.js';
import * as N from './notify.js';

const $ = s => document.querySelector(s);
const view = () => $('#view');

// ---------- çizim ----------
let lastDay = null;
export function render() {
  lastDay = today();
  $('#top').innerHTML = V.vTop();
  $('#tabs').innerHTML = V.vTabs();
  const map = { bugun: V.vBugun, plan: V.vPlan, odak: V.vOdak, odul: V.vOdul, ben: V.vBen };
  const sc = window.scrollY;
  view().innerHTML = map[ui.tab]();
  view().dataset.tab = ui.tab;
  $('#fab').hidden = !(ui.tab === 'bugun' || ui.tab === 'plan');
  if (ui.keepScroll) window.scrollTo(0, sc);
  ui.keepScroll = false;
  if (ui.tab === 'plan') { const s = $('#dstrip .on'); s && s.scrollIntoView({ inline: 'center', block: 'nearest' }); }
  N.updateBadge();
}
const rerender = () => { ui.keepScroll = true; render(); };
function afterChange() { C.save(); N.schedule(); rerender(); }

// ---------- kutlamalar ----------
function showLevelUp(lv) {
  const u = C.unvan(lv), prev = C.unvan(lv - 1);
  const newTitle = u.ad !== prev.ad;
  const theme = C.TEMALAR.find(t => t.seviye === lv);
  celebrate(`<div class="lvup"><div class="burst"></div><div class="lvnum">${lv}</div><div class="cl">SEVİYE ATLADIN!</div>
    ${newTitle ? `<div class="newt">Yeni unvan: <b>${u.e} ${u.ad}</b></div>` : `<div class="newt">${u.e} ${u.ad}</div>`}
    ${theme ? `<div class="newt">🎨 Yeni tema açıldı: <b>${theme.ad}</b></div>` : ''}
    <p>Her seviye, kendine verdiğin bir sözün tutulması demek.</p>
    <button class="btn pri wide" data-a="celeOk">Devam 🚀</button></div>`, () => { sound('level'); buzz([40, 40, 80, 40, 160]); rain(150); });
}
function showBadges(list) {
  for (const b of list) celebrate(`<div class="bdg"><div class="bico">${b.e}</div><div class="cl">YENİ ROZET</div><h2>${b.ad}</h2><p>${b.ac}</p><div class="rew">+20 XP · +10 ✦</div><button class="btn pri wide" data-a="celeOk">Harika!</button></div>`, () => { sound('badge'); buzz([30, 30, 60]); confetti(innerWidth / 2, innerHeight / 2.4, 70, 1.3); });
}
function postReward(res, x, y) {
  if (res?.lvUp) showLevelUp(res.lvUp);
  const nb = C.checkBadges();
  if (nb.length) showBadges(nb);
}

// ---------- tamamlama ----------
function doCheck(id, D, btn) {
  const t = S.tasks.find(x => x.id === id); if (!t) return;
  unlockAudio();
  if (C.isDone(t, D)) {
    C.uncompleteTask(t, D); sound('undo'); buzz(15);
    toast('Geri alındı.'); afterChange(); return;
  }
  const qBefore = C.questsFor(D).filter(q => q.ok).length;
  const r = C.completeTask(t, D);
  if (!r) return;
  const rect = btn?.getBoundingClientRect?.() || { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
  const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
  const card = btn?.closest?.('.task');
  if (card) card.classList.add('popdone');
  sound(r.crit ? 'crit' : 'check', r.combo); buzz(r.crit ? [20, 30, 20, 30, 60] : [18, 20, 30]);
  confetti(cx, cy, r.crit ? 70 : 28 + r.combo * 6, r.crit ? 1.3 : 0.9);
  floatText(cx, cy - 10, `+${r.xp} XP`);
  setTimeout(() => floatText(cx + 30, cy + 8, `+${r.coins} ✦`, 'coin'), 160);
  if (r.crit) setTimeout(() => floatText(cx, cy - 46, 'ŞANSLI! ×2', 'crit'), 120);
  const msgs = [];
  if (r.combo >= 2) msgs.push(`🔗 ${r.combo}'li seri · ×${r.mult.toFixed(2).replace(/\.?0+$/, '')} XP`);
  if (r.streak?.type === 'freeze') msgs.push(`🛡️ Kalkan serini korudu! ${r.streak.cur}. gün`);
  else if (r.streak?.type === 'comeback') msgs.push(`🦸 Hoş geldin! Geri dönmek en zor adımdı.`);
  else if (r.streak && r.streak.cur > 1) msgs.push(`🔥 ${r.streak.cur} günlük seri!`);
  if (r.streak?.freezeEarned) msgs.push('🛡️ Yeni seri kalkanı kazandın!');
  const p = C.dayProgress(D);
  if (r.perfect) { setTimeout(() => { rain(180); sound('level'); }, 400); msgs.push('🌈 Kusursuz gün! Listedeki her şey bitti.'); }
  else if (p.total && p.done === Math.ceil(p.total / 2) && p.total >= 4) msgs.push('⚡ Yarıyı geçtin!');
  const qAfter = C.questsFor(D).filter(q => q.ok).length;
  if (qAfter > qBefore) msgs.push('🎯 Günlük görev hazır, ödülünü al!');
  toast(msgs.length ? msgs.join('<br>') : pickPraise(), { type: 'ok', undo: () => { C.uncompleteTask(t, D); sound('undo'); afterChange(); } });
  setTimeout(() => { postReward(r); afterChange(); }, card ? 420 : 0);
}
const PRAISE = ['Harika! ✨', 'Bir tane daha bitti! 💪', 'Süpersin! 🙌', 'Akıyorsun! 🌊', 'İşte bu! 🔥', 'Tik! Ne güzel his. ✅', 'Devam! 🚀', 'Kendinle gurur duy. 💙'];
const pickPraise = () => PRAISE[Math.floor(Math.random() * PRAISE.length)];

// ---------- "Şimdi ne yapayım?" ----------
function pickNext() {
  const D = today(), en = S.day[D]?.energy || 2;
  const now = new Date(), nowM = now.getHours() * 60 + now.getMinutes();
  const c = C.tasksOn(D).filter(t => !C.isDone(t, D) && !C.isSkipped(t, D) && !ui.pickSkip.has(t.id));
  if (!c.length) return { t: null };
  const sc = c.map(t => {
    let s = Math.random() * 0.8; const why = [];
    const tm = C.timeOf(t, D);
    if (tm) { const m = +tm.slice(0, 2) * 60 + +tm.slice(3); if (m <= nowM) { s += 4; why.push('⏰ Saati geldi'); } else if (m - nowM <= 45) { s += 2.5; why.push('🔜 Yaklaşıyor'); } else s -= 1; }
    if (C.overdueFrom(t, D)) { s += 2; why.push('📌 Bekliyordu'); }
    if (t.star) { s += 2; why.push('★ Önemli'); }
    if (t.en <= en) s += 1.5; else { s -= 2.5; }
    if (en === 1 && (t.dur || 15) <= 15) { s += 2; why.push('🪫 Kısa ve kolay'); }
    if (en === 3 && t.en === 3) { s += 1.5; why.push('⚡ Enerjin buna yeter'); }
    if ((t.dur || 15) <= 5) { s += 0.8; if (!why.length) why.push('⚡ 5 dakikalık iş'); }
    if (!why.length) why.push('👍 İyi bir başlangıç');
    return { t, s, why };
  }).sort((a, b) => b.s - a.s);
  return sc[0];
}
function showPick() { const p = pickNext(); ui.pickId = p.t?.id; openSheet(() => V.shPick(p.t, p.why || [])); sound('soft'); }

// ---------- odak ----------
let fTick = null;
function focusStart(taskId, dur) {
  unlockAudio();
  S.focus = { taskId: taskId || '', dur, endAt: Date.now() + dur * 60e3, paused: false, left: 0, mode: 'odak', start: Date.now() };
  C.save(true);
  ambient(S.settings.ambient);
  sound('soft'); buzz(30);
  ui.tab = 'odak'; closeSheet(); render(); runTick();
  // kilit ekranında da biteceğini bilmesi için arka plan bildirimi zamanla
  N.schedule();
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
  const used = full ? f.dur : Math.floor(((f.paused ? (f.dur * 60e3 - f.left) : (Date.now() - (f.endAt - f.dur * 60e3)))) / 60e3);
  S.focus = null;
  if (used < 1 && !full) { C.save(); render(); toast('Odak kapatıldı.'); return; }
  const r = C.dayRec(D);
  r.focusMin += used; S.tot.focusMin += used;
  if (full || used >= 5) { r.focusN++; S.tot.focusN++; }
  const xp = Math.max(full ? 5 : 2, used), coins = Math.max(1, Math.round(used / 5));
  S.coins += coins;
  const lv = C.addXp(xp, D);
  C.touchStreak(D);
  C.save(true);
  const t = S.tasks.find(x => x.id === f.taskId);
  if (document.visibilityState !== 'visible') N.notify('⏳ Odak süresi bitti', `${used} dakika odaklandın. +${xp} XP kazandın!`, { tag: 'focus' });
  sound('bell'); buzz([200, 100, 200]);
  celebrate(`<div class="bdg"><div class="bico">${full ? '🎉' : '🌿'}</div><div class="cl">${full ? 'ODAK TAMAMLANDI' : 'GÜZEL ÇABA'}</div><h2>${used} dakika</h2>
    <p>${full ? 'Dikkatin dağılmadan bitirdin. Bu bir kas, her seferinde güçleniyor.' : 'Erken bitirdin ama her dakika sayılır.'}</p><div class="rew">+${xp} XP · +${coins} ✦</div>
    ${t && !C.isDone(t, D) ? `<button class="btn pri wide" data-a="celeDone" data-id="${t.id}">✓ “${esc(t.title)}” bitti</button>` : ''}
    <div class="row2"><button class="btn ghost" data-a="celeBreak">☕ 5 dk mola</button><button class="btn ${t && !C.isDone(t, D) ? 'ghost' : 'pri'}" data-a="celeOk">Tamam</button></div></div>`, () => confetti(innerWidth / 2, innerHeight / 2.6, 60, 1.1));
  if (lv) showLevelUp(lv);
  const nb = C.checkBadges(); if (nb.length) showBadges(nb);
  render();
}
function breakStart() {
  S.focus = { taskId: '', dur: 5, endAt: Date.now() + 5 * 60e3, paused: false, left: 0, mode: 'mola' };
  C.save(true); ui.tab = 'odak'; render(); runTick();
}

// ---------- düzenleyici ----------
function edFrom(t, presetDate) {
  const D = today();
  if (!t) return { id: null, title: '', emoji: '✅', emojiAuto: true, cat: 'diger', time: '', dur: 15, en: 2, star: false, rep: 'once', date: presetDate || D, days: [], steps: [], note: '', remind: true };
  const r = t.repeat || { t: 'once', date: D };
  return { id: t.id, title: t.title, emoji: t.emoji || '✅', cat: t.cat, time: t.time || '', dur: t.dur || 15, en: t.en || 2, star: !!t.star, rep: r.t, date: r.date || D, days: [...(r.days || [])], steps: (t.steps || []).map(s => ({ ...s })), note: t.note || '', remind: t.remind !== false };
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
  if (!e.title.trim()) { toast('Önce bir başlık yaz 🙂', { type: 'warn' }); $('#edTitle')?.focus(); return; }
  if (e.rep === 'days' && !e.days.length) { toast('En az bir gün seç.', { type: 'warn' }); return; }
  const rep = e.rep === 'once' ? { t: 'once', date: e.date } : e.rep === 'days' ? { t: 'days', days: e.days.slice().sort() } : { t: e.rep };
  const data = { title: e.title.trim(), emoji: e.emoji, cat: e.cat, time: e.time, dur: e.dur, en: e.en, star: e.star, repeat: rep, steps: e.steps.filter(s => s.t.trim()).map(s => ({ id: s.id || uid(), t: s.t.trim() })), note: e.note.trim(), remind: e.remind };
  if (e.id) {
    const t = S.tasks.find(x => x.id === e.id);
    Object.assign(t, data);
    if (rep.t === 'once' && t.doneAt && t.doneAt !== rep.date) delete t.doneAt;
    toast('Kaydedildi ✓');
  } else {
    S.tasks.push({ id: uid(), since: D, ...data });
    if ((rep.t === 'once' && rep.date > D) || (rep.t !== 'once')) { if (rep.t === 'once' && rep.date > D) C.dayRec(D).plan++; }
    sound('step'); buzz(15);
    toast(rep.t === 'once' && rep.date > D ? '🗓️ Planlandı. Yarınki sen teşekkür eder!' : '✨ Eklendi');
  }
  closeSheet(); afterChange();
  const nb = C.checkBadges(); if (nb.length) showBadges(nb);
}

// ---------- tanıtım (onboarding) ----------
let ob = { step: 0, picks: new Set([0, 1, 7]), name: '' };
function onboarding(stepOverride) {
  if (stepOverride != null) ob.step = stepOverride;
  const el = $('#onb');
  el.classList.add('on');
  const dots = `<div class="obdots">${[0, 1, 2, 3].map(i => `<i class="${i === ob.step ? 'on' : ''}"></i>`).join('')}</div>`;
  let html = '';
  if (ob.step === 0) html = `<div class="ob-logo"><img src="icons/icon-512.png" alt=""></div><h1>Corthon</h1><p class="lead">Gününü küçük zaferlere çevir.</p>
    <p>Yapılacak listesi değil; her tikin seni ileri taşıdığı bir oyun. Bitirdikçe XP, seviye ve ödül kazanırsın.</p>
    <input id="obName" placeholder="Sana nasıl seslenelim?" maxlength="24" value="${esc(ob.name || S.profile.name)}">
    <button class="btn pri wide big" data-a="obNext">Başlayalım ✨</button>`;
  else if (ob.step === 1) html = S.profile.migrated && S.tasks.length ? `<div class="ob-ico">📦</div><h2>Eski verilerin taşındı</h2><p><b>${S.tasks.length}</b> görevin ve <b>${fmtNum(S.xp)} XP</b>'n yeni sürüme aktarıldı. Eski ceza sistemi kaldırıldı; artık sadece kazanıyorsun.</p><button class="btn pri wide big" data-a="obNext">Süper, devam</button>`
    : `<div class="ob-ico">🌱</div><h2>Küçük başla</h2><p>Her gün tekrar edecek 2-3 kolay alışkanlık seç. Sonra istediğin kadar ekleyebilirsin.</p>
    <div class="obpick">${C.SABLON.map((s, i) => `<button class="${ob.picks.has(i) ? 'on' : ''}" data-a="obPick" data-i="${i}">${s.e} ${s.t}</button>`).join('')}</div>
    <button class="btn pri wide big" data-a="obNext">${ob.picks.size ? ob.picks.size + ' alışkanlıkla devam' : 'Şimdilik boş başla'}</button>`;
  else if (ob.step === 2) html = `<div class="ob-ico">🎮</div><h2>Nasıl çalışır?</h2>
    <div class="obrules">
      <div><span>✅</span><p><b>Tamamla, kazan.</b> Her tik XP ve ✦ kıvılcım getirir. Art arda yaparsan çarpan büyür, bazen şans eseri ×2 gelir.</p></div>
      <div><span>🔥</span><p><b>Günde 1 iş yeter.</b> Seri böyle sürer. Kaçırırsan 🛡️ kalkan seni korur.</p></div>
      <div><span>🎁</span><p><b>Ödülünü kendin seç.</b> Kıvılcımlarla mağazadan kendine söz verdiğin ödülleri al.</p></div>
      <div><span>✨</span><p><b>Takıldın mı?</b> "Şimdi ne yapayım?"a bas; ya da işi küçük adımlara böl. Ceza yok.</p></div>
    </div><button class="btn pri wide big" data-a="obNext">Anladım</button>`;
  else html = `<div class="ob-ico">🔔</div><h2>Son bir şey</h2><p>Görev saatin geldiğinde hatırlatayım mı?</p>
    ${N.isIOS() && !N.isStandalone() ? '<p class="hint">iPhone\'da hatırlatmalar için önce uygulamayı <b>ana ekrana eklemelisin</b>.</p><button class="btn ghost wide" data-a="install">📲 Nasıl eklenir?</button>' : `<button class="btn ghost wide" data-a="obNotif">${S.settings.notif ? '✓ Hatırlatmalar açık' : '🔔 Hatırlatmalara izin ver'}</button>`}
    ${!N.isStandalone() && !N.isIOS() ? '<button class="btn ghost wide" data-a="install">📲 Ana ekrana ekle</button>' : ''}
    <button class="btn pri wide big" data-a="obDone">Hadi başlayalım! 🚀</button>`;
  el.innerHTML = `<div class="ob-card">${dots}${html}${ob.step < 3 ? `<button class="obskip" data-a="obDone">Atla</button>` : ''}</div>`;
}
function obFinish() {
  const nm = $('#obName'); if (nm) S.profile.name = nm.value.trim();
  if (!S.profile.onboarded) {
    if (!(S.profile.migrated && S.tasks.length)) for (const i of ob.picks) addTemplate(i, true);
    S.profile.onboarded = true;
    S.coins += 20; C.addXp(20);
    C.save(true);
    $('#onb').classList.remove('on');
    render();
    setTimeout(() => { rain(140); sound('level'); toast('🎉 Hoş geldin! İlk hediye: +20 XP ve 20 ✦', { type: 'ok', ms: 4000 }); }, 300);
  } else { C.save(true); $('#onb').classList.remove('on'); render(); }
}
function addTemplate(i, silent) {
  const s = C.SABLON[i]; if (!s) return;
  if (S.tasks.some(t => !t.archived && t.title === s.t)) { if (!silent) toast('Bu zaten listende.'); return; }
  S.tasks.push({ id: uid(), title: s.t, emoji: s.e, cat: s.cat, time: s.time, dur: s.dur, en: s.en, star: false, repeat: { t: 'daily' }, since: today(), steps: [], note: '', remind: true });
  if (!silent) { sound('step'); toast(`${s.e} Her güne eklendi`); }
}

// ---------- sandık ----------
function openChest(kind) {
  const D = today();
  if (kind === 'week') { const wc = C.weekChest(); if (!wc.ready) return; S.chest[wc.ws] = true; }
  else { const q = (S.quests[D] ||= { claimed: {}, bonus: false }); if (q.bonus) return; q.bonus = true; }
  const res = C.rollChest(kind);
  C.save(true);
  celebrate(`<div class="chest" data-k="${kind}"><div class="cbox" id="cbox">${kind === 'week' ? '🧰' : '🎁'}</div><div class="cl">${kind === 'week' ? 'HAFTALIK SANDIK' : 'BONUS KUTU'}</div><p id="chint">Açmak için dokun</p>
    <div class="cres" id="cres" hidden>${res.jackpot ? '<div class="jp">💎 BÜYÜK İKRAMİYE! ×3</div>' : ''}<div class="rew big">+${res.xp} XP</div><div class="rew big coin">+${res.coins} ✦</div>${res.freeze ? '<div class="rew">🛡️ +1 seri kalkanı</div>' : ''}<button class="btn pri wide" data-a="celeOk">Topla!</button></div></div>`, () => {
    const b = $('#cbox'); sound('tap');
    b.onclick = () => {
      if (b.classList.contains('open')) return;
      b.classList.add('shake'); sound('chest'); buzz([30, 30, 30, 30, 120]);
      setTimeout(() => {
        b.classList.remove('shake'); b.classList.add('open'); b.textContent = res.jackpot ? '💎' : '✨';
        $('#chint').hidden = true; $('#cres').hidden = false;
        const lv = C.applyChest(res); confetti(innerWidth / 2, innerHeight / 2.6, res.jackpot ? 160 : 90, 1.4); if (res.jackpot) rain(200);
        if (lv) showLevelUp(lv);
        const nb = C.checkBadges(); if (nb.length) showBadges(nb);
        render();
      }, 700);
    };
  });
}

// ---------- eylemler ----------
const A = {
  tab: (b) => { ui.tab = b.dataset.t; if (ui.tab === 'plan' && !ui.planDay) ui.planDay = today(); window.scrollTo(0, 0); render(); sound('tap'); },
  sheetClose: () => closeSheet(),
  confirmOk: () => { const cb = ui.confirmCb; ui.confirmCb = null; closeSheet(); cb && cb(); },
  celeOk: () => celeNext(),
  celeDone: (b) => { celeNext(); doCheck(b.dataset.id, today()); },
  celeBreak: () => { celeNext(); breakStart(); },
  check: (b, e) => { if (b.closest('.task')?.classList.contains('popdone')) return; if (b.dataset.close) closeSheet(); doCheck(b.dataset.id, b.dataset.d, b.dataset.close ? null : b); },
  detail: (b) => { const t = S.tasks.find(x => x.id === b.dataset.id); if (t) { ui.detail = { id: t.id, d: b.dataset.d }; openSheet(() => { const tt = S.tasks.find(x => x.id === ui.detail.id); return tt ? V.shDetail(tt, ui.detail.d) : ''; }); } },
  step: (b) => {
    const t = S.tasks.find(x => x.id === b.dataset.id); if (!t) return;
    const D = b.dataset.d; const r = C.toggleStep(t, b.dataset.s, D);
    if (r.on) {
      sound('step'); buzz(12); const rc = b.getBoundingClientRect(); floatText(rc.left + 40, rc.top, '+3 XP'); confetti(rc.left + 20, rc.top + rc.height / 2, 10, 0.5);
      if (r.lvUp) showLevelUp(r.lvUp);
    } else sound('undo');
    if (sheetOpen()) drawSheet(); rerender();
    if (r.all && !C.isDone(t, D) && D <= today()) setTimeout(() => doCheck(t.id, D, null), 700);
  },
  energy: (b) => {
    const D = today(), r = C.dayRec(D), v = +b.dataset.v, first = !r.energy;
    r.energy = v; C.save();
    if (first) { C.addXp(5); toast(`${C.ENERJI[v - 1].e} Not ettim. Sana uygun işleri öne çıkaracağım. +5 XP`, { type: 'ok' }); sound('coin'); }
    rerender();
  },
  nextPick: () => showPick(),
  pickAnother: (b) => { ui.pickSkip.add(b.dataset.id); showPick(); },
  pickReset: () => { ui.pickSkip.clear(); showPick(); },
  newTask: (b) => openEditor(null, b.dataset.d),
  edit: (b) => { const t = S.tasks.find(x => x.id === b.dataset.id); if (t) openEditor(t); },
  stuck: (b) => { const t = S.tasks.find(x => x.id === b.dataset.id); if (!t) return; ui.tinyFor = null; openSheet(() => V.shStuck(t, b.dataset.d || today())); },
  stuckTiny: (b) => { ui.tinyFor = b.dataset.id; drawSheet(); setTimeout(() => $('#tinyIn')?.focus(), 50); },
  stuck2: (b) => { S.tot.skips++; focusStart(b.dataset.id, 2); toast('⏱️ Sadece 2 dakika. Hadi!'); },
  later: (b) => {
    const t = S.tasks.find(x => x.id === b.dataset.id), D = b.dataset.d, v = b.dataset.v; if (!t) return;
    if (v === 'tmr') {
      if (t.repeat?.t === 'once') { t.repeat.date = addDays(D, 1); toast('🗓️ Yarına taşındı. Sorun yok.'); }
      else { (S.skip[D] ||= {})[t.id] = 'yarın'; toast('💤 Bugünlük geçildi, yarın yine burada.'); }
    } else {
      const d = new Date(); let m = d.getHours() * 60 + d.getMinutes();
      if (v === 'eve') m = Math.max(m + 15, 19 * 60); else m += +v;
      if (m >= 24 * 60) m = 23 * 60 + 59;
      const hhmm = String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
      (S.later[D] ||= {})[t.id] = hhmm; toast(`⏰ ${hhmm}'e alındı. O zaman hatırlatırım.`);
    }
    S.tot.skips++; closeSheet(); afterChange();
  },
  skipToday: (b) => { const D = b.dataset.d; (S.skip[D] ||= {})[b.dataset.id] = 'atla'; S.tot.skips++; closeSheet(); sound('soft'); toast('💤 Tamam, bugün değil. Kendine iyi bak.', { undo: () => { delete S.skip[D][b.dataset.id]; afterChange(); } }); afterChange(); },
  unskip: (b) => { delete S.skip[b.dataset.d]?.[b.dataset.id]; closeSheet(); afterChange(); },
  toggleDone: () => { ui.showDone = !ui.showDone; rerender(); },
  toggleSkip: () => { ui.showSkip = !ui.showSkip; rerender(); },
  planDay: (b) => { ui.planDay = b.dataset.d; rerender(); sound('tap'); },
  templates: () => openSheet(V.shTemplates),
  addTpl: (b) => { addTemplate(+b.dataset.i); C.save(); if (sheetOpen()) drawSheet(); afterChange(); },
  inbox: () => openSheet(V.shInbox),
  dumpDel: (b) => { S.inbox = S.inbox.filter(n => n.id !== b.dataset.id); sound('step'); C.save(); drawSheet(); rerender(); },
  dumpToTask: (b) => { const n = S.inbox.find(x => x.id === b.dataset.id); if (!n) return; S.inbox = S.inbox.filter(x => x !== n); C.save(); ui.ed = edFrom(null); ui.ed.title = n.t; ui.ed.emoji = C.guessEmoji(n.t); openSheet(V.shEditor); },
  streakInfo: () => openSheet(V.shStreak),
  claim: (b) => {
    const r = C.claimQuest(today(), b.dataset.q); if (!r) return;
    sound('coin'); buzz([20, 30, 40]); const rc = b.getBoundingClientRect(); confetti(rc.left + rc.width / 2, rc.top, 50, 1); floatText(rc.left, rc.top - 10, `+${r.q.xp} XP`);
    toast(`${r.q.e} Görev ödülü: +${r.q.xp} XP · +${r.q.c} ✦`, { type: 'ok' });
    if (r.all) setTimeout(() => toast('🎁 Üç görev de tamam! Bonus kutun hazır.', { type: 'ok', ms: 3500 }), 800);
    postReward(r); rerender();
  },
  openChest: (b) => openChest(b.dataset.k),
  redeem: (b) => {
    const r = S.rewards.find(x => x.id === b.dataset.id); if (!r || S.coins < r.cost) return;
    confirmBox(`${r.e} ${esc(r.t)}`, `${r.cost} ✦ harcanacak. Bu ödülü şimdi alıyor musun?`, 'Evet, hak ettim!', () => {
      S.coins -= r.cost; S.redeemed.push({ id: r.id, t: r.t, e: r.e, cost: r.cost, ts: Date.now() }); S.tot.redeemed++; C.save(true);
      sound('chest'); rain(120); buzz([40, 40, 80]);
      celebrate(`<div class="bdg"><div class="bico">${r.e}</div><div class="cl">ÖDÜL ZAMANI</div><h2>${esc(r.t)}</h2><p>Bunu kazandın. Suçluluk duymadan, tadını çıkararak yap. 💙</p><button class="btn pri wide" data-a="celeOk">Keyfini çıkar!</button></div>`);
      const nb = C.checkBadges(); if (nb.length) showBadges(nb);
      render();
    });
  },
  rewardNew: () => { ui.rw = { e: '🎁', t: '', cost: 80 }; openSheet(() => V.shReward(ui.rw)); },
  rewardEdit: (b) => { const r = S.rewards.find(x => x.id === b.dataset.id); ui.rw = { ...r }; openSheet(() => V.shReward(ui.rw)); },
  rwCost: (b) => { ui.rw.t = $('#rwT').value; ui.rw.e = $('#rwE').value; ui.rw.cost = +b.dataset.v; drawSheet(); },
  rwSave: () => {
    const t = $('#rwT').value.trim(), e = $('#rwE').value.trim() || '🎁'; if (!t) { toast('Ödülün adını yaz.', { type: 'warn' }); return; }
    if (ui.rw.id) Object.assign(S.rewards.find(x => x.id === ui.rw.id), { t, e, cost: ui.rw.cost });
    else S.rewards.push({ id: uid(), t, e, cost: ui.rw.cost });
    closeSheet(); afterChange(); toast('🎁 Mağazaya eklendi');
  },
  rwDel: (b) => { S.rewards = S.rewards.filter(x => x.id !== b.dataset.id); closeSheet(); afterChange(); },
  theme: (b) => {
    const t = C.TEMALAR.find(x => x.id === b.dataset.id), lv = C.levelInfo(S.xp).lv;
    const own = S.themes.includes(t.id) || (t.seviye && lv >= t.seviye);
    if (own) { S.settings.theme = t.id; applyTheme(); sound('coin'); afterChange(); return; }
    if (t.seviye) { toast(`🔒 Seviye ${t.seviye}'te açılır.`); return; }
    if (S.coins < t.fiyat) { toast(`${t.fiyat - S.coins} ✦ daha lazım. Biraz daha görev! 💪`); return; }
    confirmBox(`🎨 ${t.ad} teması`, `${t.fiyat} ✦ karşılığında açılsın mı?`, 'Aç', () => { S.coins -= t.fiyat; S.themes.push(t.id); S.settings.theme = t.id; applyTheme(); sound('chest'); confetti(innerWidth / 2, innerHeight / 2, 80, 1.2); afterChange(); });
  },
  badgeInfo: (b) => { const x = C.BADGES.find(y => y.id === b.dataset.id); const on = S.badges[x.id]; toast(`${on ? x.e : '🔒'} <b>${x.ad}</b><br>${x.ac}${on ? ' · ' + new Date(on).toLocaleDateString('tr-TR') : ''}`); },
  ambient: (b) => { S.settings.ambient = b.dataset.v; C.save(); unlockAudio(); ambient(b.dataset.v); rerender(); },
  ambientPick: (b) => { S.settings.ambient = b.dataset.v; C.save(); rerender(); },
  fTask: (b) => { ui.focusTask = b.dataset.id; const t = S.tasks.find(x => x.id === ui.focusTask); if (t) ui.focusDur = [2, 5, 15, 25, 45, 60].reduce((a, v) => Math.abs(v - (t.dur || 25)) < Math.abs(a - (t.dur || 25)) ? v : a, 25); rerender(); },
  fDur: (b) => { ui.focusDur = +b.dataset.v; rerender(); },
  focusStart: () => focusStart(ui.focusTask, ui.focusDur),
  focusThis: (b) => { const t = S.tasks.find(x => x.id === b.dataset.id); focusStart(b.dataset.id, Math.min(45, Math.max(5, t?.dur || 25))); },
  focusPause: () => { const f = S.focus; if (!f) return; if (f.paused) { f.endAt = Date.now() + f.left; f.paused = false; ambient(S.settings.ambient); } else { f.left = f.endAt - Date.now(); f.paused = true; stopAmbient(); } C.save(true); sound('tap'); rerender(); },
  focusAdd: () => { const f = S.focus; if (!f) return; f.dur += 5; if (f.paused) f.left += 5 * 60e3; else f.endAt += 5 * 60e3; C.save(true); toast('+5 dakika'); rerender(); },
  focusStop: () => confirmBox('Odağı bitir?', 'Şu ana kadarki süre yine sayılacak.', 'Bitir', () => focusFinish(false)),
  set: (b) => {
    const k = b.dataset.k;
    if (k === 'notif') {
      if (!S.settings.notif) {
        if (!N.notifSupported()) { openSheet(V.shInstall); return; }
        N.askPermission().then(p => { if (p === 'granted') { toast('🔔 Hatırlatmalar açık', { type: 'ok' }); N.notify('Corthon', 'Harika! Görev saatin gelince böyle hatırlatacağım. ✨'); } else toast('İzin verilmedi. Tarayıcı ayarlarından açabilirsin.', { type: 'warn', ms: 4000 }); N.schedule(); rerender(); });
        return;
      }
      S.settings.notif = false;
    } else S.settings[k] = !S.settings[k];
    if (k === 'reduce') applyTheme();
    sound('tap'); afterChange();
  },
  testNotif: () => N.notify('🔔 Deneme', 'Bildirimler çalışıyor! Görev saatin gelince böyle göreceksin.', { tag: 'test' }).then(ok => toast(ok ? 'Gönderildi. Ekranın üstüne bak.' : 'Gönderilemedi. İzinleri kontrol et.', { type: ok ? 'ok' : 'warn' })),
  ics: async () => { const { text, count } = N.buildIcs(); if (!count) { toast('Saati olan görev yok. Önce görevlerine saat ekle.', { type: 'warn' }); return; } const r = await N.shareFile('corthon-gorevler.ics', text, 'text/calendar'); if (r !== 'cancel') toast(`📅 ${count} görev hazır. Açılan dosyayı takvimine ekle.`, { ms: 4500 }); },
  install: () => openSheet(V.shInstall),
  installNow: async () => { const p = ui.deferredInstall; if (!p) return; p.prompt(); const r = await p.userChoice; ui.deferredInstall = null; closeSheet(); if (r.outcome === 'accepted') { toast('📲 Yüklendi!', { type: 'ok' }); confetti(); } },
  backup: async () => { const r = await N.shareFile('corthon-yedek-' + today() + '.json', JSON.stringify(S), 'application/json'); if (r !== 'cancel') toast('💾 Yedek hazır'); },
  tour: () => onboarding(2),
  reset: () => confirmBox('Her şeyi sıfırla?', 'Tüm görevler, XP, rozetler ve geçmiş silinecek. Bu geri alınamaz. Önce yedek almanı öneririm.', 'Evet, sil', () => { C.resetAll(); location.reload(); }, true),
  // düzenleyici
  edEmojiOpen: () => { edSync(); ui.ed.emojiOpen = !ui.ed.emojiOpen; drawSheet(); },
  edEmoji: (b) => { edSync(); ui.ed.emoji = b.dataset.v; ui.ed.emojiAuto = false; ui.ed.emojiOpen = false; drawSheet(); },
  edDate: (b) => { edSync(); ui.ed.rep = 'once'; ui.ed.date = b.dataset.v; drawSheet(); },
  edRep: (b) => { edSync(); ui.ed.rep = b.dataset.v; if (b.dataset.v === 'days' && !ui.ed.days.length) ui.ed.days = [C.wd(today())]; drawSheet(); },
  edDay: (b) => { edSync(); const v = +b.dataset.v, d = ui.ed.days; const i = d.indexOf(v); i >= 0 ? d.splice(i, 1) : d.push(v); drawSheet(); },
  edNoTime: () => { edSync(); ui.ed.time = ''; drawSheet(); },
  edRemind: () => { edSync(); ui.ed.remind = !ui.ed.remind; drawSheet(); },
  edDur: (b) => { edSync(); ui.ed.dur = +b.dataset.v; drawSheet(); },
  edEn: (b) => { edSync(); ui.ed.en = +b.dataset.v; drawSheet(); },
  edCat: (b) => { edSync(); ui.ed.cat = b.dataset.v; drawSheet(); },
  edStar: () => { edSync(); ui.ed.star = !ui.ed.star; drawSheet(); },
  edStepAdd: () => { edSync(); ui.ed.steps.push({ id: uid(), t: '' }); drawSheet(); const l = document.querySelectorAll('[data-step]'); l[l.length - 1]?.focus(); },
  edStepDel: (b) => { edSync(); ui.ed.steps.splice(+b.dataset.i, 1); drawSheet(); },
  edSave: () => edSave(),
  edDelete: () => {
    const id = ui.ed.id, t = S.tasks.find(x => x.id === id);
    confirmBox('Görevi sil?', `“${esc(t.title)}” silinecek. Kazandığın XP'ler sende kalır.`, 'Sil', () => { t.archived = true; afterChange(); toast('Silindi', { undo: () => { t.archived = false; afterChange(); } }); }, true);
  },
  // tanıtım
  obNext: () => { const nm = $('#obName'); if (nm) { ob.name = nm.value.trim(); S.profile.name = ob.name; } ob.step++; sound('tap'); onboarding(); },
  obPick: (b) => { const i = +b.dataset.i; ob.picks.has(i) ? ob.picks.delete(i) : ob.picks.add(i); sound('tap'); onboarding(); },
  obNotif: () => N.askPermission().then(p => { if (p === 'granted') { sound('coin'); N.notify('Corthon', 'Hatırlatmalar hazır! ✨'); } onboarding(); }),
  obDone: () => obFinish(),
};

// ---------- olay dinleyicileri ----------
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (!b || b.disabled) return;
  if (b.tagName === 'SELECT') return;
  const fn = A[b.dataset.a];
  if (!fn) return;
  e.preventDefault(); e.stopPropagation();
  unlockAudio();
  try { fn(b, e); } catch (err) { console.error(err); toast('Bir şeyler ters gitti: ' + esc(err.message), { type: 'warn' }); }
});
document.addEventListener('submit', e => {
  const f = e.target.closest('form[data-f]'); if (!f) return;
  e.preventDefault();
  if (f.dataset.f === 'quick') {
    const inp = $('#quickIn'), v = inp.value.trim(); if (!v) { openEditor(null); return; }
    const q = C.parseQuick(v); if (!q.title) return;
    const D = today();
    S.tasks.push({ id: uid(), title: q.title, emoji: C.guessEmoji(q.title), cat: 'diger', time: q.time, dur: 15, en: 2, star: q.star, repeat: q.rep || { t: 'once', date: q.date }, since: D, steps: [], note: '', remind: true });
    if (!q.rep && q.date > D) C.dayRec(D).plan++;
    inp.value = ''; sound('step'); buzz(12);
    toast(`✨ Eklendi${q.time ? ' · ' + q.time : ''}${q.date > D ? ' · yarın' : ''}${q.rep ? ' · ' + C.repeatText(q.rep) : ''}`);
    afterChange(); setTimeout(() => $('#quickIn')?.blur(), 0);
  }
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
    toast(`🪜 Harika. Şimdi sadece şunu yap: <b>${esc(v)}</b>`, { type: 'ok', ms: 4500 });
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'edDateIn' && ui.ed) { edSync(); ui.ed.rep = 'once'; ui.ed.date = t.value || today(); drawSheet(); }
  if (t.id === 'edTime' && ui.ed) { ui.ed.time = t.value; }
  if (t.id === 'leadSel') { S.settings.lead = +t.value; afterChange(); }
  if (t.id === 'dsSel') { S.settings.dayStart = +t.value; afterChange(); }
  if (t.id === 'pname') { S.profile.name = t.value.trim(); C.save(); $('#top').innerHTML = V.vTop(); }
  if (t.id === 'restoreIn' && t.files[0]) {
    t.files[0].text().then(txt => {
      try { const d = JSON.parse(txt); if (d.v !== 2 || !Array.isArray(d.tasks)) throw new Error('Geçersiz dosya'); confirmBox('Yedeği yükle?', 'Bu telefondaki mevcut veriler yedektekilerle değiştirilecek.', 'Yükle', () => { C.replaceState(d); location.reload(); }); }
      catch (err) { toast('Bu dosya Corthon yedeği değil.', { type: 'warn' }); }
    });
  }
});
document.addEventListener('input', e => {
  if (e.target.id === 'edTitle' && ui.ed && ui.ed.emojiAuto !== false && !ui.ed.id) {
    const g = C.guessEmoji(e.target.value); if (g !== ui.ed.emoji) { ui.ed.emoji = g; const eb = document.querySelector('.embtn'); if (eb) eb.textContent = g; }
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (document.getElementById('cele').classList.contains('on')) celeNext(); else if (sheetOpen()) closeSheet(); }
  if (e.key === 'Enter' && e.target.id === 'edTitle') { e.preventDefault(); edSave(); }
});
$('#sheetWrap .scrim').addEventListener('click', closeSheet);
$('#fab').addEventListener('click', () => { unlockAudio(); sound('tap'); openEditor(null, ui.tab === 'plan' ? ui.planDay : today()); });

// alt pencereyi aşağı kaydırıp kapatma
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
  if (act === 'later') { const dd = new Date(Date.now() + 15 * 60e3); (S.later[D] ||= {})[id] = C.hm(dd); toast(`⏰ ${C.hm(dd)}'de tekrar hatırlatırım.`); afterChange(); }
  if (act === 'open') { ui.tab = 'bugun'; render(); A.detail({ dataset: { id, d: D } }); }
}
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { const m = e.data || {}; if (m.type === 'notif-action') handleAction(m.action, m.taskId, m.d); });

// ---------- başlat ----------
async function boot() {
  C.load();
  await C.migrateOld();
  applyTheme();
  try { navigator.storage?.persist?.(); } catch (e) {}
  if (S.focus && !S.focus.paused && S.focus.endAt <= Date.now()) setTimeout(() => focusFinish(true), 600);
  else if (S.focus) { runTick(); if (!S.focus.paused) ambient(S.settings.ambient); }
  N.setOnFire(() => { if (document.visibilityState === 'visible') sound('bell'); });
  render();
  document.body.classList.add('ready');
  setTimeout(() => $('#splash')?.remove(), 600);
  if (!S.profile.onboarded) onboarding(0);
  else {
    // geri dönüş karşılaması
    const sv = C.streakView();
    if (!sv.alive && sv.lost) setTimeout(() => toast(`👋 Tekrar hoş geldin! Önceki serin ${sv.lost} gündü. Bugün yeni bir başlangıç, tek iş yeter.`, { ms: 5500 }), 800);
  }
  N.schedule();
  const qp = new URLSearchParams(location.search);
  if (qp.get('a')) { handleAction(qp.get('a'), qp.get('id'), qp.get('d')); history.replaceState(null, '', location.pathname); }
  if (qp.get('yeni')) { history.replaceState(null, '', location.pathname); openEditor(null); }
  if (qp.get('odak')) { history.replaceState(null, '', location.pathname); ui.tab = 'odak'; render(); }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    if (S.focus && !S.focus.paused && S.focus.endAt <= Date.now()) focusFinish(true);
    else if (!sheetOpen()) rerender();
    N.schedule();
  }
});
setInterval(() => { if (today() !== lastDay && !sheetOpen()) { ui.planDay = null; render(); N.schedule(); } }, 60e3);
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ui.deferredInstall = e; });
addEventListener('appinstalled', () => { ui.deferredInstall = null; toast('📲 Corthon ana ekranda!', { type: 'ok' }); });

boot().catch(err => { console.error(err); document.getElementById('view').innerHTML = '<div class="card" style="margin:20px">Uygulama başlatılamadı: ' + esc(err.message) + '</div>'; });
