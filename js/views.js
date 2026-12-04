// Ekranlar (HTML üretir)
import {
  S, today, addDays, diffDays, wd, trDate, GUN, GUNK, AY, esc, CATS, catOf, ENERJI, TICONS, RICONS, SABLON, TEMALAR, BADGES,
  levelInfo, unvan, UNVAN, tasksOn, isDone, isSkipped, timeOf, overdueFrom, dayProgress, baseXp, stepDone, isRecurring,
  repeatText, streakView, canMark, questsFor, weekChest, weekStart, parseYmd, VERSION,
} from './core.js';
import { ui, icon, ring, fmtNum, isDark } from './ui.js';
import { AMBIENT } from './fx.js';
import { notifSupported, isStandalone, isIOS } from './notify.js';

const shortDate = D => { const d = parseYmd(D); return GUN[d.getDay()] + ', ' + d.getDate() + ' ' + AY[d.getMonth()]; };

// ---------- sayfa başlığı ----------
function head(title, sub, back) {
  const sv = streakView();
  const init = (S.profile.name || '?').trim().charAt(0).toLocaleUpperCase('tr-TR') || '?';
  return `<header class="ph">
    ${back ? `<button class="ib back" data-a="back" aria-label="Geri">${icon('chevron-left', 22)}</button>` : ''}
    <div class="ph-t">${sub ? `<small>${sub}</small>` : ''}<h1>${title}</h1></div>
    ${back ? '' : `<div class="ph-r">
      <button class="ib mode" data-a="modeToggle" aria-label="${isDark() ? 'Açık temaya geç' : 'Koyu temaya geç'}">${icon(isDark() ? 'sun' : 'moon', 19)}</button>
      <button class="chip-s ${sv.alive && !sv.risk ? 'hot' : ''}" data-a="streakInfo" aria-label="Seri">${icon('flame', 16)}<b>${sv.cur}</b></button>
      <button class="chip-s" data-a="tab" data-t="odul" aria-label="Kıvılcım">${icon('coins', 16)}<b>${fmtNum(S.coins)}</b></button>
      <button class="av" data-a="tab" data-t="ben" aria-label="Profil">${init}</button>
    </div>`}
  </header>`;
}

export function vTabs() {
  const T = [['bugun', 'Bugün', 'house'], ['plan', 'Plan', 'calendar-days'], ['odak', 'Odak', 'timer'], ['odul', 'Ödüller', 'trophy']];
  const qReady = questsFor(today()).some(q => q.ok && !q.claimed) || weekChest().ready;
  return T.map(([id, ad, ic]) => `<button class="tab ${ui.tab === id ? 'on' : ''}" data-a="tab" data-t="${id}">${icon(ic, 22)}<span>${ad}</span>${id === 'odul' && qReady ? '<i class="dot"></i>' : ''}${id === 'odak' && S.focus ? '<i class="dot"></i>' : ''}</button>`).join('');
}

// ---------- görev satırı ----------
export function taskCard(t, D) {
  const done = isDone(t, D), sk = isSkipped(t, D) && !done, tm = timeOf(t, D), c = catOf(t.cat);
  const steps = t.steps || [], sd = steps.filter(s => stepDone(t, s.id, D)).length;
  const od = overdueFrom(t, D), can = canMark(D) || isDone(t, D), moved = S.later[D]?.[t.id];
  const meta = [];
  if (tm) meta.push(`<span class="${moved ? 'mv' : ''}">${tm}</span>`);
  meta.push(`<span>${t.dur || 15} dk</span>`);
  if (steps.length) meta.push(`<span class="${sd === steps.length ? 'ok' : ''}">${icon('layers', 12)} ${sd}/${steps.length}</span>`);
  if (isRecurring(t)) meta.push(`<span>${icon('repeat', 12)}</span>`);
  if (od) meta.push(`<span class="warn">${diffDays(od, D) === 1 ? 'Dünden kaldı' : diffDays(od, D) + ' gündür bekliyor'}</span>`);
  if (sk) meta.push('<span>Bugün atlandı</span>');
  return `<div class="task ${done ? 'done' : ''} ${sk ? 'skipped' : ''}" style="--c:${c.renk}" data-a="detail" data-id="${t.id}" data-d="${D}">
    <button class="chk" data-a="check" data-id="${t.id}" data-d="${D}" ${can ? '' : 'disabled'} aria-label="${done ? 'Geri al' : 'Tamamla'}">${icon('check', 16)}</button>
    <span class="tic">${icon(t.ic, 18)}</span>
    <div class="tb"><div class="tt">${esc(t.title)}</div><div class="meta">${meta.join('<i>·</i>')}</div></div>
    ${t.star ? `<span class="tstar">${icon('star', 16)}</span>` : ''}
  </div>`;
}

function groupTasks(list, D) {
  const g = { kalan: [], sabah: [], ogle: [], aksam: [], zaman: [] };
  for (const t of list) {
    if (overdueFrom(t, D)) { g.kalan.push(t); continue; }
    const tm = timeOf(t, D);
    if (!tm) g.zaman.push(t);
    else { const h = +tm.slice(0, 2); (h >= 4 && h < 12 ? g.sabah : h >= 12 && h < 18 ? g.ogle : g.aksam).push(t); }
  }
  return [['Bekleyenler', g.kalan], ['Sabah', g.sabah], ['Öğleden sonra', g.ogle], ['Akşam', g.aksam], ['Gün içinde', g.zaman]].filter(x => x[1].length);
}
const greet = () => { const h = new Date().getHours(); return h >= 5 && h < 12 ? 'Günaydın' : h >= 12 && h < 17 ? 'İyi günler' : h >= 17 && h < 22 ? 'İyi akşamlar' : 'İyi geceler'; };

