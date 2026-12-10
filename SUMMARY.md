# CleanHour: Özet

**Durum:** Uygulama bitti, test edildi ve yayında.

- **Canlı link:** https://ahmetinho61.github.io/cleanhour/
- **Repo:** https://github.com/ahmetinho61/cleanhour (public, `main` dalı)
- GitHub Pages `main` / root'tan yayınlanıyor. 24 testin hepsi canlı adreste de geçti (`CLEANHOUR_URL` ile).

İlk çalıştırmada `gh` kurulu değildi, bu yüzden yayın ertelenmişti. `gh` kurulup giriş yapıldıktan sonra repo oluşturuldu, push edildi ve Pages açıldı.

## Yapılanlar (4 commit, `main` dalı)

| Adım | Commit | İçerik |
|---|---|---|
| 1 | `Step 1: core CleanHour app` | Tek `index.html`; 4 mevsim × 24 saat şebeke modeli, üç zamanlı/tek zamanlı tarife, 15 dk adımlı optimizasyon (5 dk integrasyon), 3 mod, cihaz kartları |
| 2 | `Step 2: KPIs, SVG chart…` | 4 KPI kartı, gradyanlı SVG grafik + tooltip + tarife bantları + gece yarısında bölünen çubuklar, "Gizli çatışma" içgörüsü, "Daha çok ev" kartı, CSV yükleme, .ics, paylaşım linki, localStorage, EN/TR, "Nasıl çalışır" |
| 3 | `Step 3: Playwright test suite…` | `tests/run.mjs` (24 kontrol), CSV örnek dosyaları, 1280/390 px ekran görüntüleri, düzen düzeltmeleri |
| 4 | `Step 4: README, LICENSE…` | İngilizce README, MIT lisansı, `.nojekyll`, bu özet |

**Model kontrolü:** yıllık ortalama **426,9 g CO₂e/kWh**, kömür payı **%32,2** (hedef ~427 / ~%32). Sayfa açılınca konsola yazılıyor.

**Varsayılan sonuçlar (kış, Kazan-kazan):**
- Çamaşır makinesi 19:00 → 11:45, bulaşık makinesi 20:00 → 11:30, EV şarjı 18:30 → 11:45.
- Toplam: yılda **207 kg CO₂ önleniyor (%17,2)** ve **3.764 TL tasarruf** sağlanıyor. Bu, 1.216 km araç yoluna ya da ≈ 9,8 ağaca denk.
- İklim modu bu varsayılanlarda aynı sonucu veriyor.
- Fatura modu bulaşık makinesini ve EV'yi 22:00'ye atıyor: 6.605 TL tasarruf ama **+58,8 kg DAHA FAZLA CO₂**. Kart kırmızıya dönüyor.

**Testler** (`npm test`): konsol hatası yok; 3 modda KPI'lar; Kazan-kazan'da hem CO₂ hem TL tasarrufu; kışın çamaşır makinesinin öğleye kayması; "saat yok" mesajı; mevsim ve dil değişimi; cihaz ekleme/silme; yazarken odağın korunması; tooltip; CSV (geçerli, eksik saatli, modele dönüş); .ics içeriği; paylaşım linkiyle durumun geri yüklenmesi; localStorage; bozuk link; 1280 ve 390 px'te yatay kaydırma olmaması.

Verdiğim kararlar ve gerekçeleri [DECISIONS.md](DECISIONS.md) dosyasında.

## Yayın adımları (yapıldı, kayıt için)

PowerShell'de `C:\hacks` içinde:

```powershell
# 1) GitHub CLI'ı kur (bir kez), sonra terminali kapatıp yeniden aç
winget install --id GitHub.cli

# 2) Giriş yap (tarayıcı açılır)
gh auth login --hostname github.com --git-protocol https --web

# 3) Public repo oluştur ve push et
cd C:\hacks
gh repo create cleanhour --public --source=. --remote=origin --push

# 4) GitHub Pages'i main / root için aç
$owner = gh api user --jq .login
gh api -X POST "repos/$owner/cleanhour/pages" -f "source[branch]=main" -f "source[path]=/"

# 5) 1-2 dakika bekle, sonra kontrol et
gh api "repos/$owner/cleanhour/pages" --jq ".html_url,.status"
```

Canlı link README'ye eklendi.

**CLI'sız yol:** Bu makinede GitHub Desktop kurulu. *File → Add local repository → C:\hacks*, ardından *Publish repository* (Keep private işaretini kaldır). Sonra GitHub'da *Settings → Pages → Branch: main, / (root) → Save*.

## Kalan sorunlar ve sınırlamalar

- **Kaynaklar doğrulanmadı:** README ve "Nasıl çalışır" bölümündeki kaynak listesi (Ember 2026, ETKB 2025, TEİAŞ, EPDK, IPCC AR5) senin verdiğin listeden. Belgeleri ve rakamları ayrıca kontrol etmedim, link de eklemedim.
- **Ondalık virgül:** sayı alanları İngilizce arayüzde de ondalık virgül gösteriyor (ör. "4,5"). Bu Chromium'un Windows bölge ayarından geliyor, uygulamanın hatası değil.
- **Mobil tablo:** 390 px'te "Nasıl çalışır" altındaki mevsim tablosu kendi kutusu içinde yatay kayıyor. Sayfanın kendisi kaymıyor.
- **Doğrulanmayan kısımlar:** .ics dosyasının biçimi test edildi ama gerçek bir takvim uygulamasına içe aktarılmadı. Dokunmatik tooltip (dokununca açılıyor) gerçek bir telefonda denenmedi.
- **Model sınırları:** canlı veri değil, ortalama yoğunluk kullanılıyor (marjinal santral genelde gaz), tarifeler tahmini. Hepsi sayfada ve README'de açıkça yazıyor.
- **Testleri çalıştırmak:** Chromium `node_modules` içine kurulu, bu yüzden testlerden önce `$env:PLAYWRIGHT_BROWSERS_PATH=0` ayarlanmalı. `node_modules` git'e eklenmedi.

## Güncelleme: sade, herkesin anlayabileceği arayüz

- Üstte tek cümlelik sonuç ("Önerilen saatleri kullanırsan yılda 207 kg daha az CO₂ salınır ve 3.764 TL tasarruf edersin") ile "Takvime ekle" ve "Paylaş" düğmeleri.
- Her bölümde ve her alanda kısa açıklama var.
- Cihaz kartlarında önce öneri ve yıllık kazanç görünüyor. "Cihaz bilgileri" ve "Ayrıntılı hesap" açılır panellerde.
- Grafik artık saatlik renkli çubuklardan oluşuyor; altında tarife fiyat şeridi ve "Şu an / Önerilen" satırları var.
- Teknik model, kaynaklar ve sınırlamalar "Sık sorulan sorular" altında.
- **Marka (white-label):** `index.html` içindeki tek `BRAND` bloğundan ad, renk, logo, destek linki, varsayılan tarife ve cihazlar değiştirilebiliyor. Ayrıntılar README'nin "Use it under your own brand" bölümünde.
- Düzeltilen hata: "Model verisine dön" düğmesi gizlenmesi gerektiğinde de görünüyordu.
- Adres şimdilik aynı kaldı. Ücretsiz bir GitHub organizasyonu açılırsa (ör. `cleanhour-app`) repo oraya taşınıp adres `https://cleanhour-app.github.io` yapılabilir.
