// Ekranlar (HTML üretir)
import {
  S, today, addDays, diffDays, wd, trDate, GUN, GUNK, AY, esc, CATS, catOf, ENERJI, EMOJI, SABLON, TEMALAR, BADGES,
  levelInfo, unvan, UNVAN, tasksOn, isDone, isSkipped, timeOf, overdueFrom, dayProgress, baseXp, stepDone, isRecurring,
  repeatText, streakView, questsFor, weekChest, weekStart, parseYmd, VERSION,
} from './core.js';
import { ui, I, ring, fmtNum } from './ui.js';
import { AMBIENT } from './fx.js';
import { notifSupported, isStandalone, isIOS } from './notify.js';

const COIN = '<span class="coin">✦</span>';

// ---------- üst bar + sekmeler ----------
export function vTop() {
  const L = levelInfo(S.xp), u = unvan(L.lv), sv = streakView();
  return `<div class="top-in">
    <button class="avatar" data-a="tab" data-t="ben" aria-label="Profil">${ring(L.pct, 46, 4, `<span>${u.e}</span>`, 'gtop')}<b class="lvb">${L.lv}</b></button>
    <div class="top-mid">
      <div class="top-name">${esc(S.profile.name || 'Merhaba')} <span class="unv">${u.ad}</span></div>
      <div class="xpbar"><i style="width:${(L.pct * 100).toFixed(1)}%"></i></div>
      <div class="xptxt">${fmtNum(L.cur)} / ${fmtNum(L.need)} XP</div>
    </div>
    <button class="pill coinp" data-a="tab" data-t="odul">${COIN}<b>${fmtNum(S.coins)}</b></button>
    <button class="pill streakp ${sv.alive ? (sv.risk ? 'risk' : 'on') : ''}" data-a="streakInfo">🔥<b>${sv.cur}</b></button>
  </div>`;
}
export function vTabs() {
  const T = [['bugun', 'Bugün', I.home()], ['plan', 'Plan', I.cal()], ['odak', 'Odak', I.timer()], ['odul', 'Ödüller', I.gift()], ['ben', 'Ben', I.user()]];
  const qReady = questsFor(today()).some(q => q.ok && !q.claimed) || weekChest().ready;
  return T.map(([id, ad, ic]) => `<button class="tab ${ui.tab === id ? 'on' : ''}" data-a="tab" data-t="${id}">${ic}<span>${ad}</span>${id === 'odul' && qReady ? '<i class="dot"></i>' : ''}${id === 'odak' && S.focus ? '<i class="dot live"></i>' : ''}</button>`).join('');
}