// ---------- BUGÜN ----------
export function vBugun() {
  const D = today(), all = tasksOn(D);
  const open = all.filter(t => !isDone(t, D) && !isSkipped(t, D));
  const done = all.filter(t => isDone(t, D));
  const skipped = all.filter(t => isSkipped(t, D) && !isDone(t, D));
  const pr = dayProgress(D), sv = streakView(), L = levelInfo(S.xp), u = unvan(L.lv);
  const qs = questsFor(D), wc = weekChest();
  let sline;
  if (sv.doneToday) sline = `${sv.cur} günlük seri, bugün de tamam.`;
  else if (sv.alive) sline = sv.frozen ? `Kalkan serini korudu. Bugün 1 iş yap, seri sürsün.` : `${sv.cur} günlük serin var. Bugün 1 iş yeter.`;
  else sline = sv.lost ? 'Yeni bir seri başlat. Tek iş yeter.' : 'İlk işini bitir, serin başlasın.';
  return `${head(S.profile.name ? `${greet()}, ${esc(S.profile.name)}` : 'Bugün', shortDate(D))}

  <section class="card prog">
    <div class="prog-top">
      <div><div class="big-n">${pr.done}<span>/${pr.total}</span></div><div class="mu sm">${pr.total ? (pr.done === pr.total ? 'Bugünün listesi bitti' : 'iş tamamlandı') : 'Bugün için iş yok'}</div></div>
      ${ring(pr.pct, 58, 6, `<b>${Math.round(pr.pct * 100)}%</b>`)}
    </div>
    <div class="segbar">${pr.total ? all.filter(t => !isSkipped(t, D) || isDone(t, D)).map(t => `<i class="${isDone(t, D) ? 'on' : ''}"></i>`).join('') : '<i></i>'}</div>
    <div class="prog-ft"><span>${icon('flame', 14)} ${sline}</span></div>
  </section>

  <button class="lvrow" data-a="tab" data-t="odul">
    <span class="lvic">${icon(u.ic, 16)}</span>
    <div class="lvb"><div class="lvl"><b>Seviye ${L.lv}</b> · ${u.ad}<span>${fmtNum(L.cur)} / ${fmtNum(L.need)} XP</span></div><div class="bar"><i style="width:${(L.pct * 100).toFixed(1)}%"></i></div></div>
  </button>

  ${wc.ready ? `<button class="banner" data-a="openChest" data-k="week">${icon('package', 22)}<div><b>Haftalık sandık hazır</b><small>5 gün aktif oldun. Açmak için dokun.</small></div>${icon('chevron-right', 18)}</button>` : ''}

  ${open.length ? `<button class="suggest" data-a="nextPick">${icon('target', 20)}<div><b>Ne yapacağına karar veremedin mi?</b><small>Sana uygun tek bir iş önereyim</small></div>${icon('chevron-right', 18)}</button>` : ''}

  ${all.length === 0 ? emptyToday() : ''}

  ${groupTasks(open, D).map(([ad, l]) => `<div class="grp"><h4>${ad}</h4><div class="list">${l.map(t => taskCard(t, D)).join('')}</div></div>`).join('')}

  ${open.length === 0 && all.length > 0 ? `<section class="card alldone">${icon('party-popper', 30)}<b>Hepsi bitti</b><p>Bugünkü listeni tamamladın. Dinlenmeyi hak ettin.</p><button class="btn sec" data-a="tab" data-t="odul">${icon('gift', 16)} Ödül mağazası</button></section>` : ''}

  ${done.length ? `<div class="grp"><button class="grph" data-a="toggleDone"><h4>Tamamlananlar · ${done.length}</h4>${icon(ui.showDone ? 'chevron-down' : 'chevron-right', 16)}</button>${ui.showDone ? `<div class="list">${done.map(t => taskCard(t, D)).join('')}</div>` : ''}</div>` : ''}
  ${skipped.length ? `<div class="grp"><button class="grph" data-a="toggleSkip"><h4>Bugün atlananlar · ${skipped.length}</h4>${icon(ui.showSkip ? 'chevron-down' : 'chevron-right', 16)}</button>${ui.showSkip ? `<div class="list">${skipped.map(t => taskCard(t, D)).join('')}</div>` : ''}</div>` : ''}

  <div class="grp"><h4>Günlük hedefler</h4>
  <div class="card qmini">
    ${qs.map(q => `<button class="qrow ${q.claimed ? 'cl' : q.ok ? 'ok' : ''}" ${q.id === 'en' && !q.ok ? 'data-a="nextPick"' : 'data-a="tab" data-t="odul"'}>${icon(q.ic, 16)}<span class="qt">${q.ad}</span><em>${q.claimed ? icon('check', 14) : q.ok ? 'Ödülü al' : q.id === 'en' ? 'Seç' : q.prog + '/' + q.g}</em></button>`).join('')}
  </div></div>

  <button class="row-link" data-a="inbox">${icon('inbox', 20)}<div><b>Not kutusu</b><small>${S.inbox.length ? S.inbox.length + ' not bekliyor' : 'Aklına geleni buraya yaz, sonra düşün'}</small></div>${icon('chevron-right', 18)}</button>
  <div class="spacer"></div>`;
}
function emptyToday() {
  return `<section class="card empty">
    <b>Bugün için plan yok</b>
    <p>Küçük başla. Birine dokun, her güne eklensin:</p>
    <div class="list">${SABLON.slice(0, 5).map((s, i) => `<button class="mrow" data-a="addTpl" data-i="${i}"><span class="tic" style="--c:${catOf(s.cat).renk}">${icon(s.ic, 18)}</span><div><b>${s.t}</b><small>${s.time || 'Saatsiz'} · ${s.dur} dk</small></div>${icon('plus', 18)}</button>`).join('')}</div>
    <button class="btn pri wide" data-a="newTask">${icon('plus', 18)} Kendi işini ekle</button>
  </section>`;
}

