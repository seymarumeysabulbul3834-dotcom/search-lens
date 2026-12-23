# SearchLens yol haritası

Hedef: Google kadar sade ama arka planda olanları açıkça gösteren, modern ve kullanıcı dostu bir arama motoru.

Durum işaretleri: ✅ tamamlandı · ⏳ sıradaki · ⬜ planlandı · ⏭ atlandı

> Çalışmalar bir geliştirme dalında yapılır; canlı site (GitHub Pages) yalnızca `main` dalından yayınlanır. Bir aşama elle kontrol edilip onaylanmadan `main`'e birleştirilmez. Aşama 1, `v1.0` sürümü olarak `main`'e birleştirildi.

---

## Aşama 0: Hazırlık ✅
- ✅ Git dalı `asama-1`, `main`'e dokunulmadan oluşturuldu
- ✅ Elle kontrol listesi: [KONTROL_LISTESI.md](KONTROL_LISTESI.md)
- ✅ Tarayıcıda çalışan otomatik test sayfası: `tests/index.html` (kurulum gerekmez)

## Aşama 1: Arayüz

### 1a: İki dilli arayüz (Türkçe / İngilizce) ✅
- ✅ Dil motoru (`js/i18n.js`) ve sözlükler (`js/lang/en.js`, `js/lang/tr.js`)
- ✅ Sağ üstte **TR | EN** düğmesi; varsayılan dil İngilizce; seçim tarayıcıda hatırlanır
- ✅ Sayfadaki sabit metinler ve "How it works" penceresi iki dilde
- ✅ JavaScript'in yazdığı dinamik metinler: Genel Bakış kartları, sonuç sayısı satırı, kaynak raporu, Zaman Çizelgesi ipuçları, işlem hattı, Sistem Günlüğü, durum yazısı, geçmiş, örnek aramalar (TR modunda Türkçe örnekler)
- ✅ "Neden N puan?" açıklamaları, sonuç bilgisi etiketleri (Yazar, Etiketler, kelime sayısı, son düzenleme…) ve kaynak düğmelerinin araç ipuçları
- ✅ Tekil/çoğul düzeltmesi ("1 answers" → "1 answer")
- ✅ Dil değişince ekrandaki her şey **yeniden arama yapılmadan** güncellenir (arama sürerken de)
- ✅ Arama sonuçlarının kendisi (başlık, açıklama, kaynak adları) çevrilmez
- ✅ Puanlama, arama yöntemi ve 8 kaynak değişmedi
- ✅ Sonuç sayfasındaki "Last search took…" kutusu 1440 pikselden dar ekranlarda gizlenir
- ✅ 1a sonunda 114 otomatik testin tamamı geçiyordu

### 1b: Arama İçgörüleri paneli ✅
- ✅ Sonuçların üstünde, aramayı sade bir dille özetleyen panel: genel değerlendirme (güçlü / karışık / zayıf), kaç sonucun ilgili göründüğü, en yüksek puan, puan dağılımı (yüksek / orta / düşük), en çok ilgili sonuç getiren kaynaklar (tıklayınca o kaynağa süzülür), birden fazla kaynakta bulunan sonuçlar, cevap vermeyen kaynaklar, aranan terimler ve öneriler
- ✅ Hesap ayrı bir dosyada (`js/insights.js`); sonuçları, puanları ve sırayı değiştirmez
- ✅ Gizle / Göster; seçim hatırlanır. Telefonda kullanıcı seçene kadar kapalı başlar
- ✅ Bütün metinler Türkçe ve İngilizce; dil değişince yeniden çizilir

### 1c: Sade ana sayfa ve koyu tema ✅
- ✅ Logonun altında tek cümlelik açıklama, daha sakin örnek ve son arama düğmeleri, daha hafif alt bilgi
- ✅ Koyu tema: sağ üstte ay / güneş düğmesi; seçim hatırlanır; seçim yapılmamışsa işletim sisteminin ayarı izlenir; sayfa açılırken beyaz parlama olmaz
- ✅ Aynı kimlik (mürdüm + gül kurusu renkleri, logo, yazı tipleri); bütün yazılar en az 4,5:1 kontrastla okunur
- ✅ Sonuç sayfasında sağ üst menü yalnızca simgelerle görünür (ekran okuyucular için adları korunur)

### 1d: Mobil düzenleme ✅
- ✅ Telefonda sonuç sayfasının yana kayması düzeltildi (önce 191–245 piksel taşıyordu)
- ✅ Tablet ve küçük dizüstü genişliklerinde (768–1439 piksel) sağ üst menünün arama kutusunun üstüne binmesi düzeltildi
- ✅ "Sadece ilgili olanlar (≥ 50)" yazısı artık bölünmüyor
- ✅ Telefonda sonuç sayfası başlığı küçük logo + arama kutusu; menü yalnızca simgeler
- ✅ 320–1920 piksel arası 19 genişlikte, iki dilde ve iki temada taşma ve üst üste binme olmadığı kontrol edildi

### 1e: Kapanış ✅
- ✅ Elle kontrol yapıldı, sorun bulunmadı
- ✅ `main` dalına birleştirildi (ileri sarma / fast-forward, çakışma yok)
- ✅ `v1.0` sürüm etiketi verildi

**Aşama 1 tamamlandı (v1.0). 129 otomatik testin tamamı geçiyor.**

---

## Her aşamanın sonunda yapılacaklar
Her aşama ancak bunlar yapıldıktan sonra kapanır:
- Ekran düzeni kontrolünün (taşma, üst üste binme; telefon, tablet, masaüstü) **kalıcı test** olarak eklenmesi
- Lighthouse ölçümü (hız, erişilebilirlik, en iyi uygulamalar)
- Elle kontrol ([KONTROL_LISTESI.md](KONTROL_LISTESI.md))
- `main`'e birleştirme ve yeni sürüm etiketi (`v1.1`, `v1.2`…)

## Aşama 2: Hız ve kullanım kolaylığı ✅

### 2a: Sade görünüm ✅
- ✅ Sonuç sayfası varsayılan olarak tek sütun: arama kutusu, kaynak sekmeleri, tek satırlık özet (genel değerlendirme + sonuç sayısı, süre, tahmini isabet) ve sonuçlar; sonuçlar arama kutusunun hizasında
- ✅ Yan paneller "Perde arkası" çekmecesine taşındı: masaüstünde sağdan, telefonda alttan açılır. Sekmeler: Genel Bakış, İşlem Hattı, Zaman Çizelgesi, Kaynaklar, Sistem Günlüğü, Geçmiş. Esc, ✕ veya dışarı tıklamayla kapanır; klavyeyle kullanılabilir (← → Home End, Tab çekmecede kalır, kapanınca odak geri döner)
- ✅ Arama İçgörüleri varsayılan olarak tek satır; "Ayrıntılar" ile açılır, seçim hatırlanır
- ✅ Ana sayfa: logo, tek cümle, arama kutusu, iki düğme, en çok 4 örnek, en çok 4 son arama; kaynak ve zaman aşımı ayarları küçük dişli simgesinin arkasında
- ✅ "Panelleri yanlarda sabitle" seçeneği eski ayrıntılı düzeni geri getirir; seçim hatırlanır (varsayılan: sade görünüm)
- ✅ Hiçbir özellik silinmedi; arama, 8 kaynak, puanlama, dil ve tema aynen çalışıyor
- ✅ 320–1920 piksel arası 21 genişlikte; iki dilde, iki temada; çekmece açık / kapalı / sabit hâllerinde taşma ve üst üste binme yok
- ✅ 10 yeni test (çekmece ve sade görünüm); toplam 139 test

