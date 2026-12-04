// Uygulama turu: gerçek düğmeleri sırayla aydınlatır, her birine kısa açıklama gösterir
const ADIMLAR = [
  { sel: '.task .chk', t: 'İşi bitirdin mi?', d: 'Yuvarlağa dokun. Her tik XP ve kıvılcım kazandırır. Yanlışlıkla bastıysan çıkan bildirimde "Geri al" var.' },
  { sel: '.task .tb', t: 'Ayrıntılar', d: 'Satırın kendisine dokun: işi küçük adımlara bölebilir, odak sayacını başlatabilir ya da "Takıldım" diyebilirsin.' },
  { sel: '.suggest', t: 'Karar veremiyor musun?', d: 'Buraya bas. Saatine ve enerjine göre sana tek bir iş önereyim.' },
  { sel: '#fab', t: 'Yeni iş ekle', d: 'Yazman yeter. "18:30 yürüyüş" yazarsan saati kendim ayarlarım.' },
  { sel: '[data-a=streakInfo]', t: 'Serin', d: 'Günde tek iş bile seriyi sürdürür. Bir gün kaçırırsan kalkan seni korur.' },
  { sel: '#tabs', t: 'Diğer bölümler', d: 'Plan: sonraki günler ve rutinler. Odak: sayaç ve arka plan sesi. Ödüller: günlük hedefler, sandık ve kendi ödül mağazan.' },
  { sel: '[data-a=modeToggle]', t: 'Tema ve profil', d: 'Ay simgesi koyu temaya geçirir. Baş harfinin olduğu yuvarlak profili ve ayarları açar.', grp: '.ph-r' },
];

const gorunur = el => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };

export function startTour(onEnd) {
  const adimlar = ADIMLAR.filter(a => gorunur(document.querySelector(a.sel)));
  if (!adimlar.length) { onEnd && onEnd(); return; }
  document.getElementById('toasts').innerHTML = '';
  const de = document.documentElement, eskiTasma = de.style.overflow;
  const kok = document.createElement('div');
  kok.id = 'tour';
  kok.innerHTML = '<div class="tspot"></div><div class="tcard" role="dialog" aria-live="polite"></div>';
  document.body.appendChild(kok);
  const spot = kok.querySelector('.tspot'), kart = kok.querySelector('.tcard');
  let i = 0;

  const bitir = () => {
    removeEventListener('resize', yerlestir);
    removeEventListener('keydown', tus);
    de.style.overflow = eskiTasma;
    kok.classList.add('out');
    setTimeout(() => kok.remove(), 200);
    onEnd && onEnd();
  };
  const ileri = () => { if (i < adimlar.length - 1) { i++; goster(); } else bitir(); };
  const geri = () => { if (i > 0) { i--; goster(); } };
  const tus = e => { if (e.key === 'Escape') bitir(); if (e.key === 'ArrowRight' || e.key === 'Enter') ileri(); if (e.key === 'ArrowLeft') geri(); };

  function yerlestir() {
    const a = adimlar[i];
    const el = document.querySelector(a.grp && document.querySelector(a.grp) ? a.grp : a.sel);
    if (!el) return;
    const r = el.getBoundingClientRect(), p = 6;
    Object.assign(spot.style, { left: r.left - p + 'px', top: r.top - p + 'px', width: r.width + p * 2 + 'px', height: r.height + p * 2 + 'px' });
    const altta = r.top + r.height / 2 < innerHeight / 2;
    kart.style.top = altta ? Math.min(r.bottom + p + 12, innerHeight - kart.offsetHeight - 12) + 'px' : '';
    kart.style.bottom = altta ? '' : Math.max(innerHeight - r.top + p + 12, 12) + 'px';
  }
  function goster() {
    const a = adimlar[i], el = document.querySelector(a.sel);
    const sabit = getComputedStyle(el).position === 'fixed' || el.closest('#tabs');
    de.style.overflow = '';
    if (!sabit) el.scrollIntoView({ block: 'center', behavior: 'instant' });
    de.style.overflow = 'hidden';
    const son = i === adimlar.length - 1;
    kart.innerHTML = `<div class="tdots">${adimlar.map((_, k) => `<i class="${k === i ? 'on' : k < i ? 'gec' : ''}"></i>`).join('')}</div>
      <b>${a.t}</b><p>${a.d}</p>
      <div class="trow"><button class="tskip">${son ? '' : 'Atla'}</button><div>${i ? '<button class="btn sm sec tgeri">Geri</button>' : ''}<button class="btn sm pri tnext">${son ? 'Başlayalım' : 'İleri'}</button></div></div>`;
    kart.querySelector('.tnext').onclick = ileri;
    kart.querySelector('.tgeri')?.addEventListener('click', geri);
    kart.querySelector('.tskip').onclick = () => { if (!son) bitir(); };
    kart.classList.remove('in'); void kart.offsetWidth; kart.classList.add('in');
    requestAnimationFrame(yerlestir);
  }
  // karartılmış alana dokunmak bir sonraki adıma geçer; alttaki uygulamaya tıklama gitmez
  // (kart içeriği yeniden çizildiği için tıklanan düğme artık sayfada olmayabilir; onu karartma tıklaması sayma)
  kok.addEventListener('click', e => { e.stopPropagation(); if (e.target.isConnected && !kart.contains(e.target)) ileri(); });
  addEventListener('resize', yerlestir);
  addEventListener('keydown', tus);
  goster();
}