// ---------- PLAN ----------
export function vPlan() {
  const D = today(), sel = ui.planDay || D;
  const days = []; for (let i = -3; i <= 10; i++) days.push(addDays(D, i));
  const list = tasksOn(sel);
  const recurring = S.tasks.filter(t => !t.archived && isRecurring(t)).sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
  const once = S.tasks.filter(t => !t.archived && !isRecurring(t) && !t.doneAt && t.repeat.date > D).sort((a, b) => a.repeat.date.localeCompare(b.repeat.date));
  const mrow = t => `<button class="mrow" data-a="edit" data-id="${t.id}"><span class="tic" style="--c:${catOf(t.cat).renk}">${icon(t.ic, 18)}</span><div><b>${esc(t.title)}</b><small>${repeatText(t.repeat)}${t.time ? ' · ' + t.time : ''}</small></div>${icon('pencil', 16)}</button>`;
  return `${head('Plan', 'Günlerini ayarla')}
  <div class="dstrip" id="dstrip">${days.map(d => {
    const p = dayProgress(d);
    return `<button class="dchip ${d === sel ? 'on' : ''} ${d === D ? 'today' : ''} ${d < D ? 'past' : ''}" data-a="planDay" data-d="${d}">
      <small>${d === D ? 'Bugün' : GUNK[wd(d)]}</small><b>${parseYmd(d).getDate()}</b><i>${p.total ? p.done + '/' + p.total : ''}</i></button>`;
  }).join('')}</div>

  <div class="sec-h"><h3>${sel === D ? 'Bugün' : sel === addDays(D, 1) ? 'Yarın' : trDate(sel)}</h3><button class="btn sm sec" data-a="newTask" data-d="${sel}">${icon('plus', 16)} Ekle</button></div>
  ${list.length ? `<div class="list">${list.map(t => taskCard(t, sel)).join('')}</div>` : `<p class="hint">${sel < D ? 'Bu günde kayıtlı iş yok.' : 'Bu gün boş.'}</p>`}

  <div class="sec-h"><h3>Rutinlerin</h3><button class="btn sm sec" data-a="templates">Hazır rutinler</button></div>
  ${recurring.length ? `<div class="card list pad0">${recurring.map(mrow).join('')}</div>` : '<p class="hint">Her gün tekrar eden küçük alışkanlıklar ekle: su içmek, 10 dakika yürümek gibi.</p>'}
  ${once.length ? `<div class="sec-h"><h3>Yaklaşanlar</h3></div><div class="card list pad0">${once.map(mrow).join('')}</div>` : ''}
  <button class="row-link" data-a="inbox">${icon('inbox', 20)}<div><b>Not kutusu</b><small>${S.inbox.length ? S.inbox.length + ' not göreve dönüşmeyi bekliyor' : 'Boş'}</small></div>${icon('chevron-right', 18)}</button>
  <div class="spacer"></div>`;
}