### 2b: Sakin tasarım ✅
- ✅ Göz yormayan palet: kırık beyaz zemin, koyu ve orta gri yazılar, çok açık kenarlıklar, gölgesiz kartlar. Tek vurgu rengi (yumuşatılmış mürdüm) yalnızca bağlantılarda, odak çerçevesinde ve seçili öğede. Koyu tema aynı mantıkla sıcak koyu gri. Logonun renkleri korundu
- ✅ Bütün yazılar en az 4,5:1 kontrastla okunuyor (otomatik ölçüm: açık temada en düşük 4,97, koyu temada 6,34)
- ✅ Sonuç kartı: küçük gri "Kaynak · adres yolu", başlık, en çok 2 satır açıklama. Bilgi satırı üzerine gelince, klavyeyle odaklanınca veya puan açılınca görünür. Puan küçük bir sayı; tıklayınca "Neden N puan?" açılır. Kaynak renkleri daha soluk ve küçük
- ✅ Üst kısım: "Tümü" + en çok sonuç veren 3 kaynak, kalanlar "Diğer ▾" listesinde; sıralama ve "Sadece ilgili olanlar" "Filtrele" düğmesinin arkasında; kısa özet satırı ("65 sonuç · 0,9 sn" + renkli değerlendirme noktası; tahmini isabet "Ayrıntılar"da); üst menüde yalnızca "Perde arkası" ve ⋯ (dil, tema, Nasıl çalışır?, GitHub); alt bilgi tek satır
- ✅ Ana sayfa: logo, tek cümle, arama kutusu, tek "Ara" düğmesi; "Şaşırt Beni" ve örnekler küçük ve soluk
- ✅ Açılır menüler için küçük bir yardımcı dosya (`js/menu.js`): Esc, dışarı tıklama, ↑ ↓, odağın düğmeye dönmesi
- ✅ Hiçbir özellik silinmedi; 320–1920 piksel, iki dil, iki tema, menüler açık / kapalı: taşma, üst üste binme ve kontrast sorunu yok
- ✅ 7 yeni test; toplam 146 test

**2a ve 2b, v1.1 olarak yayınlandı:** elle kontrol edildi, `main` dalına birleştirildi, `v1.1` sürüm etiketi verildi. 146 otomatik testin tamamı geçiyor. Aşama 2'nin aşağıdaki maddeleri sürüyor.

**v1.1 düzeltmesi: telefonda dokunma.** Gerçek telefonda "⋯" ve "Perde arkası" düğmeleri dokunuşa cevap vermiyordu. Düğmeler en az 44×44 piksel yapıldı; düğmenin içindeki simgenin dokunuşu almasının önüne geçildi; üst menü en üst katmana alındı; kaydırmayı yavaşlatan bulanık başlık arka planı düz renk yapıldı. Kalıcı dokunma testi eklendi: `tests/dokunma-testi.py` (110 kontrol).

### 2c: Paylaşılabilir link ve "Tekrar dene" ✅
- ✅ Arama yapılınca adres `?q=...` olur (Türkçe harfler kodlanır); böyle bir adresle açılan sayfa aramayı kendiliğinden başlatır
- ✅ Tarayıcının geri / ileri tuşları önceki aramaya veya ana sayfaya döner; bu sırada, dil ve tema değişince geçmişe kayıt eklenmez; `file://` ile açınca hata vermez
- ✅ Sonuç sayfasında ⋯ menüsünde "Bağlantıyı kopyala"; kopyalanınca kısa, sade bir "Kopyalandı" bildirimi
- ✅ "Tekrar dene": yalnızca hata veren veya zaman aşımına uğrayan kaynaklar yeniden sorulur, başarılı kaynaklara yeni istek gitmez. Yeni sonuçlar listeye katılır; tekilleştirme, sıralama, İçgörüler ve Perde arkası güncellenir. Puanlar değişmez
- ✅ Yalnızca hata varsa özet satırında küçük, soluk "Tekrar dene (N)"; Perde arkası > Kaynaklar'da hatalı her satırda da var
- ✅ GitHub hız sınırında düğme 60 saniye pasif, kalan süreyi yazar
- ✅ Adres okuma / yazma ve birleştirme saf fonksiyonlar: `js/share.js`, `js/retry.js`; 10 yeni test, toplam 156 test. Dokunma testi 110/110
- ✅ 320–1920 piksel, iki dil, iki tema, hata ve "Tekrar dene" görünürken: taşma, üst üste binme ve kontrast sorunu yok

### 2d: Geldikçe gösterme ve önbellek ✅
- ✅ Her kaynak cevap verince sonuçları hemen listeye eklenir; en yavaş kaynak beklenmez. Özet satırı canlı: "23 sonuç · 3 kaynak bekleniyor"
- ✅ Liste zıplamaz: sayfa aşağı kaydırılmışsa, bir sonuca odaklanılmışsa veya bir puan açıksa görülen sonuçlar yerinde kalır; yeniler puan sırasındaki yerine, görülen kısmın altına girer. Tam sıralama arama bitince, yalnızca liste zıplamayacaksa yapılır (okunuyorsa sayfanın en üstüne dönülünce)
- ✅ Genel Bakış'ta "İlk sonuç süresi"; süre ölçümleri, puanlama ve tekilleştirme aynı; bitince sonuç normal aramayla birebir aynı
- ✅ Önbellek (`js/cache.js`): kaynak + sadeleştirilmiş sorgu başına, yalnızca başarılı cevaplar; bellekte ve sessionStorage'da, 10 dakika, en çok 30 kayıt; sessionStorage yoksa yalnızca bellek
- ✅ Önbellekten gelen kaynak Kaynaklar ve Zaman Çizelgesi'nde "önbellek" diye işaretli; ağ süresi gibi sayılmaz, paralel hızlanmaya girmez
- ✅ Geri / ileri tuşu ve aynı aramayı tekrarlamak önbellekten anında gelir; ⋯ menüsünde "Yeniden ara (önbelleksiz)"; "Tekrar dene" ile gelen başarılı cevaplar da önbelleğe girer
- ✅ Gerçek internette (390 px): ilk sonuç 461 ms, tamamı 1,78 sn; önbellekli tekrar 16 ms ("yapay zeka")
- ✅ 14 yeni test, toplam 170 test; dokunma testi 110/110; 320–1920 piksel, iki dil, iki tema: taşma, üst üste binme ve kontrast sorunu yok
- ✅ Yayın öncesi iki küçük düzeltme: bütün kaynaklar önbellekten gelince özet satırı "65 sonuç · önbellekten" yazar (süre 0,0 sn yerine); telefonda kaynak sekmeleri kesilmez, sığmayan sekme "Diğer ▾" listesine geçer (ekran döndürülünce ve yazı tipleri yüklenince yeniden ölçülür)

**2c ve 2d, v1.2 olarak yayınlandı:** `main` dalına fast-forward ile birleştirildi, `v1.2` sürüm etiketi verildi ("SearchLens v1.2: paylaşılabilir link, tekrar dene, geldikçe gösterme, önbellek"). 170 otomatik test ve dokunma testi (110 kontrol) `main` üzerinde de geçiyor. Aşama 2'nin aşağıdaki maddeleri sürüyor.

