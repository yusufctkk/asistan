# Corthon

Gününü küçük zaferlere çeviren görev, alışkanlık ve odak uygulaması. Telefonda ana ekrana eklenir, internetsiz çalışır.

**Adres:** https://yusufctkk.github.io/asistan/

## Neler var
- **Bugün:** ilerleme halkası, enerji seçimi, "Şimdi ne yapayım?" (tek iş önerir), hızlı ekleme (`18:30 yürüyüş`, `yarın market`, `her gün su iç`, `rapor !`)
- **Ödüller:** XP, seviye ve unvanlar, art arda yapılan görevlere seri çarpanı, şans eseri ×2, günlük 3 görev, haftalık sandık, 27 rozet, kıvılcımla (✦) kendi ödüllerini alma, açılan temalar
- **Seri:** günde 1 iş yeter; kaçırılan güne seri kalkanı; uzun aradan sonra dönene "Geri dönüş" ödülü
- **Takıldım:** ilk adımı küçült, 2 dakika başla, sonraya at, bugün atla (ceza yok)
- **Odak:** kilit ekranında da doğru sayan sayaç, arka plan sesi (yağmur, kahverengi/beyaz gürültü)
- **Plan:** 2 haftalık gün şeridi, rutinler, not kutusu ("Kafamı boşalt")
- **Hatırlatma:** uygulama açıkken / arka plandayken bildirim; kapalıyken de kesin çalışması için "Telefon takvimine ekle" (.ics)
- **Ben:** istatistikler, 12 haftalık ısı haritası, en verimli saat, yedek al / yükle

## Yapı
Bağımlılık yok, derleme yok. `index.html` + `app.css` + `js/*.js` (ES modülleri) + `sw.js` (çevrimdışı) + `manifest.json`.
Veriler yalnızca cihazdaki `localStorage` içinde (`corthon_v2`). Eski sürümün verisi ilk açılışta otomatik taşınır.

## Yeni sürüm yayınlarken
`sw.js` içindeki `SURUM` değerini ve `index.html` içindeki `?v=` numaralarını artırın; yoksa telefonlar eski sürümü göstermeye devam eder.