// ---------- ODAK ----------
export const fmtT = ms => { const s = Math.max(0, Math.ceil(ms / 1000)), m = Math.floor(s / 60); return String(m).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
export function vOdak() {
  const D = today(), f = S.focus, r = S.day[D] || {};
  if (f) {
    const left = f.paused ? f.left : Math.max(0, f.endAt - Date.now());
    const pct = 1 - left / (f.dur * 60e3);
    const t = S.tasks.find(x => x.id === f.taskId);
    return `${head(f.mode === 'mola' ? 'Mola' : 'Odak', t ? esc(t.title) : 'Serbest odak')}
    <section class="focus-run">
      ${ring(pct, 260, 10, `<b id="ftime">${fmtT(left)}</b><span>${f.paused ? 'Duraklatıldı' : f.mode === 'mola' ? 'Dinlen' : f.dur + ' dakikalık seans'}</span>`)}
      <div class="fbtns">
        <button class="cbtn" data-a="focusStop" aria-label="Bitir">${icon('square', 20)}</button>
        <button class="cbtn big" data-a="focusPause" aria-label="${f.paused ? 'Devam' : 'Duraklat'}">${icon(f.paused ? 'play' : 'pause', 30)}</button>
        <button class="cbtn" data-a="focusAdd" aria-label="5 dakika ekle"><b>+5</b></button>
      </div>
      ${t && t.steps?.length ? `<div class="card fsteps">${t.steps.map(s => `<button class="step ${stepDone(t, s.id, D) ? 'on' : ''}" data-a="step" data-id="${t.id}" data-s="${s.id}" data-d="${D}"><i>${icon('check', 12)}</i>${esc(s.t)}</button>`).join('')}</div>` : ''}
      <div class="seg four">${AMBIENT.map(a => `<button class="${S.settings.ambient === a.id ? 'on' : ''}" data-a="ambient" data-v="${a.id}">${icon(a.ic, 18)}<small>${a.ad}</small></button>`).join('')}</div>
      <p class="hint center">Bildirimleri sustur, telefonu ters çevir. Sadece bu işe bak.</p>
    </section>`;
  }
  const open = tasksOn(D).filter(t => !isDone(t, D) && !isSkipped(t, D));
  const DUR = [[2, 'Sadece başla'], [5, 'Isınma'], [15, 'Kısa'], [25, 'Klasik'], [45, 'Uzun'], [60, 'Derin']];
  return `${head('Odak', 'Tek işe odaklan')}
  <section class="card fst">
    <div><b>${r.focusMin || 0}</b><small>bugün dk</small></div>
    <div><b>${Math.round((S.tot.focusMin || 0) / 6) / 10}</b><small>toplam saat</small></div>
    <div><b>${S.tot.focusN || 0}</b><small>seans</small></div>
  </section>
  <div class="lbl">Ne üzerinde çalışacaksın?</div>
  <div class="card list pad0 pick-list">
    <button class="mrow ${!ui.focusTask ? 'sel' : ''}" data-a="fTask" data-id=""><span class="tic">${icon('target', 18)}</span><div><b>Serbest odak</b><small>Belirli bir iş seçmeden</small></div><i class="rad"></i></button>
    ${open.map(t => `<button class="mrow ${ui.focusTask === t.id ? 'sel' : ''}" data-a="fTask" data-id="${t.id}"><span class="tic" style="--c:${catOf(t.cat).renk}">${icon(t.ic, 18)}</span><div><b>${esc(t.title)}</b><small>${t.dur} dk</small></div><i class="rad"></i></button>`).join('')}
  </div>
  <div class="lbl">Süre</div>
  <div class="seg three">${DUR.map(([m, ad]) => `<button class="${ui.focusDur === m ? 'on' : ''}" data-a="fDur" data-v="${m}"><b>${m} dk</b><small>${ad}</small></button>`).join('')}</div>
  <div class="lbl">Arka plan sesi</div>
  <div class="seg four">${AMBIENT.map(a => `<button class="${S.settings.ambient === a.id ? 'on' : ''}" data-a="ambientPick" data-v="${a.id}">${icon(a.ic, 18)}<small>${a.ad}</small></button>`).join('')}</div>
  <button class="btn pri wide big mt" data-a="focusStart">${icon('play', 18)} ${ui.focusDur} dakika başla</button>
  <p class="hint center">Başlamak zor geliyorsa 2 dakika seç. Çoğu zaman devamı gelir.</p>
  <div class="spacer"></div>`;
}

// ---------- ÖDÜLLER ----------
export function vOdul() {
  const D = today(), qs = questsFor(D), wc = weekChest(), L = levelInfo(S.xp), u = unvan(L.lv);
  const nextU = UNVAN.find(x => x[0] > L.lv);
  const allQ = qs.every(q => q.claimed), bonusDone = S.quests[D]?.bonus;
  return `${head('Ödüller', 'Kazandıkların')}
  <section class="card lvcard">
    ${ring(L.pct, 84, 7, `<b>${L.lv}</b><span>seviye</span>`)}
    <div><div class="lvt">${icon(u.ic, 18)} ${u.ad}</div><div class="mu sm">Seviye ${L.lv + 1} için ${fmtNum(L.need - L.cur)} XP</div>${nextU ? `<div class="mu sm">Sonraki unvan: ${nextU[1]} (seviye ${nextU[0]})</div>` : ''}</div>
  </section>

  <div class="sec-h"><h3>Günlük hedefler</h3><small class="mu">Her gün yenilenir</small></div>
  <div class="card list pad0">${qs.map(q => `<div class="quest ${q.claimed ? 'cl' : q.ok ? 'ok' : ''}">
    <span class="tic">${icon(q.ic, 18)}</span>
    <div class="qb"><b>${q.ad}</b><div class="bar"><i style="width:${q.prog / q.g * 100}%"></i></div><small>${q.prog}/${q.g} · ${q.xp} XP · ${q.c} kıvılcım</small></div>
    ${q.claimed ? `<span class="qdone">${icon('check', 16)}</span>` : q.ok ? `<button class="btn sm pri" data-a="claim" data-q="${q.id}">Al</button>` : q.id === 'en' ? `<button class="btn sm sec" data-a="nextPick">Seç</button>` : ''}
  </div>`).join('')}</div>
  ${allQ && !bonusDone ? `<button class="banner" data-a="openChest" data-k="day">${icon('gift', 22)}<div><b>Üç hedef de tamam</b><small>Bonus kutunu açmak için dokun</small></div>${icon('chevron-right', 18)}</button>` : ''}

  <div class="sec-h"><h3>Haftalık sandık</h3><small class="mu">Haftada 5 aktif gün</small></div>
  <section class="card wchest">
    <div class="wdots">${[0, 1, 2, 3, 4, 5, 6].map(i => { const d = addDays(wc.ws, i); const rr = S.day[d]; const a = rr && (rr.tasks || rr.focusN || rr.steps); return `<i class="${a ? 'on' : ''} ${d === D ? 'now' : ''}">${GUNK[wd(d)]}</i>`; }).join('')}</div>
    ${wc.opened ? '<p class="mu sm">Bu haftanın sandığını açtın. Pazartesi yenisi başlar.</p>' : wc.ready ? `<button class="btn pri wide" data-a="openChest" data-k="week">${icon('package', 18)} Sandığı aç</button>` : `<p class="mu sm">${wc.active}/5 gün. ${5 - wc.active} gün daha.</p>`}
  </section>

  <div class="sec-h"><h3>Ödül mağazan</h3><button class="btn sm sec" data-a="rewardNew">${icon('plus', 15)} Ekle</button></div>
  <p class="hint">Kendine söz verdiğin ödülleri kıvılcımla al. Hak ettin.</p>
  <div class="card list pad0">${S.rewards.map(r => `<div class="mrow">
    <span class="tic acc">${icon(r.ic, 18)}</span><div><b>${esc(r.t)}</b><small>${r.cost} kıvılcım</small></div>
    <button class="btn sm ${S.coins >= r.cost ? 'pri' : 'sec'}" data-a="redeem" data-id="${r.id}" ${S.coins >= r.cost ? '' : 'disabled'}>${S.coins >= r.cost ? 'Al' : (r.cost - S.coins) + ' eksik'}</button>
    <button class="ib" data-a="rewardEdit" data-id="${r.id}" aria-label="Düzenle">${icon('pencil', 15)}</button>
  </div>`).join('')}</div>

  <div class="sec-h"><h3>Renk</h3></div>
  <div class="themes">${TEMALAR.map(t => {
    const own = S.themes.includes(t.id) || (t.seviye && L.lv >= t.seviye), on = S.settings.theme === t.id;
    return `<button class="theme ${on ? 'on' : ''} ${own ? '' : 'lock'}" style="--t:${t.a1}" data-a="theme" data-id="${t.id}"><i>${on ? icon('check', 16) : own ? '' : icon('lock', 14)}</i><b>${t.ad}</b><small>${on ? 'Seçili' : own ? 'Seç' : t.seviye ? 'Seviye ' + t.seviye : t.fiyat + ' kıvılcım'}</small></button>`;
  }).join('')}</div>

  <div class="sec-h"><h3>Rozetler</h3><small class="mu">${Object.keys(S.badges).length}/${BADGES.length}</small></div>
  <div class="badges">${BADGES.map(b => `<button class="badge ${S.badges[b.id] ? 'on' : ''}" data-a="badgeInfo" data-id="${b.id}"><span>${icon(S.badges[b.id] ? b.ic : 'lock', 22)}</span><small>${b.ad}</small></button>`).join('')}</div>
  <div class="spacer"></div>`;
}

// ---------- PROFİL ----------
export function vBen() {
  const D = today(), L = levelInfo(S.xp), u = unvan(L.lv), sv = streakView();
  const w7 = []; for (let i = 6; i >= 0; i--) { const d = addDays(D, -i); w7.push({ d, n: S.day[d]?.tasks || 0 }); }
  const mx = Math.max(3, ...w7.map(x => x.n));
  const start = addDays(weekStart(D), -77);
  const cells = []; for (let i = 0; i < 84; i++) { const d = addDays(start, i); const n = S.day[d]?.tasks || 0; cells.push(`<i class="h${n === 0 ? 0 : n < 2 ? 1 : n < 4 ? 2 : n < 6 ? 3 : 4} ${d > D ? 'fut' : ''}"></i>`); }
  const tod = { Sabah: 0, Öğle: 0, Akşam: 0, Gece: 0 }, cat = {};
  const byId = Object.fromEntries(S.tasks.map(t => [t.id, t]));
  for (let i = 0; i < 30; i++) {
    const m = S.done[addDays(D, -i)]; if (!m) continue;
    for (const [id, rec] of Object.entries(m)) {
      const h = new Date(rec.ts).getHours();
      tod[h >= 5 && h < 12 ? 'Sabah' : h >= 12 && h < 18 ? 'Öğle' : h >= 18 && h < 23 ? 'Akşam' : 'Gece']++;
      const c = byId[id]?.cat || 'diger'; cat[c] = (cat[c] || 0) + 1;
    }
  }
  const best = Object.entries(tod).sort((a, b) => b[1] - a[1])[0];
  const catMax = Math.max(1, ...Object.values(cat));
  const perm = notifSupported() ? Notification.permission : 'unsupported';
  const st = S.settings;
  const sw = (k, on) => `<button class="sw ${on ? 'on' : ''}" data-a="set" data-k="${k}" role="switch" aria-checked="${on}"><i></i></button>`;
  const srow = (ic, b, sm, right) => `<div class="srow"><span class="sic">${icon(ic, 18)}</span><div><b>${b}</b>${sm ? `<small>${sm}</small>` : ''}</div>${right}</div>`;
  const notifTxt = perm === 'granted' ? (st.notif ? 'Açık' : 'Kapalı') : perm === 'denied' ? 'Tarayıcı ayarlarından izin ver' : perm === 'unsupported' ? (isIOS() && !isStandalone() ? 'Önce ana ekrana ekle' : 'Bu tarayıcı desteklemiyor') : 'Kapalı';
  return `${head('Profil', '', true)}
  <section class="card prof">
    <div class="pav">${icon(u.ic, 26)}</div>
    <div class="pb"><input class="pname" id="pname" value="${esc(S.profile.name)}" placeholder="Adın" maxlength="24"><div class="mu sm">Seviye ${L.lv} · ${u.ad} · toplam ${fmtNum(S.xp)} XP</div></div>
  </section>
  <div class="stats">
    <div class="card"><b>${fmtNum(S.tot.tasks)}</b><small>iş bitti</small></div>
    <div class="card"><b>${sv.cur}</b><small>gün seri</small></div>
    <div class="card"><b>${S.streak.best}</b><small>en uzun seri</small></div>
    <div class="card"><b>${Math.round((S.tot.focusMin || 0) / 6) / 10}</b><small>saat odak</small></div>
    <div class="card"><b>${S.streak.freezes}</b><small>seri kalkanı</small></div>
    <div class="card"><b>${Object.keys(S.badges).length}</b><small>rozet</small></div>
  </div>

  <div class="sec-h"><h3>Son 7 gün</h3></div>
  <div class="card chart">${w7.map(x => `<div class="col"><em>${x.n || ''}</em><i style="height:${Math.max(3, x.n / mx * 100)}%" class="${x.n ? '' : 'z'}"></i><small>${x.d === D ? 'Bugün' : GUNK[wd(x.d)]}</small></div>`).join('')}</div>

  <div class="sec-h"><h3>Son 12 hafta</h3></div>
  <div class="card heat"><div class="hgrid">${cells.join('')}</div><div class="hleg"><small>Az</small><i class="h1"></i><i class="h2"></i><i class="h3"></i><i class="h4"></i><small>Çok</small></div></div>
  ${best && best[1] ? `<div class="card insight">${icon('lightbulb', 18)}<span>En verimli zamanın <b>${best[0].toLocaleLowerCase('tr-TR')}</b>. Önemli işleri bu saatlere koymayı dene.</span></div>` : ''}
  ${Object.keys(cat).length ? `<div class="sec-h"><h3>Alanlar · 30 gün</h3></div><div class="card cats">${CATS.filter(c => cat[c.id]).map(c => `<div class="crow"><span>${c.ad}</span><div><i style="width:${cat[c.id] / catMax * 100}%;background:${c.renk}"></i></div><b>${cat[c.id]}</b></div>`).join('')}</div>` : ''}
  ${S.redeemed.length ? `<div class="sec-h"><h3>Aldığın ödüller</h3></div><div class="card list pad0">${S.redeemed.slice(-6).reverse().map(r => `<div class="mrow"><span class="tic acc">${icon(r.ic, 18)}</span><div><b>${esc(r.t)}</b><small>${new Date(r.ts).toLocaleDateString('tr-TR')} · ${r.cost} kıvılcım</small></div></div>`).join('')}</div>` : ''}

  <div class="sec-h"><h3>Ayarlar</h3></div>
  <div class="card set">
    ${srow('bell', 'Hatırlatmalar', notifTxt, sw('notif', st.notif && perm === 'granted'))}
    ${st.notif && perm === 'granted' ? srow('alarm-clock', 'Ne zaman?', '', `<select id="leadSel">${[0, 5, 10, 15, 30].map(v => `<option value="${v}" ${st.lead === v ? 'selected' : ''}>${v ? v + ' dk önce' : 'Tam saatinde'}</option>`).join('')}</select>`) + srow('bell', 'Bildirimi dene', '', '<button class="btn sm sec" data-a="testNotif">Gönder</button>') : ''}
    ${srow('calendar-plus', 'Telefon takvimine ekle', 'Uygulama kapalıyken de kesin hatırlatır', '<button class="btn sm sec" data-a="ics">Aktar</button>')}
  </div>
  <div class="card set">
    ${srow('moon', 'Tema', 'Açık ya da koyu', `<div class="miniseg">${[['light', 'Açık'], ['dark', 'Koyu'], ['auto', 'Otomatik']].map(([v, a]) => `<button class="${(st.mode || 'auto') === v ? 'on' : ''}" data-a="mode" data-v="${v}">${a}</button>`).join('')}</div>`)}
    ${srow('volume-2', 'Sesler', '', sw('sound', st.sound))}
    ${srow('vibrate', 'Titreşim', 'Android', sw('haptics', st.haptics))}
    ${srow('eye-off', 'Sade animasyon', 'Konfeti ve hareketleri azaltır', sw('reduce', st.reduce))}
    ${srow('moon', 'Günüm saat kaçta biter?', 'Geç yatıyorsan ileri al', `<select id="dsSel">${[0, 2, 3, 4, 5, 6].map(v => `<option value="${v}" ${st.dayStart === v ? 'selected' : ''}>${String(v).padStart(2, '0')}:00</option>`).join('')}</select>`)}
  </div>
  <div class="card set">
    ${!isStandalone() ? srow('smartphone', 'Ana ekrana ekle', 'Uygulama gibi açılsın', '<button class="btn sm pri" data-a="install">Nasıl?</button>') : ''}
    ${srow('download', 'Yedek al', 'Verilerin yalnızca bu telefonda', '<button class="btn sm sec" data-a="backup">İndir</button>')}
    ${srow('upload', 'Yedekten yükle', '', '<label class="btn sm sec">Seç<input type="file" accept=".json,application/json" id="restoreIn" hidden></label>')}
    ${srow('circle-help', 'Tanıtımı tekrar göster', '', '<button class="btn sm sec" data-a="tour">Göster</button>')}
    ${srow('trash-2', 'Her şeyi sıfırla', '', '<button class="btn sm dan" data-a="reset">Sıfırla</button>')}
  </div>
  <p class="ver">Corthon ${VERSION}</p>
  <div class="spacer"></div>`;
}

// ---------- alt pencereler ----------
const shHead = (t, sub) => `<div class="sh-h"><div><h3 class="sh-t">${t}</h3>${sub ? `<small class="mu">${sub}</small>` : ''}</div><button class="ib" data-a="sheetClose" aria-label="Kapat">${icon('x', 20)}</button></div>`;

export function shDetail(t, D) {
  const done = isDone(t, D), c = catOf(t.cat), steps = t.steps || [], can = canMark(D);
  return `<div class="dt-h" style="--c:${c.renk}"><span class="tic lg">${icon(t.ic, 26)}</span><div><h3 class="sh-t">${esc(t.title)}</h3><small class="mu">${repeatText(t.repeat)}${timeOf(t, D) ? ' · ' + timeOf(t, D) : ''} · ${t.dur} dk · ${c.ad}</small></div><button class="ib" data-a="sheetClose" aria-label="Kapat">${icon('x', 20)}</button></div>
  ${t.note ? `<p class="note">${esc(t.note).replace(/\n/g, '<br>')}</p>` : ''}
  ${steps.length ? `<div class="lbl">Adımlar</div><div class="steps">${steps.map(s => `<button class="step ${stepDone(t, s.id, D) ? 'on' : ''}" data-a="step" data-id="${t.id}" data-s="${s.id}" data-d="${D}" ${can ? '' : 'disabled'}><i>${icon('check', 12)}</i><span>${esc(s.t)}</span></button>`).join('')}</div>` : ''}
  ${can ? `<button class="btn ${done ? 'sec' : 'pri'} wide big mt" data-a="check" data-id="${t.id}" data-d="${D}" data-close="1">${done ? icon('undo-2', 18) + ' Tamamlanmadı yap' : icon('check', 18) + ' Tamamladım · +' + baseXp(t) + ' XP'}</button>` : ''}
  <div class="acts">
    ${!done && D === today() ? `<button class="act" data-a="focusThis" data-id="${t.id}">${icon('timer', 20)}<span>Odaklan</span></button><button class="act" data-a="stuck" data-id="${t.id}" data-d="${D}">${icon('hand', 20)}<span>Takıldım</span></button>` : ''}
    <button class="act" data-a="edit" data-id="${t.id}">${icon('pencil', 20)}<span>Düzenle</span></button>
    ${isSkipped(t, D) ? `<button class="act" data-a="unskip" data-id="${t.id}" data-d="${D}">${icon('undo-2', 20)}<span>Atlamayı geri al</span></button>` : ''}
  </div>`;
}

export function shEditor() {
  const e = ui.ed, D = today(), R = e.rep;
  const when = R === 'once' ? (e.date === D ? 'today' : e.date === addDays(D, 1) ? 'tmr' : 'date') : R;
  return `${shHead(e.id ? 'Düzenle' : 'Yeni iş')}
  <div class="ed-title"><button class="tic lg" style="--c:${catOf(e.cat).renk}" data-a="edIconOpen" aria-label="İkon seç">${icon(e.ic, 24)}</button><input id="edTitle" value="${esc(e.title)}" placeholder="Ne yapacaksın?" maxlength="80" autofocus enterkeyhint="done" autocomplete="off"></div>
  ${!e.id && !e.more ? '<p class="hint">İpucu: "18:30 yürüyüş" yazarsan saati kendim ayarlarım.</p>' : ''}
  ${e.iconOpen ? `<div class="icgrid">${TICONS.map(x => `<button class="${e.ic === x ? 'on' : ''}" data-a="edIcon" data-v="${x}">${icon(x, 20)}</button>`).join('')}</div>` : ''}

  <div class="lbl">Ne zaman?</div>
  <div class="chips">
    <button class="${when === 'today' ? 'on' : ''}" data-a="edDate" data-v="${D}">Bugün</button>
    <button class="${when === 'tmr' ? 'on' : ''}" data-a="edDate" data-v="${addDays(D, 1)}">Yarın</button>
    <button class="${R === 'daily' ? 'on' : ''}" data-a="edRep" data-v="daily">${icon('repeat', 14)} Her gün</button>
    <label class="${when === 'date' ? 'on' : ''}">${icon('calendar', 14)} ${when === 'date' ? trDate(e.date).split(' ').slice(0, 2).join(' ') : 'Tarih'}<input type="date" id="edDateIn" min="${D}" value="${e.date}"></label>
  </div>
  <div class="lbl">Saat</div>
  <div class="timebox"><input type="time" id="edTime" value="${e.time}"><button class="${e.time ? '' : 'on'}" data-a="edNoTime">Saatsiz</button></div>

  <button class="more" data-a="edMore">${icon(e.more ? 'chevron-down' : 'chevron-right', 16)} Ayrıntılar <small class="mu">tekrar, süre, adımlar, not</small></button>
  ${e.more ? `
    <div class="lbl">Tekrar</div>
    <div class="chips">
      <button class="${R === 'once' ? 'on' : ''}" data-a="edRep" data-v="once">Bir kez</button>
      <button class="${R === 'daily' ? 'on' : ''}" data-a="edRep" data-v="daily">Her gün</button>
      <button class="${R === 'weekdays' ? 'on' : ''}" data-a="edRep" data-v="weekdays">Hafta içi</button>
      <button class="${R === 'days' ? 'on' : ''}" data-a="edRep" data-v="days">Günleri seç</button>
    </div>
    ${R === 'days' ? `<div class="wdays">${[1, 2, 3, 4, 5, 6, 0].map(x => `<button class="${e.days.includes(x) ? 'on' : ''}" data-a="edDay" data-v="${x}">${GUNK[x]}</button>`).join('')}</div>` : ''}
    <div class="lbl">Süre</div>
    <div class="chips">${[5, 15, 30, 60, 90].map(v => `<button class="${e.dur === v ? 'on' : ''}" data-a="edDur" data-v="${v}">${v < 60 ? v + ' dk' : (v / 60).toLocaleString('tr-TR') + ' saat'}</button>`).join('')}</div>
    <div class="lbl">Ne kadar enerji ister?</div>
    <div class="seg three">${ENERJI.map(x => `<button class="${e.en === x.v ? 'on' : ''}" data-a="edEn" data-v="${x.v}">${icon(x.ic, 18)}<small>${x.ad}</small></button>`).join('')}</div>
    <div class="lbl">Alan</div>
    <div class="chips">${CATS.map(c => `<button class="${e.cat === c.id ? 'on' : ''}" style="--c:${c.renk}" data-a="edCat" data-v="${c.id}"><i class="cd"></i>${c.ad}</button>`).join('')}</div>
    <div class="srow plain"><span class="sic">${icon('star', 18)}</span><div><b>Önemli</b><small>Öneri listesinde öne çıkar, +5 XP</small></div><button class="sw ${e.star ? 'on' : ''}" data-a="edStar"><i></i></button></div>
    <div class="srow plain"><span class="sic">${icon('bell', 18)}</span><div><b>Hatırlat</b><small>Saati gelince bildirim gönder</small></div><button class="sw ${e.remind ? 'on' : ''}" data-a="edRemind"><i></i></button></div>
    <div class="lbl">Küçük adımlar <small class="mu">büyük işler böyle kolaylaşır</small></div>
    <div class="edsteps">${e.steps.map((s, i) => `<div class="edstep"><span>${i + 1}</span><input data-step="${i}" value="${esc(s.t)}" placeholder="Adım ${i + 1}" maxlength="80"><button class="ib" data-a="edStepDel" data-i="${i}" aria-label="Sil">${icon('x', 16)}</button></div>`).join('')}
      <button class="addstep" data-a="edStepAdd">${icon('plus', 16)} Adım ekle</button></div>
    <div class="lbl">Not</div>
    <textarea id="edNote" placeholder="Bağlantı, ayrıntı…" rows="2">${esc(e.note)}</textarea>` : ''}

  <div class="row2 sticky">
    ${e.id ? `<button class="btn dan" data-a="edDelete">${icon('trash-2', 16)} Sil</button>` : ''}
    <button class="btn pri wide" data-a="edSave">${e.id ? 'Kaydet' : 'Ekle'}</button>
  </div>`;
}

export function shStuck(t, D) {
  return `${shHead('Takıldın mı?', 'Sorun değil, birlikte yol bulalım.')}
  <div class="opts">
    <button class="opt" data-a="stuckTiny" data-id="${t.id}">${icon('layers', 22)}<div><b>İlk adımı küçült</b><small>Çok küçük bir ilk adım yaz, sadece onu yap</small></div></button>
    ${ui.tinyFor === t.id ? `<form class="tiny" data-f="tiny" data-id="${t.id}"><input id="tinyIn" placeholder="Örn. Sadece dosyayı aç" autocomplete="off"><button class="btn pri sm">Ekle</button></form>` : ''}
    <button class="opt" data-a="stuck2" data-id="${t.id}">${icon('timer', 22)}<div><b>Sadece 2 dakika başla</b><small>Süre bitince istersen bırakırsın</small></div></button>
    <div class="opt col"><div class="oh">${icon('alarm-clock', 22)}<div><b>Sonraya ertele</b><small>Bugün başka bir saate ya da yarına</small></div></div>
      <div class="chips">
        <button data-a="later" data-id="${t.id}" data-d="${D}" data-v="30">30 dk sonra</button>
        <button data-a="later" data-id="${t.id}" data-d="${D}" data-v="60">1 saat sonra</button>
        <button data-a="later" data-id="${t.id}" data-d="${D}" data-v="eve">Akşam 19:00</button>
        <button data-a="later" data-id="${t.id}" data-d="${D}" data-v="tmr">Yarın</button>
      </div></div>
    <button class="opt" data-a="skipToday" data-id="${t.id}" data-d="${D}">${icon('coffee', 22)}<div><b>Bugün atla</b><small>Bazen dinlenmek de plandır. Ceza yok.</small></div></button>
  </div>`;
}

export function shPick(t, why) {
  const D = today(), en = S.day[D]?.energy;
  const enRow = `<div class="lbl">Enerjin nasıl?</div><div class="seg three">${ENERJI.map(x => `<button class="${en === x.v ? 'on' : ''}" data-a="energy" data-v="${x.v}">${icon(x.ic, 18)}<small>${x.ad}</small></button>`).join('')}</div>`;
  if (!t) return `${shHead('Önerecek iş kalmadı')}<p class="mu">Ya hepsini bitirdin ya da hepsini gördün. Biraz mola ver.</p><button class="btn sec wide" data-a="pickReset">Baştan öner</button>`;
  const first = (t.steps || []).find(s => !stepDone(t, s.id, D));
  return `${shHead('Şimdi bunu yap')}
  ${enRow}
  <div class="pick" style="--c:${catOf(t.cat).renk}">
    <span class="tic xl">${icon(t.ic, 34)}</span>
    <h2>${esc(t.title)}</h2>
    <div class="why">${why.map(w => `<span>${w}</span>`).join('')}</div>
    ${first ? `<div class="first">İlk adım: <b>${esc(first.t)}</b></div>` : ''}
  </div>
  <button class="btn pri wide big" data-a="focusThis" data-id="${t.id}">${icon('play', 18)} Başla · ${Math.min(t.dur || 15, 45)} dk odak</button>
  <div class="row3">
    <button class="btn sec" data-a="check" data-id="${t.id}" data-d="${D}" data-close="1">${icon('check', 16)} Bitti</button>
    <button class="btn sec" data-a="pickAnother" data-id="${t.id}">${icon('refresh-cw', 16)} Başka</button>
    <button class="btn sec" data-a="stuck" data-id="${t.id}" data-d="${D}">${icon('hand', 16)} Takıldım</button>
  </div>`;
}

export function shInbox() {
  return `${shHead('Not kutusu', 'Aklına takılanı yaz ve unut. Sonra göreve çevirirsin.')}
  <form class="quick" data-f="dump"><input id="dumpIn" placeholder="Aklındaki ne?" autocomplete="off" autofocus enterkeyhint="send"><button class="btn pri" aria-label="Ekle">${icon('plus', 20)}</button></form>
  <div class="list">${S.inbox.length ? S.inbox.slice().reverse().map(n => `<div class="nrow"><span>${esc(n.t)}</span>
    <button class="btn sm sec" data-a="dumpToTask" data-id="${n.id}">Göreve çevir</button><button class="ib" data-a="dumpDel" data-id="${n.id}" aria-label="Sil">${icon('check', 16)}</button></div>`).join('') : '<p class="hint center">Boş. Kafan hafif.</p>'}</div>`;
}

export function shReward(r) {
  return `${shHead(r.id ? 'Ödülü düzenle' : 'Yeni ödül', 'Küçük ve gerçek şeyler en iyisi.')}
  <input id="rwT" value="${esc(r.t || '')}" placeholder="Örn. Bir bölüm dizi" maxlength="60" autofocus>
  <div class="lbl">İkon</div>
  <div class="icgrid">${RICONS.map(x => `<button class="${r.ic === x ? 'on' : ''}" data-a="rwIcon" data-v="${x}">${icon(x, 20)}</button>`).join('')}</div>
  <div class="lbl">Fiyatı (kıvılcım)</div>
  <div class="chips">${[30, 50, 80, 100, 150, 250, 500].map(v => `<button class="${(r.cost || 80) === v ? 'on' : ''}" data-a="rwCost" data-v="${v}">${v}</button>`).join('')}</div>
  <p class="hint">Bir iş ortalama 3-5 kıvılcım kazandırır.</p>
  <div class="row2">${r.id ? `<button class="btn dan" data-a="rwDel" data-id="${r.id}">${icon('trash-2', 16)} Sil</button>` : ''}<button class="btn pri wide" data-a="rwSave">Kaydet</button></div>`;
}

export function shTemplates() {
  return `${shHead('Hazır rutinler', 'Dokun, her güne eklensin. Sonra düzenleyebilirsin.')}
  <div class="list">${SABLON.map((s, i) => { const has = S.tasks.some(t => !t.archived && t.title === s.t); return `<button class="mrow" data-a="addTpl" data-i="${i}" ${has ? 'disabled' : ''}><span class="tic" style="--c:${catOf(s.cat).renk}">${icon(s.ic, 18)}</span><div><b>${s.t}</b><small>${s.time || 'Saatsiz'} · ${s.dur} dk</small></div>${icon(has ? 'check' : 'plus', 18)}</button>`; }).join('')}</div>`;
}

export function shInstall() {
  const ios = isIOS();
  return `${shHead('Ana ekrana ekle')}
  ${ui.deferredInstall ? `<button class="btn pri wide big" data-a="installNow">${icon('download', 18)} Şimdi yükle</button>` : ''}
  ${ios ? `<ol class="howto"><li>Safari'de alttaki <b>Paylaş</b> düğmesine dokun</li><li>Listeyi kaydırıp <b>Ana Ekrana Ekle</b>'yi seç</li><li>Sağ üstte <b>Ekle</b>'ye dokun</li><li>Ana ekrandaki Corthon simgesinden aç. Bildirimler ancak böyle çalışır.</li></ol>`
    : `<ol class="howto"><li>Chrome'da sağ üstteki <b>⋮</b> menüsüne dokun</li><li><b>Ana ekrana ekle</b> ya da <b>Uygulamayı yükle</b>'yi seç</li><li>Ana ekrandaki Corthon simgesinden aç</li></ol>`}
  <p class="hint">Uygulama internetsiz de çalışır. Verilerin yalnızca bu cihazda saklanır.</p>`;
}

export function shStreak() {
  const sv = streakView();
  return `${shHead('Serin')}
  <div class="streakbig">${icon('flame', 36)}<b>${sv.cur}</b><span>gün üst üste</span></div>
  <ul class="rules">
    <li>Günde <b>tek bir iş</b> (ya da bir adım, bir odak seansı) seriyi sürdürür.</li>
    <li><b>Seri kalkanı:</b> Bir gün kaçırırsan kalkan serini korur. Şu an <b>${S.streak.freezes}</b> kalkanın var (en fazla 3).</li>
    <li>Her 7 günlük seride 1 kalkan kazanırsın. Haftalık sandıktan da çıkabilir.</li>
    <li>Ara verdin mi? Sorun değil. Geri döndüğünde seni bir rozet bekliyor.</li>
  </ul>
  <p class="mu">En uzun serin: <b>${S.streak.best} gün</b></p>`;
}