### 2e: Arama kalitesi ✅
- ✅ Wikidata'da Türkçe arama: arayüz Türkçeyse veya sorguda Türkçe harf (çğıöşü) varsa Wikidata `language=tr&uselang=tr` ile sorulur, yoksa İngilizce. Önbellekte Türkçe ve İngilizce cevaplar ayrı durur (`wikidata@tr`, `wikidata@en`). Diğer 7 kaynak değişmedi. Gerçek internette: "yapay zeka" ve "kuantum bilgisayar" için Türkçe kavramlar ilk sıraya geldi (ör. "kuantum bilgisayarı", 26 → 94 puan); Türkçe arayüzde İngilizce "Turing machine" aranınca ana kavram "Turing makinesi" etiketiyle geldiği için puanı 90'dan 33'e düştü (bilinen yan etki; aşağıdaki düzeltmeyle 80'e çıktı)
- ✅ Wikidata'nın eşleşen adı: Wikidata sonucu hangi adla bulduğunu söyler ("match"). Bu ad başlıktan farklıysa sonuç bir de o adla puanlanır, yüksek olan alınır (Klasik ve BM25); sonucun altında küçük gri bir satır çıkar: "eşleşen ad: Turing machine". Diğer sonuçların puanı değişmedi. Gerçek internette Türkçe arayüzde "Turing makinesi" 33 → 80; İngilizce arayüzde "yapay zeka" aranınca "artificial intelligence" 10 → 80, "kuantum bilgisayar" aranınca "quantum computer" 26 → 79. Türkçe arayüzdeki iyileşmeler aynen duruyor (88 ve 94). Eski 90 puana tam ulaşılmadı: kalan 10 puan açıklama puanı, Türkçe açıklamada sorgunun İngilizce kelimeleri geçmiyor
- ✅ BM25 puanlaması, seçenek olarak (`js/bm25.js`): Filtrele → Puanlama: Klasik / BM25. Seçim hatırlanır; değiştirince yeni arama yapılmadan puanlar ve sıra güncellenir. Varsayılan Klasik; klasik puan ve testleri hiç değişmedi. Derlem o aramanın bütün sonuçları (başlık + açıklama); k1 = 1,2, b = 0,75; başlık açıklamadan 3 kat değerli (BM25F); Türkçe harf katlama ve ek eşleşmesi korunur. Puan 0–100'e çevrilir (ortalama uzunlukta bir başlıkta her terim bir kez geçerse 100), eşit puanlılar ham BM25 değerine göre sıralanır. "Neden N puan?" tablosu terim terim başlıkta / açıklamada kaç kez geçtiğini, nadirliği (idf) ve uzunluk etkisini gösterir
- ✅ Gerçek internette 8 aramayla karşılaştırma: ilk 5 isabeti Klasik 0,925, BM25 0,825 (Claude'un değerlendirmesi). Öneri: varsayılan Klasik kalsın. Ayrıntılar: [PUANLAMA_KARSILASTIRMA.md](PUANLAMA_KARSILASTIRMA.md)
- ✅ 12 yeni test (BM25) + 7 yeni test (eşleşen ad), toplam 193 test; dokunma testi 110/110; 320–1920 piksel, iki dil, iki tema: taşma ve üst üste binme yok

### 2f: Telefona yüklenebilir uygulama (PWA) ✅
- ✅ `manifest.json`: ad, kısa ad (SearchLens), sayfa rengi (#FAF9F6), `display: standalone`, `start_url` ve `scope` "./" (GitHub Pages'in alt klasöründe çalışır); 192 ve 512 px PNG ikon, 512 px maskable ikon. iPhone / iPad için 180 px `apple-touch-icon` ve `apple-mobile-web-app-*` etiketleri. İkonlar mevcut logodan (`assets/favicon.svg`) üretildi: `assets/icons/`
- ✅ `sw.js` (service worker): site dosyaları için önce ağ, ağ yoksa kayıtlı kopya; kimse eski sürümde takılı kalmaz. Kaynakların API cevapları ve yazı tipleri service worker'a hiç girmez (uygulamanın kendi önbelleği var). Adresteki `?q=` kayıt anahtarına girmez: her dosyanın tek kopyası tutulur
- ✅ İnternet yokken arama yapılırsa (ve bütün kaynaklar uygulamanın önbelleğinde değilse) arama başlamaz, altta sade bir mesaj çıkar: "İnternet bağlantısı yok · Bağlantı gelince yeniden ara." (EN: "No internet connection · Search again when you are back online."). Önbellekteki bir arama internetsiz de açılır
- ✅ Yeni sürüm yayınlanınca (`sw.js` içindeki `VERSION` değişince) altta küçük bir bildirim: "Yeni sürüm hazır · Yenile"; "Yenile" sayfayı bir kez yeniler ve yeni sürüme geçer. Sayfa yeniden görününce ve saatte bir yeni sürüm var mı diye bakılır
- ✅ `file://` ile açınca service worker kaydedilmez, hata da çıkmaz (`js/pwa.js`)
- ✅ Gerçek Chrome'da yerel sunucuyla `/search-lens/` alt klasöründen denendi (22 kontrol): kayıt ve kapsam, manifest ve ikonlar, Chrome'un yüklenebilirlik denetimi hatasız, sunucu kapalıyken sayfanın kayıtlı kopyadan açılması, internetsiz mesaj, API cevaplarının service worker önbelleğine girmemesi, "Yeni sürüm hazır · Yenile" akışı
- ✅ 4 yeni test, toplam 197 test

**Yayın notu:** Her yeni sürümde `sw.js` dosyasındaki `VERSION` değiştirilmeli (ör. tarih). Değişmezse kullanıcılar yine yeni dosyaları alır (önce ağ), yalnızca "Yeni sürüm hazır" bildirimi çıkmaz.

### Aşama 2 kapanış işleri
- ✅ Ekran düzeni kontrolü kalıcı test oldu: `tests/duzen-testi.py` (Python + Chrome, internet gerekmez). 21 genişlik (320–1920 px) × 2 görünüm (Türkçe + koyu, İngilizce + açık) × 15 durum = 630 ekran; yana taşma, üst menünün logo / arama kutusuyla çakışması, çekmecenin ekrana sığması, iki bildirimin üst üste binmesi ve yazı kontrastı (WCAG AA). İlk çalıştırmada gerçek bir hata buldu: telefonda "İnternet bağlantısı yok" iki satıra inince "Yeni sürüm hazır" bildiriminin altına giriyordu; iki bildirim tek sütuna alındı. Şimdi 630/630; en düşük yazı kontrastı açık temada 4,97:1, koyu temada 6,34:1
- ⬜ Lighthouse ölçümü: bu bilgisayarda Node.js yok; Lighthouse'un komut satırı sürümü Node gerektirdiği için çalıştırılamadı. Chrome'da F12 → Lighthouse sekmesiyle elle çalıştırılabilir (yerel sunucuda veya yayından sonra canlı sitede)
- ⬜ Elle kontrol (KONTROL_LISTESI 18 ve 19, özellikle gerçek telefonda uygulamayı yükleme)

**2e ve 2f, v1.3 olarak yayınlandı; Aşama 2 kapandı:** `main` dalına fast-forward ile birleştirildi, `v1.3` sürüm etiketi verildi ("SearchLens v1.3: Türkçe Wikidata, BM25 seçeneği, telefona yüklenebilir uygulama"). 197 otomatik test, dokunma testi (110 kontrol) ve düzen testi (630 ekran) `main` üzerinde de geçiyor. Service worker sürümü: `2026-12-10`. Lighthouse ölçümü ve elle kontrol açık madde olarak kaldı.

## Aşama 3: Akıllı arama ✅

### 3a: 👍 / 👎 ile gerçek isabet ✅
- ✅ Her sonuçta puanın yanında küçük 👍 (ilgili) / 👎 (ilgisiz) düğmeleri: çizgi simge, soluk gri; seçilince vurgu rengi; tekrar basınca işaret kalkar. Masaüstünde sonucun üstüne gelince / odaklanınca belirginleşir; telefonda her zaman görünür, dokunma alanı 44 piksel
- ✅ İşaretler `localStorage`'da (`al.judgments`; anahtar: sadeleştirilmiş sorgu + sonucun adresi); aynı arama tekrar yapılınca yerinde durur. Puanı ve sırayı değiştirmez
- ✅ `js/judge.js` (saf): gerçek isabet = 👍 / (👍 + 👎); puanın tahmini (≥ 50) ile kullanıcının kararı: doğru / yanlış pozitif / negatif ve uyum oranı; Klasik ve BM25 için ayrı ayrı (seçili yöntemden bağımsız); bu arama ve bütün işaretli aramalar için ayrı
- ✅ "Ayrıntılar"da: "Tahmini isabet %70 · Gerçek isabet %90 (10 işaretli sonuçtan) · Puanlamanın sana uyumu: Klasik %90 · BM25 %90"; işaret yoksa kısa ipucu
- ✅ Perde arkası → **Değerlendirme** sekmesi: bu arama ve toplam için iki yöntemin 2 × 2 tablosu, işaretli aramaların listesi, "İşaretleri temizle" (onay sorar). Paneller sabitlenince sol sütuna geçer
- ✅ Gerçek internette "Turing machine", ilk 10 sonuç Claude tarafından işaretlendi: 9 ilgili, 1 ilgisiz ("Turing machine gallery", Wikidata'da resim galerisi). Gerçek isabet %90, tahmini isabet %70 (bütün liste). Uyum: Klasik %90, BM25 %90. İlk 10 sonucun hepsi iki yöntemde de 50'nin üstünde olduğu için iki yöntem burada ayrışmıyor; ayrışması için düşük puanlı sonuçların da işaretlenmesi gerekir
- ✅ 11 yeni test, toplam 208 test (mevcut iki çekmece testinde sekme sayısı 6 → 7 olarak güncellendi); dokunma testine 👍 / 👎 eklendi (155 kontrol); düzen testine işaretli Değerlendirme sekmesi eklendi (16 durum, 672 ekran)

### 3b: Çok anlamlı aramalar, "Bunu mu kastettin?" ✅
- ✅ `js/senses.js` (saf): anlamlar aynı aramanın Wikidata cevabından (ek istek yok). Adı aramanın kendisi olan (veya arkasından "Inc.", "Records", "Cars" gibi ek gelen) kayıtlar; kişi adı, anlam ayrımı, liste, eser, köy, gemi, açıklamasız ve yılla başlayan kayıtlar sayılmaz; adıyla bulunan kayıt varsa yalnızca takma adla bulunanlar düşer; kısa ad açıklamadan en çok 2 kelime; ortak kelimeli anlamlar birleşir; en çok 4; en az 2 anlam yoksa satır çıkmaz. Kural `docs/PROJE_ACIKLAMASI.md` ve dosyanın başında yazılı
- ✅ Wikipedia anlam ayrımı sayfaları işaret olarak kullanılmadı (Türkçe Wikipedia neredeyse hiç döndürmüyor, İngilizce "yüz" için başka kelime getiriyor)
- ✅ Özet satırının altında küçük, soluk tek satır: "Bunu mu kastettin? teknoloji şirketi · meyve · record label". Bir anlama basınca sorgu + anlamın kelimeleri ile yeni arama; üstte "Anlam: meyve ✕"; ✕ asıl aramaya döner
- ✅ Adres `?q=…&from=…&sense=…`; geri / ileri, "Linki kopyala", önbellek ve "Yeniden ara (önbelleksiz)" bununla çalışır. Puanlama değişmedi
- ✅ Gerçek internette 10 arama (Türkçe arayüz): satır çıktı → apple, mercury, python, java, jaguar; çıkmadı → Turing machine, yapay zeka, yüz, kristal, linux kernel. İyi: "jaguar car company", "jaguar supercomputer", "python reptiles", "python programlama dili", "mercury record label", "mercury automobile marque" (doğru kayıt 1. sırada). Zayıf: Türkçe anlam kelimeleri İngilizce kaynaklarla eşleşmiyor ("apple meyve" ilk 5'te elma yok, "mercury gezegen" ilk 5'te Merkür yok). Gereksiz anlamlar: python → "dragon", java → "software products" ve "insects". Eksik: "yüz" (sayı, yüzmek; Wikidata'nın ilk 10 kaydında yok)
- ✅ 11 yeni test, toplam 219 test; dokunma testine anlam satırı eklendi (bir anlam, geri / ileri, ✕; 215 kontrol); düzen testine iki durum eklendi (satır ve seçili anlam; 18 durum, 756 ekran)

### 3b-2: Anlamların bilinirliği, ana sayfası ve iki dilde arama ✅
- ✅ Satır çıkacaksa tek ek istek: Wikidata `wbgetentities` (adayların kimlikleri, labels | descriptions | sitelinks, tr | en)
- ✅ Bilinirlik = Wikipedia sitelink sayısı. 10'dan az veya en bilinenin %20'sinden az olan elenir; kalanlar bilinirliğe göre sıralanır; aynı adlı canlı grupları tek anlam; en az 2 anlam yoksa satır yok. Eşik gerçek verilerle seçildi ve `docs/PROJE_ACIKLAMASI.md`'de yazılı
- ✅ Anlam adları: Türkçe arayüzde Türkçe açıklama varsa o, yoksa İngilizce
- ✅ Anlama dokununca: sonuçların üstünde sade "Bu anlamın ana sayfası" kartı (arayüz dilindeki Wikipedia, yoksa öbürü); Wikipedia (TR) Türkçe kelimeyle, İngilizce kaynaklar İngilizce kelimeyle aranır; her sonuç kendi kaynağının sorgusuyla puanlanır (puanlama dosyaları değişmedi). Adreste anlamın kimliği (`sid`); link ve geri düğmesiyle de çalışır
- ✅ Ek istek önbelleğe girer; Perde arkası'nda Kaynaklar, Zaman Çizelgesi ve Sistem Günlüğü'nde ayrı satır olarak görünür; puanlamaya ve 8 kaynağın sayımına girmez
- ✅ Gerçek internette 10 arama, önce → sonra: mercury "record label · gezegen · automobile marque · kimyasal element" → "gezegen · kimyasal element · Roman god"; java 4 anlam → "Endonezya adası · programlama dili"; jaguar 3 → "kedi türü · car company"; apple 3 → "meyve · teknoloji şirketi" (Apple Records elendi); python "programlama dili · reptiles · dragon" (değişmedi). "mercury gezegen" ilk 5'te Merkür yoktu → 1. sırada Mercury (planet) + Merkür kartı; "apple meyve" elma yoktu → Elma kartı ve elma meyvesi üzerine makaleler. Hâlâ zayıf: İngilizce kalan anlam adları (reptiles, dragon, Roman god, car company), python → dragon sonuçları, "yüz"ün eksik anlamları
- ✅ Ek düzeltme: Türkçe açıklaması olmayan anlamda Türkçe ad, trwiki sayfa adının parantezinden ("Merkür (mitoloji)" → "mitoloji"); yoksa İngilizce kalır. Gerçek veride: mercury → "Roman god" yerine "mitoloji", python → "dragon" yerine "mitoloji"; reptiles ve car company İngilizce kalıyor (sayfa adlarında parantez yok). 1 yeni test (229)
- ✅ 9 yeni test, toplam 228 test (eski 5 test yeni kurala göre yeniden yazıldı); dokunma testine ana sayfa kartı, ek istek satırı ve anlamlı paylaşılan link eklendi (230 kontrol); düzen testine Kaynaklar'da ek istek durumu eklendi (19 durum, 798 ekran)

### 3c: Önizleme ✅
- ✅ Geniş ekranda (en az 1360 piksel, fareli cihaz): fare sonucun üstünde 400 ms durunca veya klavyeyle sonuca gelince sağdaki boş alanda yapışkan, sade panel; başka sonuca geçince güncellenir, titremez; Esc kapatır
- ✅ Wikipedia sonuçlarında REST API `page/summary` ile ilk paragraf + küçük resim; diğer kaynaklarda yeni istek yok: tam açıklama, bilgi satırı, puan dökümü, "Şurada da"
- ✅ Dar ekranda ve telefonda her sonuçta silik "Önizle" düğmesi (44 piksellik dokunma alanı), önizleme sonucun içinde açılır
- ✅ Önizleme istekleri kendi önbelleğinde (10 dakika, 40 kayıt); Perde arkası'nda Kaynaklar, Zaman Çizelgesi ve Sistem Günlüğü'nde ayrı görünür; puanlanmaz, sayılmaz; hata olursa sessizce elimizdeki bilgi gösterilir. Puanlama dosyaları değişmedi
- ✅ Gerçek internette denendi: Turing machine, Yapay zekâ, Mercury (planet), Linux kernel'de ilk paragraf ve resim; Türkçe "Merkür" anlam ayrımı sayfası boş özet döndürdü → sonucun açıklaması gösterildi; telefonda (390 px) sonucun içinde, taşma yok
- ✅ 10 yeni test, toplam 239 test; dokunma testine "Önizle" düğmesi eklendi (275 kontrol); düzen testine önizleme durumu eklendi (20 durum, 840 ekran)
- ✅ Test düzeltmesi: uçtan uca "e2e2d" denemesi bazen 33/34 veriyordu. Sebep testteydi (sabit süreli gecikme yavaş makinede yetişmiyordu; açılış araması bitmeden "Yeniden ara"ya basılıyordu); test, kaynakları elle bırakan ve durumları bekleyen hâle getirildi, uygulama kodu değişmedi

### Aşama 3'ün kapanışı
- ✅ Uçtan uca testler projeye taşındı (`tests/e2e/`, 7 dosya, 171 kontrol, internetsiz); `tests/hepsini-calistir.py` bütün testleri tek komutla çalıştırıp tek özet verir
- ⬜ Elle kontrol (KONTROL_LISTESI 20–23, özellikle gerçek telefonda 👍 / 👎, "Bunu mu kastettin?" ve "Önizle")

**3a, 3b, 3b-2 ve 3c, v1.4 olarak yayınlandı; Aşama 3 kapandı:** `main` dalına fast-forward ile birleştirildi, `v1.4` sürüm etiketi verildi ("SearchLens v1.4: gerçek isabet, Bunu mu kastettin?, önizleme"). `main` üzerinde `tests/hepsini-calistir.py`: 10/10 test dosyası geçti (239 birim testi, dokunma testi 275 kontrol, düzen testi 840 ekran, uçtan uca 171 kontrol). Service worker sürümü: `2026-12-10-v1.4` (v1.3'teki telefonlarda "Yeni sürüm hazır" çıkar). Elle kontrol açık madde olarak kaldı.

## Aşama 4: Ölçüm laboratuvarı ✅

### 4a: Tekrarlı ölçüm ✅
- ✅ Perde arkası → Kaynaklar'da "Ölçüm" bölümü ("Ayrıntılar"dan da bağlantı): "5 kez ölç" yalnız ekranda bitmiş bir arama varken açık; ölçerken "Tur 3/5" ve "Durdur"; aynı anda tek ölçüm
- ✅ Her tur 8 kaynak paralel, kaynakların kendi istek ve okuma fonksiyonlarıyla; önbellek hiç kullanılmaz (okunmaz, yazılmaz; tarayıcının HTTP önbelleği de atlanır); süre `performance.now()` ile kaynak başına; turlar arası 2 sn
- ✅ 429 ve "rate limit" diyen 403 "sınır aşıldı" olarak ayrı sayılır, hata verenlerle birlikte hız hesabına girmez. Ekrandaki sonuçlar, puanlar, 👍 / 👎 ve adres değişmez. Durdurulunca biten turlar "(durduruldu, 3/5 tur)" notuyla gösterilir
- ✅ `js/stats.js` (saf): ortalama, örneklem std sapması (n − 1), medyan, en küçük, en büyük; boşsa "—", tek değerde std sapma "—"
- ✅ `js/measure.js`: tablo (Ortalama, Std sapma, Başarı; Medyan / En hızlı / En yavaş "Daha fazla" ile satır altında), en hızlı ortalama kalın + ★; 320 piksel telefonda taşma yok, iki temada kontrast ≥ 4,5. Ham veri CSV için sessionStorage'da (`al.measure`: query, lang, scoring, startedAt, rounds)
- ✅ Gerçek internette ("Turing machine", 13,4 sn): GitHub 176 ms ★, Stack Overflow 263, Wikidata 436, Hacker News 442, Wikipedia (TR) 480, Wikipedia (EN) 569, Crossref 637 (std 439,5: en tutarsız), Open Library 941; hepsi 5/5
- ✅ 10 yeni test, toplam 249 test; yeni uçtan uca test `tests/e2e/olcum.py` (35 kontrol); düzen testine ölçüm tablosu eklendi (21 durum, 882 ekran)

### 4b: İki aramayı karşılaştırma ✅
- ✅ Her bitmiş arama küçük bir kayıt bırakır (`js/compare.js`, localStorage `al.snapshots`, en fazla 20): sorgu, dil, puanlama, anlam, sayılar, tahmini ve gerçek isabet, süre, önbellekten mi, kaynak başına sayı, ilk 10 sonuç (normalize adres). Aynı sorgu + dil + puanlama (+ anlam) eskisinin yerine yazılır; 👍 / 👎 ve "Tekrar dene" kaydı günceller. `al.history` değişmedi
- ✅ Geçmiş'te kaydı olan satırda "Karşılaştır" kutusu (44 piksel); ikinci kutuyla karşılaştırma açılır. İki seçim varken diğer kutular devre dışı (seçim kendiliğinden kaybolmaz). "Ayrıntılar"da "Öncekiyle karşılaştır"
- ✅ Karşılaştırma: “A” ile “B”, özet tablosu (daha iyi değer kalın + ▲, renk yok; önbellekten gelen aramada sürede "önbellekten" notu ve "adil değil" uyarısı), kaynak başına A / B çubukları (sayılar yazılı), ilk 10'da ortak sonuçlar, Jaccard ve sıralar ("3. → 1."). Yalnız kayıtlardan çizilir: yeni istek yok, ekrandaki arama değişmez. Geçmiş temizlenince kayıtlar da silinir
- ✅ Gerçek internette "Turing machine" ile "Turing makinesi": 79 / 41 tekil sonuç, tahmini isabet %68 / %24, ilk 10'da ortak 0 (Jaccard %0); Wikipedia (EN), Open Library ve Stack Overflow Türkçe sorguya sonuç vermedi
- ✅ 12 yeni test, toplam 261 test; yeni uçtan uca test `tests/e2e/karsilastirma.py` (28 kontrol); düzen testine açık karşılaştırma eklendi (22 durum, 924 ekran)

### 4c: CSV olarak indirme ✅
- ✅ `js/csv.js` (saf): hücre kaçışı ve formül koruması (`=`, `+`, `-`, `@`, sekme, satır başı ile başlayan metnin önüne `'`; sayılar sayı kalır), Türkçede `;` ve ondalık virgül, İngilizcede `,` ve ondalık nokta, binlik ayırıcı yok, satır sonu `\r\n`, başta UTF-8 BOM (Excel Türkçe harfleri doğru okur)
- ✅ Dosya adı `searchlens-<tür>-<sorgu>-<YYYY-AA-GG-SSDD>.csv` (sorgu: Türkçe harfler sadeleşir, yalnız a-z 0-9 -, en fazla 40 karakter). İndirme Blob + `<a download>` ile; yeni istek yok, ekranda hiçbir şey değişmez; günlükte "CSV indirildi: … (n satır)"
- ✅ Üç indirme: **ölçüm** (tablonun altında; query / lang / scoring / startedAt, 40 ham satır, 8 kaynaklık özet), **sonuçlar** ("Ayrıntılar"da; süzgeç açıkken bile bütün tekil sonuçlar puan sırasıyla, 👍 = 1, 👎 = -1), **karşılaştırma** (özet satırları sayı olarak, kaynak başına A / B, ortak sonuçlar, Jaccard)
- ✅ Düğmeler telefonda en az 44 piksel; iPhone uygulamasında (PWA) indirme yerine önizleme açılabilir, hata vermez
- ✅ Gerçek internette ölçüm CSV'si ("Turing machine"): `round;source;ms;status;count`, ilk satır `1;Wikipedia (TR);308,1;ok;10`; özetteki en yavaş tek ölçüm `1246,3` ms (Open Library), binlik ayırıcı yok
- ✅ 4b düzeltmesi: "Öncekiyle karşılaştır" bağlantısı ancak 👍 / 👎 sonrası çıkıyordu (Ayrıntılar, yeni aramanın kaydı yazılmadan çiziliyordu). Kayıttan sonra Ayrıntılar yeniden çiziliyor; `karsilastirma.py`'ye 👍'suz kontrol eklendi
- ✅ 9 yeni test, toplam 270 test; yeni uçtan uca test `tests/e2e/csv.py` (29 kontrol); düzen testinde ölçüm ve karşılaştırma durumlarına CSV düğmeleri eklendi (22 durum, 924 ekran)

### Aşama 4'ün kapanışı
- ⬜ Elle kontrol (KONTROL_LISTESI 24–26, özellikle gerçek telefonda ölçüm, karşılaştırma ve iPhone uygulamasında CSV indirme; bilgisayarda CSV'yi Excel'de açma)

**4a, 4b ve 4c, v1.5 olarak yayınlandı; Aşama 4 kapandı:** `main` dalına fast-forward ile birleştirildi, `v1.5` sürüm etiketi verildi ("SearchLens v1.5: ölçüm laboratuvarı, karşılaştırma, CSV"). `main` üzerinde `tests/hepsini-calistir.py`: 13/13 test dosyası geçti (270 birim testi, dokunma testi 275 kontrol, düzen testi 924 ekran, uçtan uca 264 kontrol). Service worker sürümü: `2026-12-11-v1.5` (v1.4'teki telefonlarda "Yeni sürüm hazır" çıkar). Elle kontrol açık madde olarak kaldı.

## Aşama 5: Görsel ve video sekmeleri ✅

### 5a: Görseller sekmesi ✅
- ✅ Önce gerçek internette doğrulandı (anahtarsız, tarayıcıdan, `Access-Control-Allow-Origin: *`): **Wikimedia Commons** (`generator=search`, 20 sonuç, hepsinde lisans; 1,3–2,4 sn, en yavaşı), **NASA** (`images-api.nasa.gov`; lisans alanı yok, küçük resim `rel=preview`), **Openverse** (`api.openverse.org`; yetişkin içerik varsayılan kapalı; anahtarsız sınır kullanıcı başına **dakikada 100, günde 1000** istek). Çıkarılan kaynak yok
- ✅ `js/images.js` (saf): üç kaynağın istek adresi ve cevabı tek biçimde (başlık, kaynak sayfası, ~320 px küçük resim ve boyutu, yazar düz metin, kısa lisans adı ve bağlantısı). Commons'ta yalnız görsel dosyalar (svg dahil; video / pdf yok), "No machine-readable author" → yazar boş, kamu malında bağlantı yok. NASA: sabit "NASA — genelde kamu malı", yazar fotoğrafçı → ikinci yaratıcı → merkez. Openverse: Wikimedia'dan gelenler atılır (Commons'la çift olmasın), lisans "CC BY-NC 2.0" gibi, boyut orijinal orandan. Lisansı bilinmeyen gösterilmez
- ✅ Sonuçların üstünde **Tümü · Görseller** (tablist, klavyede ← →, telefonda 44 piksel). Görsel araması yalnız Görseller ilk açılınca başlar (aynı arama için bir kez); `?tab=images` adrese yazılır (paylaşılan link, geri tuşu). Ayrı önbellek (`al.imageCache`), "önbellekten" bilgisi
- ✅ Izgara: telefonda 2, tablette 3, bilgisayarda 4 sütun; `loading="lazy"`, `width/height` ve sabit oranlı kutu (sayfa zıplamaz); kart: resim, 2 satır başlık, kaynak, küçük puan (mevcut puanlama fonksiyonu, başlık + açıklama; puanlama koduna dokunulmadı), "Yazar · Lisans". Kırık resim → "Görsel yüklenemedi"; sonuç yoksa "Bu arama için görsel bulunamadı."; bir kaynak hata verirse diğerleri gösterilir
- ✅ Perde arkası: Kaynaklar'da ayrı "Görsel kaynakları", Zaman Çizelgesi'nde ayrı "Görsel istekleri", Sistem Günlüğü'nde istek / cevap. 8 metin kaynağının sayıları, özet satırı, İçgörüler, ölçüm, karşılaştırma ve CSV değişmez
- ✅ Gerçek internette (Türkçe arayüz): "moon" 60 görsel, 1,37 sn (Commons 20, NASA 20, Openverse 20); "kedi" 34 görsel, 483 ms (Commons 20, NASA 1, Openverse 13; 7'si Wikimedia'dan geldiği için atıldı). Kırık resim yok
- ✅ 9 yeni test, toplam 279 test; yeni uçtan uca test `tests/e2e/gorseller.py` (35 kontrol); dokunma testine sekmeler (310 kontrol); düzen testine "images" durumu (23 durum, 966 ekran)

### 5b: Videolar sekmesi ✅
- ✅ Önce gerçek internette doğrulandı ("moon", "Turing machine", "kedi"; anahtarsız, `Access-Control-Allow-Origin: *`): **Commons** `gsrsearch="<q> filetype:video"` ile yalnız video dosyaları döner; küçük resim `iiurlwidth=320` ile `thumburl`, **süre** `iiprop=size` içindeki `duration` (saniye), lisans `extmetadata`'dan. `.ogv` dosyalarının türü `application/ogg` (video/* değil): bunlar için `iiprop=mediatype` → `VIDEO` kontrolü kullanıldı (aynı türdeki `.ogg` ses dosyaları `AUDIO`, atılır). **NASA** `media_type=video`: küçük resim `links` içinde `rel=preview` (~thumb.jpg), **süre vermiyor** (kartta süre yok). "Turing machine" ve "kedi" için NASA'da video yok. Internet Archive eklenmedi (filtresiz)
- ✅ `js/videos.js` (saf, `js/images.js` yardımcılarını kullanır): ortak biçim + `duration`; süre biçimi 0:07 / 3:25 / 1:02:03; lisans kuralları 5a ile aynı
- ✅ **Tümü · Görseller · Videolar**: Videolar ilk açılışta bir kez arar, `?tab=videos`, geri tuşu, ayrı önbellek (`al.videoCache`); Görseller ↔ Videolar birbirinin aramasını tekrarlamaz. `app.js`'teki 5a kodu iki tür için ortak hâle getirildi (davranış aynı; 5a testleri yeşil)
- ✅ Kart: 5a ızgarası, ortada ▶ (aria-hidden), köşede süre rozeti (ekran okuyucu "Süre 3:25" okur). `<video>` yok, otomatik oynatma yok; tıklayınca kaynaktaki sayfa yeni sekmede. Kırık küçük resim → yer tutucu; boş sonuç "Bu arama için video bulunamadı."
- ✅ Perde arkası: "Video kaynakları", "Video istekleri", Sistem Günlüğü satırları. 8 metin kaynağı ve 5a görselleri değişmez
- ✅ Gerçek internette: "moon" 40 video, 1,53 sn (Commons 20, NASA 20); "kedi" 20 video (yalnız Commons); "Turing machine" 2 video. Kırık küçük resim yok
- ✅ 7 yeni test, toplam 286 test; yeni uçtan uca test `tests/e2e/videolar.py` (34 kontrol); `gorseller.py` üç sekmeye güncellendi; dokunma testine Videolar sekmesi (330 kontrol); düzen testine "videos" durumu (24 durum, 1008 ekran)

### 5c: Yazar satırı temizliği ✅
- ✅ Commons yazarından kullanıcı tartışma bağlantısının kalıntısı ("( talk )", "(Diskussion)", "(tartışma)" …) ve uçlardaki boşluk / noktalama silinir; emoji kalır. Örnek: "Golly: The Golly Gang Videoaufnahme: PantheraLeo1359531 😺 ( talk )" → "… PantheraLeo1359531 😺"
- ✅ Kartta yazar en fazla 2 satır (CSS line-clamp), tam metin `title`'da ve sayfada (ekran okuyucu tamamını okur). Yazar sınırı 120'den 300 karaktere çıktı: NASA SVS yazarı (127 karakter) artık "…/Ia" diye yarıda kesilmiyor. Görseller ve Videolar ikisinde de
- ✅ 3 yeni test, toplam 289 test; düzen testinde "images" / "videos" durumlarında uzun yazar 2 satırı geçmiyor

### Aşama 5'in kapanışı
- ⬜ Elle kontrol (KONTROL_LISTESI 27–28, özellikle gerçek telefonda Görseller / Videolar sekmeleri, lisans bağlantıları, kartın kaynaktaki sayfayı yeni sekmede açması ve geri tuşu)

**5a, 5b ve 5c, v1.6 olarak yayınlandı; Aşama 5 kapandı:** `main` dalına fast-forward ile birleştirildi, `v1.6` sürüm etiketi verildi ("SearchLens v1.6: görseller ve videolar"). `main` üzerinde `tests/hepsini-calistir.py`: 15/15 test dosyası geçti (289 birim testi, dokunma testi 330 kontrol, düzen testi 1008 ekran, uçtan uca 333 kontrol). Service worker sürümü: `2026-12-11-v1.6` (v1.5'teki telefonlarda "Yeni sürüm hazır" çıkar). Elle kontrol açık madde olarak kaldı.

## Aşama 6: Sunucu ve yapay zekâ ⏭ Atlandı (ücretli servis ve hesap gerektirdiği için; isteğe bağlı, ileride yapılabilir)
- ⬜ Sunucu tarafı (ör. Cloudflare Worker) ve yapay zekâ özellikleri
- Kural: API anahtarı koda yazılmayacak; kullanım sınırı konacak

## Aşama 7: Ses ✅

### 7a: Sesli arama ✅
- ✅ Arama kutusunda 🎤 düğmesi (44 piksel, iki dilde ad, dinlerken `aria-pressed`). Ses tanımayı tarayıcı yapar (`SpeechRecognition` / `webkitSpeechRecognition`); destek yoksa (ör. Firefox) düğme hiç çıkmaz
- ✅ Dil arayüzü izler: TR → tr-TR, EN → en-US. Konuşurken kelimeler kutuya yazılır; cümle kesinleşince arama kendiliğinden başlar
- ✅ Dinlerken kutunun altında "Dinleniyor…" (canlı bölge, yalnız renk değil). Tekrar basınca, Esc ile veya 8 saniye ses gelmezse durur; yeni arama ve ana sayfa da durdurur
- ✅ Sade hata mesajları iki dilde: "Mikrofon izni verilmedi", "Ses duyulmadı", "Ses tanıma için internet gerekli", "Mikrofon bulunamadı" ve genel bir mesaj; sayfa donmaz
- ✅ İlk kullanımda bir kez: "Ses tanımayı tarayıcın yapar; Chrome'da ses Google'a gönderilir." (düğmenin ipucunda her zaman)
- ✅ Sistem Günlüğü: "Sesli arama başladı / bitti: “…” / hatası: …"
- ✅ Çok dar telefonlarda (< 360 piksel) sonuç sayfasındaki yuvarlak arama simgesi gizlenir (klavyenin Ara tuşu arar), yazı alanı daralmasın diye
- ✅ Saf kısımlar `js/voice.js`; 5 yeni birim testi (294), `tests/e2e/sesli-arama.py` (35 kontrol, sahte ses tanıma), dokunma testi 365/365, düzen testi 26 durum 1092/1092

### 7b: Sesli okuma ✅
- ✅ Her sonucun altında, "Önizle"nin yanında küçük 🔊 **Oku** düğmesi (telefonda 46 piksellik dokunma alanı; geniş ekranda da görünür). Başlığı ve açıklamayı tarayıcının sesiyle okur (`speechSynthesis`); okurken ■ **Durdur**. Destek yoksa düğme hiç çıkmaz
- ✅ Aynı anda tek okuma: başka bir kartın "Oku"su öncekini durdurur; yeni arama, Görseller / Videolar sekmesi, ana sayfa ve sayfadan çıkış da durdurur
- ✅ Ses dili metne göre: Wikipedia (TR) veya Türkçe harf (çğıöşü) → tr-TR, yoksa en-US. O dilde ses yoksa varsayılan ses (hata yok)
- ✅ HTML ve "…" kalıntıları temizlenir, en çok ~600 karakter (cümle sonunda veya boşlukta kesilir); uzun metin 200 karakterlik parçalarla okunur (bazı tarayıcılar uzun tek parçada susuyor)
- ✅ Telefonda ilk dokunuşun kaybolmaması için düğme dokunuşta odak almaz (odak kartın bilgi satırını açıp düğmeyi kaydırıyordu); klavyeyle yine ulaşılır
- ✅ Sistem Günlüğü: "Sesli okuma başladı (tr-TR): “…” / bitti / durduruldu"
- ✅ Saf kısımlar `js/speak.js`; 7 yeni birim testi (301), `tests/e2e/sesli-okuma.py` (18 kontrol, sahte ses), dokunma testi 395/395, düzen testi 27 durum 1134/1134

### Aşama 7'nin kapanışı
- ⬜ Elle kontrol (KONTROL_LISTESI 29–30, özellikle **gerçek mikrofon ve ses**: masaüstü Chrome'da ve iPhone Safari'de mikrofon / konuşma tanıma izni, Türkçe ve İngilizce tanıma, 8 saniye sessizlik, izin reddi ve mikrofonsuz durum; sesli okumada Türkçe ve İngilizce sesler, Durdur, tek okuma). Otomatik testler sahte ses tanıma ve sahte sesle çalışır; ekransız Chrome'da mikrofon izni ve ses çıkışı yoktur

**7a ve 7b, v1.7 olarak yayınlandı; Aşama 7 kapandı:** `main` dalına fast-forward ile birleştirildi, `v1.7` sürüm etiketi verildi ("SearchLens v1.7: sesli arama ve sesli okuma"). `main` üzerinde `tests/hepsini-calistir.py`: 17/17 test dosyası geçti (301 birim testi, dokunma testi 395 kontrol, düzen testi 1134 ekran, uçtan uca 386 kontrol). Service worker sürümü: `2026-12-12-v1.7` (v1.6'daki telefonlarda "Yeni sürüm hazır" çıkar). Aşama 6 (sunucu ve yapay zekâ) ücretli servis ve hesap gerektirdiği için atlandı; isteğe bağlı olarak ileride yapılabilir. Elle kontrol açık madde olarak kaldı.

## Kapanış ✅
- ✅ Daha kaliteli ses seçimi: o dilin sesleri arasında önce adında Enhanced / Premium / Gelişmiş / Neural / Natural geçen, sonra cihazdaki (localService), sonra ilk ses; ses listesi ilk anda boşsa `voiceschanged` en çok 1 sn beklenir. 2 yeni birim testi (303). Kontrol listesine iPhone'da "Gelişmiş" ses indirme ipucu (30.10)
- ✅ Lighthouse "önce" ölçümü denendi: PageSpeed Insights API anahtarsız kullanımda günlük kota dolu döndü (HTTP 429, 1'er dakika arayla 3 deneme), bu yüzden Lighthouse düzeltmeleri yapılmadı; ölçüm elle yapılacak: [LIGHTHOUSE.md](LIGHTHOUSE.md)
- ✅ README son hâli: kısa tanıtım (TR + EN), canlı site, Aşama 1–7 özellikleri, "neden sunucu / API anahtarı yok", kaynak tabloları (8 metin + görsel + video), testler, sürüm geçmişi v1.0 → v2.0
- ✅ Yeni ekran görüntüleri `docs/img/` (sabit örnek cevaplarla, internetsiz): masaüstü sonuçlar, telefon sonuçlar (koyu tema), zaman çizelgesi, ölçüm tablosu, karşılaştırma, Görseller; eski `screenshot.png` kaldırıldı
- ✅ v2.0: final sürüm
- ✅ Lighthouse (v2.0, pagespeed.web.dev, 12 Aralık 2026): **mobil** Performance 99 · Accessibility 98 · Best practices 100 · SEO 100; **masaüstü** 100 · 100 · 100 · 100. Ayrıntı: [LIGHTHOUSE.md](LIGHTHOUSE.md)

## Aşama 8: Gemini renkleri ve "match" etiketi (v2.1, `asama-8-gemini` dalı)
- ✅ Yalnızca görünüm ve görünen metinler değişti; arama mantığı, puan hesabı, eşik (50), sesli arama, Görseller / Videolar, ölçüm laboratuvarı, önbellek, PWA ve paylaşılabilir link aynı
- ✅ Gemini'nin açık temasına benzer palet (yalnız CSS tokenları): arka plan `#F8FAFD`, kartlar `#FFFFFF`, arama kutusu / hover `#F0F4F9`, ana renk `#0B57D0` (hover `#0842A0`), mor ikon `#9B72CB`, mor yazı `#7248B9`, metin `#1F1F1F` / `#444746`, kenarlık `#E1E5EA` / `#C4C7C5`; koyu tema `#131314` / `#1E1F20` / `#E3E3E3`. Bütün metin / arka plan çiftleri ≥ 4.5:1 (ikonlar ≥ 3:1); logo degradesi açık zeminde ~3.4:1 (logo, WCAG kontrast kuralı dışında)
- ✅ Logo (büyüteç + "SearchLens") `#4285F4 → #9B72CB → #D96570` degradesiyle yeniden renklendirildi; favicon, PWA ikonları (180 / 192 / 512 / maskable 512) ve theme-color yeni palette
- ✅ "score" yerine "match", değer yüzde: "100% match", "Why a 100% match?", "Best match", "Strong matches only (≥ 50%)", "Avg match" (TR: "%100 eşleşme", "Neden %100 eşleşme?", "En iyi eşleşme", "Yalnız güçlü eşleşmeler (≥ %50)", "Ort. eşleşme"); README ve "How it works" güncellendi
- ✅ Service worker sürümü `2026-12-23-v2.1`; CSS / JS bağlantılarına `?v=2.1`
- ✅ Testler: 303 birim testi, dokunma testi 395/395, düzen testi 1134/1134, uçtan uca 386/386 (yalnızca metni değişen beklentiler güncellendi)
- ✅ Lighthouse (yerel, Lighthouse 13.9.1, Python sunucusu, sıkıştırmasız): v2.0 ve v2.1 aynı: mobil 77 · 98 · 100 · 100, masaüstü 99 · 98 · 100 · 100; renk kontrastı denetimi geçti. Ayrıntı: [LIGHTHOUSE.md](LIGHTHOUSE.md)

---

## Doğrulananlar
- ✅ GitHub Pages ayarı kontrol edildi: "Deploy from a branch", **Branch: main / (root)**. Canlı site yalnızca `main` dalından yayınlanır; geliştirme dalına gönderilen değişiklikler canlı siteyi etkilemez.

## Açık konular
- Sayfa düzeni artık kalıcı bir testte: `tests/duzen-testi.py` (Aşama 2 kapanış işi). Lighthouse ölçümü Node.js olmadığı için henüz yapılmadı.