// ---------- görev kartı ----------
export function taskCard(t, D) {
  const done = isDone(t, D), sk = isSkipped(t, D) && !done, tm = timeOf(t, D), c = catOf(t.cat);
  const steps = t.steps || [], sd = steps.filter(s => stepDone(t, s.id, D)).length;
  const od = overdueFrom(t, D);
  const can = D <= today();
  const moved = S.later[D]?.[t.id];
  return `<div class="task ${done ? 'done' : ''} ${sk ? 'skipped' : ''}" style="--c:${c.renk}" data-a="detail" data-id="${t.id}" data-d="${D}">
    <button class="chk" data-a="check" data-id="${t.id}" data-d="${D}" ${can ? '' : 'disabled'} aria-label="${done ? 'Geri al' : 'Tamamla'}">${I.check(18)}</button>
    <div class="tb">
      <div class="ttl"><span class="em">${t.emoji || '✅'}</span><span class="tt">${esc(t.title)}</span></div>
      <div class="meta">
        ${tm ? `<span class="${moved ? 'mv' : ''}">🕒 ${tm}</span>` : ''}
        <span>⏱ ${t.dur || 15} dk</span>
        ${t.en === 3 ? '<span title="Yüksek enerji">⚡</span>' : ''}
        ${t.star ? '<span class="star">★ Önemli</span>' : ''}
        ${steps.length ? `<span class="${sd === steps.length ? 'ok' : ''}">🪜 ${sd}/${steps.length}</span>` : ''}
        ${isRecurring(t) ? '<span>🔁</span>' : ''}
        ${od ? `<span class="warn">${diffDays(od, D) === 1 ? 'Dünden kaldı' : diffDays(od, D) + ' gündür bekliyor'}</span>` : ''}
        ${sk ? '<span class="muted">Bugün atlandı</span>' : ''}
      </div>
    </div>
    <div class="xpchip">${done ? '+' + (S.done[D][t.id].xp) : '+' + baseXp(t)}</div>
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
  return [['kalan', '📌 Bekleyenler', g.kalan], ['sabah', '🌅 Sabah', g.sabah], ['ogle', '☀️ Öğleden sonra', g.ogle], ['aksam', '🌙 Akşam', g.aksam], ['zaman', '🕊️ Saat fark etmez', g.zaman]].filter(x => x[2].length);
}

function greet() {
  const h = new Date().getHours();
  return h >= 5 && h < 12 ? 'Günaydın' : h >= 12 && h < 17 ? 'İyi günler' : h >= 17 && h < 22 ? 'İyi akşamlar' : 'İyi geceler';
}
const SOZ = [
  'Mükemmel olması gerekmiyor, başlaman yeter.', 'Küçük bir adım, sıfır adımdan büyüktür.', 'Bugün bir şey yaptıysan, bugün kazandın.',
  'Kendine nazik ol. Yarın yeni bir sayfa.', 'İki dakika başla; gerisi kendiliğinden gelir.', 'Tek işe odaklan, gerisi bekleyebilir.',
  'Yorgun günler de sayılır. Bir tane yeter.', 'İlerleme, mükemmellikten iyidir.', 'Bugünkü sen, dünkü senden bir adım önde.',
];

// ---------- BUGÜN ----------
export function vBugun() {
  const D = today();
  const all = tasksOn(D);
  const open = all.filter(t => !isDone(t, D) && !isSkipped(t, D));
  const done = all.filter(t => isDone(t, D));
  const skipped = all.filter(t => isSkipped(t, D) && !isDone(t, D));
  const pr = dayProgress(D);
  const sv = streakView();
  const r = S.day[D] || {};
  const qs = questsFor(D);
  const wc = weekChest();
  const soz = SOZ[(parseYmd(D).getDate() + (S.profile.name || '').length) % SOZ.length];
  let streakLine = '';
  if (sv.doneToday) streakLine = `🔥 <b>${sv.cur} gün</b> seri. Bugün de kazandın!`;
  else if (sv.alive) streakLine = sv.frozen ? `🛡️ Kalkan serini korudu. Bugün 1 iş yap, <b>${sv.cur + 1}. güne</b> geç.` : `🔥 Serin <b>${sv.cur} gün</b>. Bugün 1 küçük iş yeter.`;
  else if (sv.lost) streakLine = `🌱 Yeni bir seri başlatmanın tam zamanı. 1 iş yeter.`;
  else streakLine = `🌱 İlk görevini bitir, serin başlasın.`;

  const ringInner = pr.total ? `<b>${pr.done}<small>/${pr.total}</small></b><span>${pr.done === pr.total ? 'Tamam! 🎉' : 'bugün'}</span>` : `<b>✨</b><span>boş gün</span>`;

  return `
  <section class="hero card glow">
    <div class="hero-l">
      <div class="hi">${greet()}${S.profile.name ? ', ' + esc(S.profile.name) : ''} 👋</div>
      <div class="date">${trDate(D)}</div>
      <div class="sline">${streakLine}</div>
      <div class="soz">“${soz}”</div>
    </div>
    ${ring(pr.pct, 104, 10, ringInner, 'ghero')}
  </section>

  <section class="energy card">
    <div class="lbl">Bugün enerjin nasıl?</div>
    <div class="seg">${ENERJI.map(e => `<button class="${r.energy === e.v ? 'on' : ''}" data-a="energy" data-v="${e.v}"><span>${e.e}</span>${e.ad}</button>`).join('')}</div>
    ${r.energy ? `<div class="tip">${ENERJI[r.energy - 1].ip} öne çıkarılacak.</div>` : ''}
  </section>

  ${open.length ? `<button class="bigbtn" data-a="nextPick"><span class="sp">✨</span><div><b>Şimdi ne yapayım?</b><small>Senin için tek bir iş seçeyim</small></div>${I.chev()}</button>` : ''}

  <form class="quick" data-f="quick">
    <input id="quickIn" placeholder="Hızlı ekle: ör. 18:30 yürüyüş" autocomplete="off" enterkeyhint="done">
    <button class="qadd" aria-label="Ekle">${I.plus(22)}</button>
  </form>

  ${wc.ready ? `<button class="chestbar" data-a="openChest" data-k="week"><span class="bounce">🧰</span><div><b>Haftalık sandık hazır!</b><small>5 aktif gün tamamladın. Aç ve gör.</small></div>${I.chev()}</button>` : ''}

  <section class="qmini card" data-a="tab" data-t="odul">
    <div class="qh"><b>Günün görevleri</b><span>${qs.filter(q => q.claimed).length}/3 ${I.chev(14)}</span></div>
    ${qs.map(q => `<div class="qrow ${q.claimed ? 'cl' : q.ok ? 'ok' : ''}"><span>${q.e}</span><div class="qt">${q.ad}<i style="width:${q.prog / q.g * 100}%"></i></div><em>${q.claimed ? '✓' : q.ok ? 'Al!' : q.prog + '/' + q.g}</em></div>`).join('')}
  </section>

  ${all.length === 0 ? emptyToday() : ''}

  ${groupTasks(open, D).map(([k, ad, l]) => `<div class="grp"><h4>${ad}<span>${l.length}</span></h4>${l.map(t => taskCard(t, D)).join('')}</div>`).join('')}

  ${open.length === 0 && all.length > 0 ? `<div class="alldone card glow"><div class="big">🏆</div><b>Bugünün listesi bitti!</b><p>Harika iş çıkardın. Dinlenmeyi de hak ettin.</p><button class="btn ghost" data-a="tab" data-t="odul">Ödül mağazasına bak</button></div>` : ''}

  ${done.length ? `<div class="grp"><button class="grph" data-a="toggleDone"><h4>✅ Tamamlananlar<span>${done.length}</span></h4><i class="${ui.showDone ? 'up' : ''}">${I.chev(16)}</i></button>${ui.showDone ? done.map(t => taskCard(t, D)).join('') : ''}</div>` : ''}
  ${skipped.length ? `<div class="grp"><button class="grph" data-a="toggleSkip"><h4>💤 Bugün atlananlar<span>${skipped.length}</span></h4><i class="${ui.showSkip ? 'up' : ''}">${I.chev(16)}</i></button>${ui.showSkip ? skipped.map(t => taskCard(t, D)).join('') : ''}</div>` : ''}

  <button class="dumpbar card" data-a="inbox"><span>💭</span><div><b>Kafamı boşalt</b><small>${S.inbox.length ? S.inbox.length + ' not bekliyor' : 'Aklına gelen her şeyi buraya at, sonra düşün'}</small></div>${I.chev()}</button>
  <div class="spacer"></div>`;
}
function emptyToday() {
  return `<section class="empty card">
    <div class="big">🌤️</div><b>Bugün için plan yok</b>
    <p>Küçük başla. İşte birkaç fikir, dokun ve ekle:</p>
    <div class="tpl">${SABLON.slice(0, 6).map((s, i) => `<button data-a="addTpl" data-i="${i}">${s.e} ${s.t}</button>`).join('')}</div>
    <button class="btn pri" data-a="newTask">${I.plus(18)} Kendi görevini ekle</button>
  </section>`;
}

// ---------- PLAN ----------
export function vPlan() {
  const D = today();
  const sel = ui.planDay || D;
  const days = [];
  for (let i = -3; i <= 10; i++) days.push(addDays(D, i));
  const list = tasksOn(sel);
  const recurring = S.tasks.filter(t => !t.archived && isRecurring(t));
  const once = S.tasks.filter(t => !t.archived && !isRecurring(t) && !t.doneAt && t.repeat.date > D).sort((a, b) => a.repeat.date.localeCompare(b.repeat.date));
  return `
  <div class="dstrip" id="dstrip">${days.map(d => {
    const p = dayProgress(d), w = wd(d);
    return `<button class="dchip ${d === sel ? 'on' : ''} ${d === D ? 'today' : ''} ${d < D ? 'past' : ''}" data-a="planDay" data-d="${d}">
      <small>${d === D ? 'Bugün' : GUNK[w]}</small><b>${parseYmd(d).getDate()}</b>
      <i class="pd" style="--p:${p.total ? p.pct * 100 : 0}%">${p.total ? p.done + '/' + p.total : '·'}</i></button>`;
  }).join('')}</div>

  <div class="sec-h"><h3>${sel === D ? 'Bugün' : sel === addDays(D, 1) ? 'Yarın' : trDate(sel)}</h3><button class="btn sm pri" data-a="newTask" data-d="${sel}">${I.plus(16)} Ekle</button></div>
  ${sel > D ? '<p class="hint">Geleceğe plan yapmak, yarınki seni rahatlatır. 💙</p>' : ''}
  ${list.length ? list.map(t => taskCard(t, sel)).join('') : `<div class="empty small card"><p>${sel < D ? 'Bu gün kayıtlı görev yok.' : 'Bu gün boş. Bir şey eklemek ister misin?'}</p></div>`}

  <div class="sec-h"><h3>🔁 Rutinlerin</h3><button class="btn sm ghost" data-a="templates">Hazır rutinler</button></div>
  ${recurring.length ? `<div class="mlist card">${recurring.map(t => `<button class="mrow" data-a="edit" data-id="${t.id}"><span class="em">${t.emoji}</span><div><b>${esc(t.title)}</b><small>${repeatText(t.repeat)}${t.time ? ' · ' + t.time : ''} · ${t.dur} dk</small></div>${I.edit(16)}</button>`).join('')}</div>` : '<p class="hint">Her gün tekrar eden küçük alışkanlıklar ekle. Örneğin "Su iç" ya da "10 dk yürü".</p>'}

  ${once.length ? `<div class="sec-h"><h3>🗓️ Yaklaşanlar</h3></div><div class="mlist card">${once.map(t => `<button class="mrow" data-a="edit" data-id="${t.id}"><span class="em">${t.emoji}</span><div><b>${esc(t.title)}</b><small>${repeatText(t.repeat)}${t.time ? ' · ' + t.time : ''}</small></div>${I.edit(16)}</button>`).join('')}</div>` : ''}

  <button class="dumpbar card" data-a="inbox"><span>💭</span><div><b>Not kutusu</b><small>${S.inbox.length ? S.inbox.length + ' not görev olmayı bekliyor' : 'Boş. Aklındakileri buraya yaz.'}</small></div>${I.chev()}</button>
  <div class="spacer"></div>`;
}

// ---------- ODAK ----------
export function vOdak() {
  const D = today(), f = S.focus, r = S.day[D] || {};
  if (f) {
    const left = f.paused ? f.left : Math.max(0, f.endAt - Date.now());
    const tot = f.dur * 60e3, pct = 1 - left / tot;
    const t = S.tasks.find(x => x.id === f.taskId);
    return `<section class="focus-run">
      <div class="ftask">${t ? `<span class="em">${t.emoji}</span> ${esc(t.title)}` : '🎯 Serbest odak'}</div>
      ${ring(pct, 260, 14, `<b id="ftime">${fmtT(left)}</b><span>${f.paused ? 'Duraklatıldı' : f.mode === 'mola' ? 'Mola' : 'Odaktasın'}</span>`, 'gfocus')}
      <div class="fbtns">
        <button class="cbtn" data-a="focusStop" aria-label="Bitir">${I.stop()}</button>
        <button class="cbtn big" data-a="focusPause">${f.paused ? I.play(30) : I.pause(30)}</button>
        <button class="cbtn" data-a="focusAdd" aria-label="5 dakika ekle">+5</button>
      </div>
      ${t && t.steps?.length ? `<div class="fsteps card">${t.steps.map(s => `<button class="step ${stepDone(t, s.id, D) ? 'on' : ''}" data-a="step" data-id="${t.id}" data-s="${s.id}" data-d="${D}"><i>${I.check(12)}</i>${esc(s.t)}</button>`).join('')}</div>` : ''}
      <div class="amb">${AMBIENT.map(a => `<button class="${S.settings.ambient === a.id ? 'on' : ''}" data-a="ambient" data-v="${a.id}">${a.e}<small>${a.ad}</small></button>`).join('')}</div>
      <p class="hint center">Telefonu ters çevir, bildirimleri sustur. Sadece bu işe bak. 🌿</p>
    </section>`;
  }
  const open = tasksOn(D).filter(t => !isDone(t, D) && !isSkipped(t, D));
  const DUR = [[2, 'Sadece başla'], [5, 'Isınma'], [15, 'Kısa'], [25, 'Klasik'], [45, 'Derin'], [60, 'Maraton']];
  return `<section class="focus-setup">
    <div class="fhero card glow">
      <div class="big">🎧</div>
      <b>Odak zamanı</b>
      <p>Bir iş seç, süreyi ayarla ve başla. Bitince XP kazanırsın.</p>
      <div class="fstats"><div><b>${r.focusMin || 0}</b><small>bugün dk</small></div><div><b>${Math.round((S.tot.focusMin || 0) / 6) / 10}</b><small>toplam saat</small></div><div><b>${S.tot.focusN || 0}</b><small>seans</small></div></div>
    </div>
    <div class="lbl">Neye odaklanacaksın?</div>
    <div class="fpick">
      <button class="${!ui.focusTask ? 'on' : ''}" data-a="fTask" data-id="">🎯 Serbest</button>
      ${open.map(t => `<button class="${ui.focusTask === t.id ? 'on' : ''}" data-a="fTask" data-id="${t.id}">${t.emoji} ${esc(t.title)}</button>`).join('')}
    </div>
    <div class="lbl">Ne kadar?</div>
    <div class="fdur">${DUR.map(([m, ad]) => `<button class="${ui.focusDur === m ? 'on' : ''}" data-a="fDur" data-v="${m}"><b>${m}</b><small>${ad}</small></button>`).join('')}</div>
    <div class="lbl">Arka plan sesi</div>
    <div class="amb">${AMBIENT.map(a => `<button class="${S.settings.ambient === a.id ? 'on' : ''}" data-a="ambientPick" data-v="${a.id}">${a.e}<small>${a.ad}</small></button>`).join('')}</div>
    <button class="bigbtn go" data-a="focusStart">${I.play(22)}<div><b>Başla · ${ui.focusDur} dk</b><small>+${Math.max(5, ui.focusDur)} XP kazanacaksın</small></div></button>
    <p class="hint center">İpucu: Başlamak zor geliyorsa 2 dakika seç. Çoğu zaman devamı gelir.</p>
  </section>`;
}
export const fmtT = ms => { const s = Math.ceil(ms / 1000), m = Math.floor(s / 60); return String(m).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };

// ---------- ÖDÜLLER ----------
export function vOdul() {
  const D = today(), qs = questsFor(D), wc = weekChest(), L = levelInfo(S.xp), u = unvan(L.lv);
  const nextU = UNVAN.find(x => x[0] > L.lv);
  const allQ = qs.every(q => q.claimed), bonusDone = S.quests[D]?.bonus;
  return `
  <section class="lvcard card glow">
    ${ring(L.pct, 92, 8, `<b>${L.lv}</b><span>seviye</span>`, 'glv')}
    <div><div class="lvt">${u.e} ${u.ad}</div><div class="muted">${fmtNum(L.need - L.cur)} XP sonra seviye ${L.lv + 1}</div>${nextU ? `<div class="muted sm">Sonraki unvan: ${nextU[2]} ${nextU[1]} (seviye ${nextU[0]})</div>` : ''}</div>
  </section>

  <div class="sec-h"><h3>🎯 Günün görevleri</h3><small class="muted">Her gün yenilenir</small></div>
  <div class="quests">${qs.map(q => `<div class="quest card ${q.claimed ? 'cl' : q.ok ? 'ok' : ''}">
    <span class="qe">${q.e}</span>
    <div class="qb"><b>${q.ad}</b><div class="qbar"><i style="width:${q.prog / q.g * 100}%"></i></div><small>${q.prog}/${q.g} · +${q.xp} XP · ${q.c}✦</small></div>
    ${q.claimed ? '<span class="qdone">✓</span>' : q.ok ? `<button class="btn sm pri pulse" data-a="claim" data-q="${q.id}">Al</button>` : ''}
  </div>`).join('')}</div>
  ${allQ && !bonusDone ? `<button class="chestbar" data-a="openChest" data-k="day"><span class="bounce">🎁</span><div><b>Üçü de tamam! Bonus kutu</b><small>Dokun ve aç</small></div>${I.chev()}</button>` : ''}

  <div class="sec-h"><h3>🧰 Haftalık sandık</h3><small class="muted">5 aktif gün</small></div>
  <div class="card wchest">
    <div class="wdots">${[0, 1, 2, 3, 4, 5, 6].map(i => { const d = addDays(wc.ws, i); const rr = S.day[d]; const a = rr && (rr.tasks || rr.focusN || rr.steps); return `<i class="${a ? 'on' : ''} ${d === D ? 'now' : ''}">${GUNK[wd(d)]}</i>`; }).join('')}</div>
    ${wc.opened ? '<p class="muted">Bu haftanın sandığını açtın. Pazartesi yenisi başlar.</p>' : wc.ready ? `<button class="btn pri pulse" data-a="openChest" data-k="week">Sandığı aç 🧰</button>` : `<p class="muted">${wc.active}/5 gün. ${5 - wc.active} gün daha aktif ol.</p>`}
  </div>

  <div class="sec-h"><h3>🛍️ Ödül mağazan</h3><button class="btn sm ghost" data-a="rewardNew">${I.plus(14)} Ödül ekle</button></div>
  <p class="hint">Kendine söz verdiğin ödülleri burada kıvılcımla (${COIN}) al. Suçluluk yok, hak ettin!</p>
  <div class="shop">${S.rewards.map(r => `<div class="ritem card">
    <span class="re">${r.e}</span><div class="rb"><b>${esc(r.t)}</b><small>${r.cost} ✦</small></div>
    <button class="btn sm ${S.coins >= r.cost ? 'pri' : 'ghost'}" data-a="redeem" data-id="${r.id}" ${S.coins >= r.cost ? '' : 'disabled'}>${S.coins >= r.cost ? 'Al' : (r.cost - S.coins) + ' eksik'}</button>
    <button class="ib" data-a="rewardEdit" data-id="${r.id}" aria-label="Düzenle">${I.edit(15)}</button>
  </div>`).join('')}</div>

  <div class="sec-h"><h3>🎨 Temalar</h3></div>
  <div class="themes">${TEMALAR.map(t => {
    const own = S.themes.includes(t.id) || (t.seviye && L.lv >= t.seviye);
    const on = S.settings.theme === t.id;
    return `<button class="theme ${on ? 'on' : ''} ${own ? '' : 'lock'}" style="--t1:${t.a1};--t2:${t.a2}" data-a="theme" data-id="${t.id}">
      <i></i><b>${t.ad}</b><small>${on ? 'Kullanılıyor' : own ? 'Seç' : t.seviye ? 'Seviye ' + t.seviye : t.fiyat + ' ✦'}</small></button>`;
  }).join('')}</div>

  <div class="sec-h"><h3>🏅 Rozetler</h3><small class="muted">${Object.keys(S.badges).length}/${BADGES.length}</small></div>
  <div class="badges">${BADGES.map(b => `<button class="badge ${S.badges[b.id] ? 'on' : ''}" data-a="badgeInfo" data-id="${b.id}"><span>${S.badges[b.id] ? b.e : '🔒'}</span><small>${b.ad}</small></button>`).join('')}</div>
  <div class="spacer"></div>`;
}

// ---------- BEN ----------
export function vBen() {
  const D = today(), L = levelInfo(S.xp), u = unvan(L.lv), sv = streakView();
  // son 7 gün
  const w7 = []; for (let i = 6; i >= 0; i--) { const d = addDays(D, -i); w7.push({ d, n: S.day[d]?.tasks || 0, x: S.day[d]?.xp || 0 }); }
  const mx = Math.max(3, ...w7.map(x => x.n));
  // 12 hafta ısı haritası
  const start = addDays(weekStart(D), -77);
  const cells = []; for (let i = 0; i < 84; i++) { const d = addDays(start, i); const n = S.day[d]?.tasks || 0; cells.push(`<i class="h${n === 0 ? 0 : n < 2 ? 1 : n < 4 ? 2 : n < 6 ? 3 : 4} ${d > D ? 'fut' : ''}" title="${d}: ${n}"></i>`); }
  // saat dağılımı ve kategori (son 30 gün)
  const tod = { Sabah: 0, Öğle: 0, Akşam: 0, Gece: 0 }, cat = {};
  const byId = Object.fromEntries(S.tasks.map(t => [t.id, t]));
  for (let i = 0; i < 30; i++) {
    const d = addDays(D, -i), m = S.done[d]; if (!m) continue;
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
  return `
  <section class="prof card glow">
    <div class="pav">${u.e}</div>
    <div class="pb"><input class="pname" id="pname" value="${esc(S.profile.name)}" placeholder="Adın" maxlength="24"><div class="muted">Seviye ${L.lv} · ${u.ad} · ${fmtNum(S.xp)} XP toplam</div></div>
  </section>
  <div class="stats">
    <div class="card"><b>${fmtNum(S.tot.tasks)}</b><small>görev bitti</small></div>
    <div class="card"><b>${sv.cur}</b><small>gün seri</small></div>
    <div class="card"><b>${S.streak.best}</b><small>en uzun seri</small></div>
    <div class="card"><b>${Math.round((S.tot.focusMin || 0) / 6) / 10}</b><small>saat odak</small></div>
    <div class="card"><b>🛡️ ${S.streak.freezes}</b><small>seri kalkanı</small></div>
    <div class="card"><b>${Object.keys(S.badges).length}</b><small>rozet</small></div>
  </div>

  <div class="sec-h"><h3>📈 Son 7 gün</h3></div>
  <div class="card chart">${w7.map(x => `<div class="bar"><em>${x.n || ''}</em><i style="height:${x.n / mx * 100}%"></i><small>${x.d === D ? 'Bugün' : GUNK[wd(x.d)]}</small></div>`).join('')}</div>

  <div class="sec-h"><h3>🗓️ Son 12 hafta</h3></div>
  <div class="card heat"><div class="hgrid">${cells.join('')}</div><div class="hleg"><small>Az</small><i class="h1"></i><i class="h2"></i><i class="h3"></i><i class="h4"></i><small>Çok</small></div></div>

  ${best && best[1] ? `<div class="card insight">💡 En verimli zamanın: <b>${best[0]}</b>. Önemli işleri bu saate koymayı dene.</div>` : ''}
  ${Object.keys(cat).length ? `<div class="sec-h"><h3>🧩 Alanlar (30 gün)</h3></div><div class="card cats">${CATS.filter(c => cat[c.id]).map(c => `<div class="crow"><span>${c.ad}</span><div><i style="width:${cat[c.id] / catMax * 100}%;background:${c.renk}"></i></div><b>${cat[c.id]}</b></div>`).join('')}</div>` : ''}

  ${S.redeemed.length ? `<div class="sec-h"><h3>🎁 Aldığın ödüller</h3></div><div class="mlist card">${S.redeemed.slice(-6).reverse().map(r => `<div class="mrow"><span class="em">${r.e}</span><div><b>${esc(r.t)}</b><small>${new Date(r.ts).toLocaleDateString('tr-TR')} · ${r.cost} ✦</small></div></div>`).join('')}</div>` : ''}

  <div class="sec-h"><h3>⚙️ Ayarlar</h3></div>
  <div class="card set">
    <div class="srow"><div><b>🔔 Hatırlatmalar</b><small>${perm === 'granted' ? (st.notif ? 'Açık' : 'İzin var, kapalı') : perm === 'denied' ? 'Tarayıcı ayarlarından izin verin' : perm === 'unsupported' ? (isIOS() && !isStandalone() ? 'Önce ana ekrana ekleyin' : 'Bu tarayıcı desteklemiyor') : 'Kapalı'}</small></div>${sw('notif', st.notif && perm === 'granted')}</div>
    ${st.notif && perm === 'granted' ? `<div class="srow"><div><b>Ne zaman?</b></div><select data-a="lead" id="leadSel">${[0, 5, 10, 15, 30].map(v => `<option value="${v}" ${st.lead === v ? 'selected' : ''}>${v ? v + ' dk önce' : 'Tam saatinde'}</option>`).join('')}</select></div>
    <div class="srow"><div><b>Bildirimi dene</b><small>Çalıştığını gör</small></div><button class="btn sm ghost" data-a="testNotif">Gönder</button></div>` : ''}
    <div class="srow"><div><b>📅 Telefon takvimine ekle</b><small>Uygulama kapalıyken de kesin hatırlatır</small></div><button class="btn sm ghost" data-a="ics">Aktar</button></div>
    <div class="srow"><div><b>🔊 Sesler</b></div>${sw('sound', st.sound)}</div>
    <div class="srow"><div><b>📳 Titreşim</b><small>Android</small></div>${sw('haptics', st.haptics)}</div>
    <div class="srow"><div><b>🎞️ Sade animasyon</b><small>Konfeti ve hareketleri azaltır</small></div>${sw('reduce', st.reduce)}</div>
    <div class="srow"><div><b>🌙 Günüm saat kaçta biter?</b><small>Gece geç yatıyorsan ileri al</small></div><select data-a="dayStart" id="dsSel">${[0, 2, 3, 4, 5, 6].map(v => `<option value="${v}" ${st.dayStart === v ? 'selected' : ''}>${String(v).padStart(2, '0')}:00</option>`).join('')}</select></div>
  </div>
  <div class="card set">
    ${!isStandalone() ? `<div class="srow"><div><b>📲 Ana ekrana ekle</b><small>Uygulama gibi açılsın</small></div><button class="btn sm pri" data-a="install">Nasıl?</button></div>` : ''}
    <div class="srow"><div><b>💾 Yedek al</b><small>Verilerin sadece bu telefonda</small></div><button class="btn sm ghost" data-a="backup">İndir</button></div>
    <div class="srow"><div><b>📂 Yedekten yükle</b></div><label class="btn sm ghost">Seç<input type="file" accept=".json,application/json" id="restoreIn" hidden></label></div>
    <div class="srow"><div><b>❓ Tanıtımı tekrar göster</b></div><button class="btn sm ghost" data-a="tour">Göster</button></div>
    <div class="srow"><div><b>🗑️ Her şeyi sıfırla</b></div><button class="btn sm danger" data-a="reset">Sıfırla</button></div>
  </div>
  <p class="ver">Corthon ${VERSION}</p>
  <div class="spacer"></div>`;
}

// ---------- alt pencereler ----------
export function shDetail(t, D) {
  const done = isDone(t, D), c = catOf(t.cat), steps = t.steps || [];
  const can = D <= today();
  return `<div class="dt-h" style="--c:${c.renk}"><span class="dem">${t.emoji}</span><div><h3>${esc(t.title)}</h3><small>${repeatText(t.repeat)}${timeOf(t, D) ? ' · ' + timeOf(t, D) : ''} · ${t.dur} dk · ${c.ad}</small></div><button class="ib" data-a="sheetClose">${I.x()}</button></div>
  ${t.note ? `<p class="note">${esc(t.note).replace(/\n/g, '<br>')}</p>` : ''}
  ${steps.length ? `<div class="lbl">Adımlar</div><div class="steps">${steps.map(s => `<button class="step ${stepDone(t, s.id, D) ? 'on' : ''}" data-a="step" data-id="${t.id}" data-s="${s.id}" data-d="${D}" ${can ? '' : 'disabled'}><i>${I.check(12)}</i>${esc(s.t)}<em>+3</em></button>`).join('')}</div>` : ''}
  <div class="acts">
    ${can ? `<button class="btn ${done ? 'ghost' : 'pri'} wide" data-a="check" data-id="${t.id}" data-d="${D}" data-close="1">${done ? '↩︎ Tamamlanmadı yap' : '✓ Tamamladım'}</button>` : ''}
    ${!done && D === today() ? `<button class="btn ghost" data-a="focusThis" data-id="${t.id}">🎧 Odaklan</button><button class="btn ghost" data-a="stuck" data-id="${t.id}" data-d="${D}">🧱 Takıldım</button>` : ''}
    <button class="btn ghost" data-a="edit" data-id="${t.id}">${I.edit(16)} Düzenle</button>
    ${isSkipped(t, D) ? `<button class="btn ghost" data-a="unskip" data-id="${t.id}" data-d="${D}">↩︎ Atlamayı geri al</button>` : ''}
  </div>`;
}

export function shEditor() {
  const e = ui.ed, D = today();
  const R = e.rep;
  return `<div class="sh-h"><h3>${e.id ? 'Görevi düzenle' : 'Yeni görev'}</h3><button class="ib" data-a="sheetClose">${I.x()}</button></div>
  <div class="ed-title"><button class="embtn" data-a="edEmojiOpen">${e.emoji}</button><input id="edTitle" value="${esc(e.title)}" placeholder="Ne yapacaksın?" maxlength="80" autofocus enterkeyhint="done"></div>
  ${e.emojiOpen ? `<div class="emgrid">${EMOJI.map(x => `<button data-a="edEmoji" data-v="${x}">${x}</button>`).join('')}</div>` : ''}

  <div class="lbl">Ne zaman?</div>
  <div class="chips">
    <button class="${R === 'once' && e.date === D ? 'on' : ''}" data-a="edDate" data-v="${D}">Bugün</button>
    <button class="${R === 'once' && e.date === addDays(D, 1) ? 'on' : ''}" data-a="edDate" data-v="${addDays(D, 1)}">Yarın</button>
    <label class="${R === 'once' && e.date > addDays(D, 1) ? 'on' : ''}">📅 ${R === 'once' && e.date > addDays(D, 1) ? trDate(e.date).split(' ').slice(0, 2).join(' ') : 'Tarih'}<input type="date" id="edDateIn" min="${D}" value="${e.date}"></label>
  </div>
  <div class="chips">
    <button class="${R === 'daily' ? 'on' : ''}" data-a="edRep" data-v="daily">🔁 Her gün</button>
    <button class="${R === 'weekdays' ? 'on' : ''}" data-a="edRep" data-v="weekdays">Hafta içi</button>
    <button class="${R === 'days' ? 'on' : ''}" data-a="edRep" data-v="days">Günleri seç</button>
  </div>
  ${R === 'days' ? `<div class="wdays">${[1, 2, 3, 4, 5, 6, 0].map(x => `<button class="${e.days.includes(x) ? 'on' : ''}" data-a="edDay" data-v="${x}">${GUNK[x]}</button>`).join('')}</div>` : ''}

  <div class="two">
    <div><div class="lbl">Saat</div><div class="timebox"><input type="time" id="edTime" value="${e.time}"><button class="${e.time ? '' : 'on'}" data-a="edNoTime">Yok</button></div></div>
    <div><div class="lbl">Hatırlat</div><button class="sw ${e.remind ? 'on' : ''}" data-a="edRemind"><i></i></button></div>
  </div>

  <div class="lbl">Ne kadar sürer?</div>
  <div class="chips">${[5, 15, 30, 60, 90].map(v => `<button class="${e.dur === v ? 'on' : ''}" data-a="edDur" data-v="${v}">${v < 60 ? v + ' dk' : v / 60 + ' sa'}</button>`).join('')}</div>

  <div class="lbl">Ne kadar enerji ister?</div>
  <div class="seg">${ENERJI.map(x => `<button class="${e.en === x.v ? 'on' : ''}" data-a="edEn" data-v="${x.v}"><span>${x.e}</span>${x.ad}</button>`).join('')}</div>

  <div class="lbl">Alan</div>
  <div class="chips">${CATS.map(c => `<button class="${e.cat === c.id ? 'on' : ''}" style="--c:${c.renk}" data-a="edCat" data-v="${c.id}"><i class="cd"></i>${c.ad}</button>`).join('')}</div>

  <button class="startog ${e.star ? 'on' : ''}" data-a="edStar">★ <span>${e.star ? 'Önemli (+5 XP)' : 'Önemli olarak işaretle'}</span></button>

  <div class="lbl">Küçük adımlara böl <small class="muted">(büyük işler böyle kolaylaşır, her adım +3 XP)</small></div>
  <div class="edsteps">${e.steps.map((s, i) => `<div class="edstep"><span>${i + 1}</span><input data-step="${i}" value="${esc(s.t)}" placeholder="Adım ${i + 1}" maxlength="80"><button class="ib" data-a="edStepDel" data-i="${i}">${I.x(16)}</button></div>`).join('')}
  <button class="addstep" data-a="edStepAdd">${I.plus(16)} Adım ekle</button></div>

  <div class="lbl">Not</div>
  <textarea id="edNote" placeholder="Bağlantı, ayrıntı, hatırlatma…" rows="2">${esc(e.note)}</textarea>

  <div class="row2 sticky">
    ${e.id ? `<button class="btn danger" data-a="edDelete">${I.trash(16)} Sil</button>` : ''}
    <button class="btn pri wide" data-a="edSave">${e.id ? 'Kaydet' : 'Ekle · +' + baseXp(e) + ' XP'}</button>
  </div>`;
}

export function shStuck(t, D) {
  return `<div class="sh-h"><h3>🧱 Takıldın mı? Sorun değil.</h3><button class="ib" data-a="sheetClose">${I.x()}</button></div>
  <p class="muted">“${esc(t.title)}” için birini seç. Ceza yok, sadece yol bulalım.</p>
  <div class="opts">
    <button class="opt" data-a="stuckTiny" data-id="${t.id}"><span>🪜</span><div><b>İlk adımı küçült</b><small>Gülünç derecede küçük bir ilk adım yaz</small></div></button>
    ${ui.tinyFor === t.id ? `<form class="tiny" data-f="tiny" data-id="${t.id}"><input id="tinyIn" placeholder="ör. Sadece dosyayı aç" autofocus><button class="btn pri sm">Ekle</button></form>` : ''}
    <button class="opt" data-a="stuck2" data-id="${t.id}"><span>⏱️</span><div><b>Sadece 2 dakika başla</b><small>Sayaç bitince istersen bırak</small></div></button>
    <div class="opt col"><div class="oh"><span>⏰</span><div><b>Sonraya at</b><small>Bugün başka bir saate ya da yarına</small></div></div>
      <div class="chips">
        <button data-a="later" data-id="${t.id}" data-d="${D}" data-v="30">+30 dk</button>
        <button data-a="later" data-id="${t.id}" data-d="${D}" data-v="60">+1 saat</button>
        <button data-a="later" data-id="${t.id}" data-d="${D}" data-v="eve">Akşam 19:00</button>
        <button data-a="later" data-id="${t.id}" data-d="${D}" data-v="tmr">Yarın</button>
      </div></div>
    <button class="opt" data-a="skipToday" data-id="${t.id}" data-d="${D}"><span>💤</span><div><b>Bugün atla</b><small>Bazen dinlenmek de plandır</small></div></button>
  </div>`;
}

export function shPick(t, why) {
  if (!t) return `<div class="sh-h"><h3>✨ Hepsi bu kadar</h3><button class="ib" data-a="sheetClose">${I.x()}</button></div><p class="muted">Önerecek başka iş kalmadı. Ya hepsini bitirdin ya da hepsini gördün. Biraz mola ver! ☕</p><button class="btn ghost wide" data-a="pickReset">Baştan öner</button>`;
  const D = today(), first = (t.steps || []).find(s => !stepDone(t, s.id, D));
  return `<div class="pick">
    <div class="pk-lbl">Şimdi bunu yap</div>
    <div class="pk-em">${t.emoji}</div>
    <h2>${esc(t.title)}</h2>
    <div class="why">${why.map(w => `<span>${w}</span>`).join('')}</div>
    ${first ? `<div class="first">İlk adım: <b>${esc(first.t)}</b></div>` : ''}
    <button class="bigbtn go" data-a="focusThis" data-id="${t.id}">${I.play(22)}<div><b>Odakla başla</b><small>${Math.min(t.dur || 15, 45)} dakika</small></div></button>
    <div class="row3">
      <button class="btn ghost" data-a="check" data-id="${t.id}" data-d="${D}" data-close="1">✓ Bitti</button>
      <button class="btn ghost" data-a="pickAnother" data-id="${t.id}">↻ Başka</button>
      <button class="btn ghost" data-a="stuck" data-id="${t.id}" data-d="${D}">🧱 Takıldım</button>
    </div>
  </div>`;
}

export function shInbox() {
  return `<div class="sh-h"><h3>💭 Kafamı boşalt</h3><button class="ib" data-a="sheetClose">${I.x()}</button></div>
  <p class="muted">Aklına takılan her şeyi yaz ve unut. Sonra istersen göreve çevir.</p>
  <form class="quick" data-f="dump"><input id="dumpIn" placeholder="Aklındaki ne?" autocomplete="off" autofocus enterkeyhint="send"><button class="qadd">${I.plus(22)}</button></form>
  <div class="inbox">${S.inbox.length ? S.inbox.slice().reverse().map(n => `<div class="nrow"><span>${esc(n.t)}</span>
    <button class="btn sm ghost" data-a="dumpToTask" data-id="${n.id}">→ Görev</button><button class="ib" data-a="dumpDel" data-id="${n.id}" aria-label="Sil">${I.check(16)}</button></div>`).join('') : '<p class="hint center">Boş. Kafan hafif. 🍃</p>'}</div>`;
}

export function shReward(r) {
  return `<div class="sh-h"><h3>${r.id ? 'Ödülü düzenle' : 'Yeni ödül'}</h3><button class="ib" data-a="sheetClose">${I.x()}</button></div>
  <p class="muted">Kendini neyle ödüllendirmek istersin? Küçük ve gerçek şeyler en iyisi.</p>
  <div class="ed-title"><input id="rwE" class="emin" value="${esc(r.e || '🎁')}" maxlength="4"><input id="rwT" value="${esc(r.t || '')}" placeholder="ör. Bir bölüm dizi" maxlength="60" autofocus></div>
  <div class="lbl">Fiyatı (kıvılcım ✦)</div>
  <div class="chips">${[30, 50, 80, 100, 150, 250, 500].map(v => `<button class="${(r.cost || 80) === v ? 'on' : ''}" data-a="rwCost" data-v="${v}">${v}</button>`).join('')}</div>
  <p class="hint">Bir görev ortalama 3-5 ✦ kazandırır.</p>
  <div class="row2">${r.id ? `<button class="btn danger" data-a="rwDel" data-id="${r.id}">${I.trash(16)} Sil</button>` : ''}<button class="btn pri wide" data-a="rwSave">Kaydet</button></div>`;
}

export function shTemplates() {
  return `<div class="sh-h"><h3>🔁 Hazır rutinler</h3><button class="ib" data-a="sheetClose">${I.x()}</button></div>
  <p class="muted">Dokun, her güne eklensin. Sonra düzenleyebilirsin.</p>
  <div class="mlist">${SABLON.map((s, i) => { const has = S.tasks.some(t => !t.archived && t.title === s.t); return `<button class="mrow" data-a="addTpl" data-i="${i}" ${has ? 'disabled' : ''}><span class="em">${s.e}</span><div><b>${s.t}</b><small>${s.time || 'Saatsiz'} · ${s.dur} dk</small></div>${has ? '✓' : I.plus(18)}</button>`; }).join('')}</div>`;
}

export function shInstall() {
  const ios = isIOS();
  return `<div class="sh-h"><h3>📲 Ana ekrana ekle</h3><button class="ib" data-a="sheetClose">${I.x()}</button></div>
  ${ui.deferredInstall ? `<button class="bigbtn go" data-a="installNow"><span class="sp">📲</span><div><b>Şimdi yükle</b><small>Tek dokunuş</small></div></button>` : ''}
  ${ios ? `<ol class="howto"><li>Safari'de alttaki <b>Paylaş</b> düğmesine dokun <span class="kbd">⬆︎</span></li><li>Listeyi kaydırıp <b>Ana Ekrana Ekle</b>'yi seç</li><li>Sağ üstte <b>Ekle</b>'ye dokun</li><li>Ana ekrandaki Corthon simgesinden aç. Bildirimler ancak böyle çalışır.</li></ol>`
    : `<ol class="howto"><li>Chrome'da sağ üstteki <b>⋮</b> menüsüne dokun</li><li><b>Ana ekrana ekle</b> ya da <b>Uygulamayı yükle</b>'yi seç</li><li>Ana ekrandaki Corthon simgesinden aç</li></ol>`}
  <p class="hint">Uygulama internetsiz de çalışır. Verilerin sadece bu cihazda saklanır.</p>`;
}

export function shStreak() {
  const sv = streakView();
  return `<div class="sh-h"><h3>🔥 Serin</h3><button class="ib" data-a="sheetClose">${I.x()}</button></div>
  <div class="streakbig"><b>${sv.cur}</b><span>gün</span></div>
  <ul class="rules">
    <li>Günde <b>tek bir iş</b> (ya da bir adım, bir odak seansı) bile seriyi sürdürür.</li>
    <li>🛡️ <b>Seri kalkanı:</b> Bir gün kaçırırsan kalkan serini otomatik korur. Şu an <b>${S.streak.freezes}</b> kalkanın var (en fazla 3).</li>
    <li>Her 7 günlük seride 1 kalkan kazanırsın. Haftalık sandıktan da çıkabilir.</li>
    <li>Ara verdin mi? Sorun değil. Geri döndüğünde <b>Geri dönüş</b> rozeti seni bekliyor.</li>
  </ul>
  <p class="muted">En uzun serin: <b>${S.streak.best} gün</b></p>`;
}
