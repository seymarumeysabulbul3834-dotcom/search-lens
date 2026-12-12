# SearchLens kontrol listesi

Her değişiklikten **sonra** bu listeyi baştan sona dene. Bir madde çalışmıyorsa değişikliği birleştirmeden (merge) önce düzelt.

Nasıl kullanılır:
- Kutuları kendi kopyanda işaretle (`[ ]` → `[x]`) ya da sadece gözünle takip et.
- "Beklenen" sütunu ne görmen gerektiğini söyler.
- Bir şey bozuksa `F12` → **Console** sekmesine bak. Kırmızı hata satırı ve dosya adı orada yazar.

> **Not:** GitHub, giriş yapmadan dakikada yaklaşık 10 aramaya izin verir. Hızlı arka arkaya arama yaparsan GitHub satırında "rate limit" hatası görmen **normaldir**, bozukluk değildir.

---

## 0. Otomatik testler (önce bunu yap)

| # | Adım | Beklenen |
|---|---|---|
| [ ] 0.1 | `tests/index.html` dosyasına çift tıkla | Üstte yeşil bir kutu: "Tüm testler geçti (303/303)" |
| [ ] 0.2 | Kırmızı test var mı bak | Hiç kırmızı (✗) satır yok |
| [ ] 0.3 | Terminalde `python tests/dokunma-testi.py` çalıştır (Python 3 ve Google Chrome gerekir) | Son satır "395/395 checks passed". Telefon gibi dokunarak ⋯, "Perde arkası", "Filtrele", "Diğer ▾", puan, 👍 / 👎 ve "Bunu mu kastettin?" satırını (bir anlam, ana sayfa kartı, geri / ileri, ✕, anlamlı paylaşılan link), "Önizle" düğmesini, "Tümü · Görseller · Videolar" sekmelerini, 🎤 düğmesini ve 🔊 "Oku" düğmesini dener; her birinin açıldığını, en az 44×44 piksel olduğunu (veya 44 piksellik dokunma alanı olduğunu) ve üstünü başka bir katmanın örtmediğini kontrol eder |
| [ ] 0.4 | Terminalde `python tests/duzen-testi.py` çalıştır (Python 3 ve Google Chrome gerekir, internet gerekmez; yaklaşık 8 dakika) | Son satır "1134/1134 screens passed". Sayfayı 320–1920 piksel arası 21 genişlikte, Türkçe + koyu ve İngilizce + açık temada, 27 durumda (ana sayfa, sonuçlar, puan açıklaması, BM25, çekmece sekmeleri, işaretli Değerlendirme sekmesi, sabit paneller, menüler, ayarlar, hata veren kaynak, bildirimler, "Bunu mu kastettin?" satırı, ana sayfa kartıyla seçili anlam, Kaynaklar'daki ek istek, önizleme paneli / sonucun içindeki önizleme, bütün satırları açık ölçüm tablosu, uzun adlı iki aramanın açık karşılaştırması, uzun başlıklı ve kırık resimli Görseller ve Videolar sekmeleri, 🎤 dinlerken, sesli arama hata mesajı ve 🔊 okurken) açar; yana taşma, üst üste binme ve yazı kontrastını (en az 4,5:1) kontrol eder |
| [ ] 0.5 | Terminalde `python tests/e2e/onizleme.py` gibi bir uçtan uca testi çalıştır (Python 3 ve Google Chrome gerekir, internet gerekmez) | Son satır "26/26 checks passed". `tests/e2e/` içinde 14 dosya var (link ve tekrar dene, geldikçe gösterme ve önbellek, BM25, sekmeler ve özet satırı, 👍 / 👎, PWA, önizleme, ölçüm, karşılaştırma, CSV indirme, görseller, videolar, sesli arama, sesli okuma); her biri sayfayı kullanıcı gibi kullanır, toplam 386 kontrol |
| [ ] 0.6 | Terminalde `python tests/hepsini-calistir.py` çalıştır (yaklaşık 15 dakika; `--hizli` ile düzen testi atlanır, yaklaşık 3 dakika) | Birim, dokunma, düzen ve bütün uçtan uca testler sırayla çalışır; en sonda tek özet tablo ve "17/17 test dosyası geçti" |

Kırmızı satır varsa: o satırın adı hangi davranışın değiştiğini söyler. Bilerek yapılmış bir değişiklik mi, yoksa yanlışlıkla bozulan bir şey mi, karar ver.

---

## 1. Sayfanın açılması

| # | Adım | Beklenen |
|---|---|---|
| [ ] 1.1 | `index.html` dosyasına çift tıkla | Ortada logo, altında tek cümlelik açıklama, arama kutusu ve tek bir "Search" düğmesi; yanında küçük, soluk "Surprise me"; sağ üstte yalnızca **⋯** |
| [ ] 1.2 | `F12` → Console | Kırmızı hata yok |
| [ ] 1.3 | Sağ üstteki **⋯** | Açılan menüde: dil (**TR \| EN**), tema ("Switch to dark theme"), "How it works", "GitHub". "Behind the scenes" düğmesi yalnızca sonuç sayfasında |
| [ ] 1.4 | "Try:" satırı | En çok 4 örnek arama düğmesi; altında küçük dişli simgesi (ayarlar) |
| [ ] 1.5 | Sekme başlığı ve simgesi | "SearchLens: behind the scenes of a search" ve büyüteç simgesi |

## 2. Arama yapmak

| # | Adım | Beklenen |
|---|---|---|
| [ ] 2.1 | Kutuya `Turing machine` yaz, Enter'a bas | Sonuç sayfasına geçer; sonuç satırında "Searching 8 sources…" yazar |
| [ ] 2.2 | Arama bitince | Sonuçların üstünde kısa satır: küçük renkli nokta + "79 results · 0.9 s"; sağda "Details". Noktanın üzerine gelince "Strong / Mixed / Weak results" |
| [ ] 2.3 | "Details" aç | İlk satır: "Strong results · … results from X of 8 sources (… seconds) · estimated precision …%" |
| [ ] 2.4 | Sonuçlar | Her sonuçta: küçük gri "Kaynak · adres yolu", başlık, en çok 2 satır açıklama, sağda küçük puan sayısı. Sonuçlar arasında çizgi yok, boşluk var |
| [ ] 2.5 | Açıklamada aranan kelimeler | Kalın/vurgulu görünür |
| [ ] 2.6 | Bir sonuç başlığına tıkla | Site **yeni sekmede** açılır |
| [ ] 2.7 | Arama kutusundaki ✕ | Kutuyu temizler |
| [ ] 2.8 | "Surprise me" (ana sayfada, küçük yazı) | Rastgele bir örnek aramayı çalıştırır |
| [ ] 2.9 | Örnek arama düğmesine tıkla (ana sayfada) | O aramayı çalıştırır |
| [ ] 2.10 | Arama sürerken tekrar Enter'a bas | İkinci arama başlamaz (düğmeler pasif) |

## 3. Sonuçları süzmek ve sıralamak

| # | Adım | Beklenen |
|---|---|---|
| [ ] 3.1 | Sekmeler | "All" + en çok sonuç veren 3 kaynak, yanlarında sonuç sayısı; kalan kaynaklar "More ▾" listesinde |
| [ ] 3.2 | Bir kaynağa tıkla; sonra "More ▾" listesinden bir kaynak seç | Sadece o kaynağın sonuçları; listeden seçilince düğmede o kaynağın adı yazar |
| [ ] 3.3 | "Filter" → "Sort: source" seç | Sonuçlar kaynağa göre gruplanır |
| [ ] 3.4 | "Filter" → "Relevant only (≥ 50)" işaretle | 50 altı puanlı sonuçlar gizlenir; "Filter" düğmesinde küçük bir nokta belirir |
| [ ] 3.5 | Bir sonucun puan sayısına tıkla | "Why N points?" tablosu açılır: 5 satır, toplamı puana eşit (yuvarlama farkı olabilir); bilgi satırı (kelime, tarih, oy, kaynaktaki sırası) da görünür. Tekrar tıklayınca kapanır |
| [ ] 3.6 | Aynı adres iki kaynaktan gelirse | Tek sonuç; sonucun üzerine gelince bilgi satırında "also in: …" yazısı |

## 4. Perde arkası: Genel Bakış, İşlem Hattı, Geçmiş

Sonuç sayfasında sağ üstteki **Behind the scenes** düğmesine bas; bu sekmeler çekmecede.

| # | Adım | Beklenen |
|---|---|---|
| [ ] 4.1 | Overview | 6 kart: Total time, Unique results, Estimated precision, Sources succeeded, Parallel speed-up, Fastest source |
| [ ] 4.2 | Processing pipeline | 6 aşama, her birinde çubuk ve süre |
| [ ] 4.3 | Search history | Son arama en üstte; tıklayınca aynı arama tekrar yapılır |
| [ ] 4.4 | History → "Clear" | Geçmiş silinir, "No searches yet." yazar |

## 5. Perde arkası: Zaman Çizelgesi, Kaynaklar, Sistem Günlüğü

| # | Adım | Beklenen |
|---|---|---|
| [ ] 5.1 | Timeline sekmesi | Her kaynak için renkli çubuk ve süre, altta zaman ekseni |
| [ ] 5.2 | Bir çubuğun üzerine gel | Ayrıntı kutusu: başlangıç, ilk bayt, indirme, işleme, toplam |
| [ ] 5.3 | Klavyeyle `Tab` ile çubuğa gel | Aynı ayrıntı kutusu açılır |
| [ ] 5.4 | Sources sekmesi | Her kaynak için HTTP, 1st byte, Size, Results, Matches, Avg score, Relevant |
| [ ] 5.5 | System log sekmesi | Zaman damgalı satırlar: istek gönderildi, cevap geldi, birleştirme, sıralama, "Done" |
| [ ] 5.6 | System log → "Clear" | Günlük temizlenir |

## 6. Ayarlar

| # | Adım | Beklenen |
|---|---|---|
| [ ] 6.1 | Dişli simgesi (ana sayfada butonların altında, sonuç sayfasında arama kutusunun yanında) | Üzerine gelince "8 sources · 8 s timeout"; tıklayınca kaynak düğmeleri ve Timeout seçimi |
| [ ] 6.2 | Bir kaynağı kapat, arama yap | O kaynak sorgulanmaz, yazı "7 sources" olur |
| [ ] 6.3 | Bütün kaynakları kapat, arama yap | "Select at least one source." uyarısı, arama yapılmaz |
| [ ] 6.4 | Timeout'u 3 s yap, arama yap | Yavaş kaynaklar "timeout" olarak görünebilir, diğerleri çalışır |
| [ ] 6.5 | Ayarları geri al (8 kaynak, 8 s) | |

## 7. Hatırlama (localStorage)

| # | Adım | Beklenen |
|---|---|---|
| [ ] 7.1 | Bir kaynağı kapat, sayfayı `F5` ile yenile | Kaynak hâlâ kapalı |
| [ ] 7.2 | Birkaç arama yap, sayfayı yenile | Ana sayfada "Recent" satırında önceki aramalar (en çok 4) |
| [ ] 7.3 | Kaynağı tekrar aç | |

## 8. Diğer

| # | Adım | Beklenen |
|---|---|---|
| [ ] 8.1 | Arama kutusu dışındayken `/` tuşuna bas | İmleç arama kutusuna gider |
| [ ] 8.2 | ⋯ → "How it works" | Açıklama penceresi açılır |
| [ ] 8.3 | Pencerenin dışına tıkla veya ✕ | Pencere kapanır |
| [ ] 8.4 | Sonuç sayfasında logoya tıkla | Ana sayfaya döner, kutu boşalır |
| [ ] 8.5 | Alt bilgideki "How it works" | Aynı pencere açılır |

## 9. Ekran boyutları

`F12` → sol üstteki telefon/tablet simgesi (Device toolbar) ile genişliği değiştir.

| # | Genişlik | Beklenen |
|---|---|---|
| [ ] 9.1 | 1440 px (masaüstü) | Tek sütun, sonuçlar arama kutusunun hizasında; sağ üstte "Behind the scenes" ve ⋯, arama kutusuna değmiyor. "Panelleri yanlarda sabitle" açıkken üç sütun |
| [ ] 9.2 | 1100 px (küçük dizüstü) | Sağ üst menü arama kutusunun üstüne binmiyor |
| [ ] 9.3 | 768 px (tablet) | Menü kendi satırında; tek sütun sonuçlar; çekmece sağdan açılır |
| [ ] 9.4 | 375 px ve 360 px (telefon) | Her şey alt alta, **yatay kaydırma yok**; kaynak sekmeleri kendi satırında yana kayar; menü yalnızca simgeler; çekmece alttan açılır |
| [ ] 9.5 | 360 px, Türkçe | "SearchLens'te Ara" tek satır; "Sadece ilgili olanlar (≥ 50)" bölünmüyor |

---

## 10. Önce / sonra karşılaştırması

Büyük bir değişiklikten **önce** bu aramaları yap ve ilk 5 sonucu yaz. Değişiklikten **sonra** tekrarla ve karşılaştır.

> Sitelerin kendi sonuçları zamanla değişebilir. Bu yüzden karşılaştırmayı aynı gün içinde yap. Kesin karşılaştırma için asıl güvence `tests/index.html` sayfasıdır, çünkü o sabit örnek verilerle çalışır ve internete bağlanmaz.

**Tarih / dal:** ____________

| Arama | 1. sonuç (kaynak · puan) | 2. | 3. | 4. | 5. |
|---|---|---|---|---|---|
| `Turing machine` | | | | | |
| `apple` | | | | | |
| `yapay zeka` | | | | | |

---

## 11. Dil (TR | EN), Aşama 1a

Yukarıdaki maddeler İngilizce metinlerle yazıldı. Türkçe modda aynı yerlerde Türkçe karşılıklarını görmen gerekir.

| # | Adım | Beklenen |
|---|---|---|
| [ ] 11.1 | Kayıtlı seçim yokken sayfayı ilk kez aç | Arayüz İngilizce, **EN** düğmesi seçili |
| [ ] 11.2 | ⋯ → **TR**'ye bas | Bütün arayüz Türkçe: "Ara", "Şaşırt Beni", dişlinin üzerine gelince "8 kaynak · 8 sn zaman aşımı" |
| [ ] 11.3 | Ana sayfadaki örnek aramalar | TR modunda Türkçe örnekler ("Turing makinesi", "yapay zekâ"…), EN modunda İngilizce örnekler |
| [ ] 11.4 | Sayfayı `F5` ile yenile | Seçtiğin dil korunur |
| [ ] 11.5 | TR modunda `yapay zeka` ara | Kısa satır "… sonuç · … sn"; "Ayrıntılar" içinde "8 kaynağın 8 tanesinden … sonuç", kartlar ("Toplam süre", "Tahmini İsabet"…), sekmeler (Zaman Çizelgesi, Kaynaklar, Sistem Günlüğü) Türkçe |
| [ ] 11.6 | Bir sonuçta "Neden N puan?" | Tablo Türkçe: "Başlıkta terim kapsaması", "Evet/Hayır", "Kaynakta 10 sonuç içinde 1. sırada" |
| [ ] 11.7 | Sonuçların altındaki bilgi satırları | "… kelime · son düzenleme …", "Yazar: …", "Etiketler: …", "… oy · … cevap" |
| [ ] 11.8 | Ayarlarda bir kaynak düğmesinin üzerine gel | Açıklama Türkçe (ör. "Kitap kataloğu — openlibrary.org") |
| [ ] 11.9 | Sonuç sayfasındayken **EN**'e bas | Her şey İngilizceye geçer, **arama tekrar yapılmaz**, puanlar aynı kalır |
| [ ] 11.10 | Sonuçların başlıklarına ve açıklamalarına bak | Hiçbiri çevrilmez, kaynaktan geldiği dilde kalır |
| [ ] 11.11 | Arama sürerken dil değiştir | "Aranıyor…" / "bekliyor" yazıları anında değişir, arama normal biter |
| [ ] 11.12 | İngilizcede tekil sayılar | "1 answer", "1 comment", "1 edition" ("1 answers" değil) |
| [ ] 11.13 | Sistem Günlüğü | Yeni satırlar seçili dilde; dil değişince "Dil: Türkçe" / "Language: English" satırı eklenir. Eski satırlar yazıldıkları dilde kalır (bu bilerek böyle) |
| [ ] 11.14 | Sekme başlığı | Arama yapınca "… – SearchLens"; ana sayfada seçili dilde başlık |

## 12. Arama İçgörüleri, Aşama 1b

| # | Adım | Beklenen |
|---|---|---|
| [ ] 12.1 | `Turing machine` ara | Kısa satırın başında yeşil / sarı / kırmızı nokta ("Strong / Mixed / Weak results"); "Details" ile tam özet açılır |
| [ ] 12.2 | Paneldeki cümleler | "… of … results look relevant (score ≥ 50). Best score: …" ve "… of 8 sources answered" |
| [ ] 12.3 | Puan dağılımı çubuğu | Üç renk (yüksek / orta / düşük) ve sayıları; sayıların toplamı sonuç sayısına eşit |
| [ ] 12.4 | "Most relevant sources" altındaki bir kaynağa tıkla | Sonuçlar yalnızca o kaynağa süzülür, üstteki sekme de seçilir |
| [ ] 12.5 | "Details" / "Hide details" | Ayrıntılar açılır / kapanır; sayfa yenilense de seçim korunur. Varsayılan: kapalı (tek satır) |
| [ ] 12.6 | GitHub hız sınırına takılınca (art arda çok arama) | Panelde "No answer: GitHub" ve hız sınırı önerisi |
| [ ] 12.7 | Dil değiştir | Panel yeniden arama yapılmadan diğer dile geçer |
| [ ] 12.8 | İlk arama (telefon ve masaüstü) | Ayrıntılar kapalı başlar, kısa satırda değerlendirme noktası görünür |

## 13. Tema, Aşama 1c

| # | Adım | Beklenen |
|---|---|---|
| [ ] 13.1 | ⋯ → "Switch to dark theme" | Sayfa koyu temaya geçer; menüdeki yazı "Switch to light theme" olur |
| [ ] 13.2 | Sayfayı yenile | Koyu tema korunur, açılırken beyaz parlama olmaz |
| [ ] 13.3 | Koyu temada arama yap | Sonuçlar, paneller, zaman çizelgesi, ayrıntı kutusu ve "How it works" penceresi okunaklı |
| [ ] 13.4 | ⋯ → "Switch to light theme" | Açık temaya döner |
| [ ] 13.5 | Menüdeki tema yazısı (TR ve EN) | "Switch to dark theme" / "Koyu temaya geç" |

## 14. Sade görünüm ve "Perde arkası" çekmecesi, Aşama 2a

| # | Adım | Beklenen |
|---|---|---|
| [ ] 14.1 | Arama yap | Sonuç sayfası tek sütun; yan paneller görünmez; sağ üstte "Behind the scenes" düğmesi |
| [ ] 14.2 | "Behind the scenes"e bas (masaüstü) | Çekmece sağdan kayar; arkası kararır; ilk sekme seçili ve odakta |
| [ ] 14.3 | Sekmeler | Overview, Pipeline, Timeline, Sources, System log, History; içerikleri eskisiyle aynı |
| [ ] 14.4 | Bir sekmedeyken `←` `→` `Home` `End` | Sekmeler arasında geçer |
| [ ] 14.5 | Çekmece açıkken `Tab` ile ilerle | Odak çekmecenin içinde döner, arkadaki sayfaya geçmez |
| [ ] 14.6 | `Esc` | Çekmece kapanır, odak düğmeye döner |
| [ ] 14.7 | Çekmecenin dışına (karartılmış alana) tıkla, sonra ✕ | Her ikisinde de kapanır |
| [ ] 14.8 | Telefonda (≤ 720 px) düğmeye bas | Çekmece alttan açılır, ekranın çoğunu kaplar, içi kaydırılabilir |
| [ ] 14.9 | Çekmecede "Pin panels to the sides" işaretle | Eski ayrıntılı düzen: solda Overview / Pipeline / History, sağda Timeline / Sources / System log |
| [ ] 14.10 | Sayfayı yenile, arama yap | Sabit düzen korunur |
| [ ] 14.11 | Sağdaki sabit panelde işareti kaldır | Sade görünüme döner; seçim yenilemeden sonra da korunur |
| [ ] 14.12 | Çekmece açıkken dil (TR/EN) ve tema değiştir | Çekmece açık kalır; başlık ve sekmeler anında değişir |
| [ ] 14.13 | Çekmece açıkken `/` tuşu | Arama kutusuna atlamaz (çekmece önce kapatılmalı) |

## 15. Sakin tasarım, Aşama 2b

| # | Adım | Beklenen |
|---|---|---|
| [ ] 15.1 | Sayfaya genel bak (açık tema) | Kırık beyaz zemin, koyu gri yazı; saf beyaz kart ve gölge yok; tek vurgu rengi (yumuşak mürdüm) yalnızca bağlantılarda, odak çerçevesinde ve seçili öğede; logo eski renklerinde |
| [ ] 15.2 | Koyu tema | Sıcak koyu gri zemin, açık gri yazı; aynı sakin görünüm; bütün yazılar okunaklı |
| [ ] 15.3 | Fareyle bir sonucun üzerine gel | Bilgi satırı (kaynaktaki sırası, kelime sayısı, tarih, oy…) belirir; fare çekilince kaybolur |
| [ ] 15.4 | Klavyeyle `Tab` ile bir sonucun başlığına gel | Aynı bilgi satırı görünür |
| [ ] 15.5 | Uzun açıklamalı bir sonuç | Açıklama en çok 2 satır, sonu "…" |
| [ ] 15.6 | ⋯, "More ▾" ve "Filter" panelleri | Tıklayınca açılır; `Esc` ile kapanır ve odak düğmeye döner; dışarı tıklayınca kapanır; ↑ ↓ ile seçenekler arasında gezilir; aynı anda yalnızca biri açık |
| [ ] 15.7 | ⋯ menüsünde dil değiştir | Menü açık kalır, bütün yazılar anında değişir |
| [ ] 15.8 | Alt bilgi | Tek satır, küçük ve soluk |
| [ ] 15.9 | Telefonda (360 px) "Filter" | Yalnızca simge görünür; panel ekrana sığar |

## 16. Paylaşılabilir link ve "Tekrar dene", Aşama 2c

Not: Adres (`?q=`) en iyi canlı sitede denenir. Dosya olarak açınca (`file://`) bazı tarayıcılar adresi değiştirmeye izin vermez; o zaman arama yine çalışır, yalnızca adres değişmez.

| # | Adım | Beklenen |
|---|---|---|
| [ ] 16.1 | Canlı sitede `yazılım` ara | Adres `...?q=yaz%C4%B1l%C4%B1m` olur (adres çubuğunda `?q=yazılım` görünebilir) |
| [ ] 16.2 | Sonra `kedi` ara, tarayıcının **geri** tuşuna bas | `yazılım` sonuçları geri gelir; arama kutusunda `yazılım` yazar |
| [ ] 16.3 | **İleri** tuşuna bas | `kedi` sonuçları gelir |
| [ ] 16.4 | Logoya tıkla, sonra **geri** | Ana sayfa açılır, adreste `?q=` yoktur; geri tuşu son aramaya döner |
| [ ] 16.5 | Dil ve tema değiştir, sonra **geri** | Dil / tema geçmişe kayıt eklemez: geri tuşu bir önceki aramaya gider |
| [ ] 16.6 | ⋯ → **Bağlantıyı kopyala**, yeni sekmeye yapıştır | Altta kısa "Kopyalandı" yazısı çıkıp kaybolur; yeni sekmede aynı arama kendiliğinden başlar |
| [ ] 16.7 | Ana sayfada ⋯ | "Bağlantıyı kopyala" görünmez |
| [ ] 16.8 | Bütün kaynaklar başarılıyken özet satırı | "Tekrar dene" görünmez |
| [ ] 16.9 | Zaman aşımını 2 sn yap ya da interneti kısa süre kes, ara | Özet satırında küçük, soluk "Tekrar dene (N)"; Perde arkası > Kaynaklar'da hatalı her satırda "Tekrar dene" |
| [ ] 16.10 | İnternet geri gelince "Tekrar dene (N)" | Yalnızca hatalı kaynaklar sorulur (Sistem günlüğünde yalnızca onların istekleri); sonuçlar listeye eklenir; bağlantı kaybolur; İşlem Hattı'nda "Tekrar deneme" adımı |
| [ ] 16.11 | Arka arkaya çok arama yap (GitHub hız sınırı) | GitHub satırında hata; "Tekrar dene (1) · 59 sn" pasif ve saniye saniye geri sayar; süre bitince tıklanabilir |

## 17. Geldikçe gösterme ve önbellek, Aşama 2d

| # | Adım | Beklenen |
|---|---|---|
| [ ] 17.1 | Yeni bir şey ara (ör. `yapay zeka`) | Sonuçlar tek seferde değil, kaynaklar cevap verdikçe gelir; özet satırında "23 sonuç · 3 kaynak bekleniyor" gibi canlı bir yazı |
| [ ] 17.2 | Ararken hemen aşağı kaydır ve okumaya başla | Okuduğun sonuçlar yerinden oynamaz; yeni gelenler aşağıya eklenir |
| [ ] 17.3 | Arama bitince sayfanın en üstüne dön | Liste puan sırasına göre son hâlini alır |
| [ ] 17.4 | Perde arkası → Genel Bakış | "İlk sonuç süresi" kartı (ör. 300–500 ms) |
| [ ] 17.5 | Aynı aramayı tekrar yap | Sonuçlar anında gelir; Kaynaklar'da her satırda gri "önbellek" etiketi ve "Önbellekten (az önce alındı); ağ isteği yapılmadı" notu; Zaman Çizelgesi'nde küçük boş işaretler |
| [ ] 17.6 | Genel Bakış (önbellekli arama) | "Paralel hızlanma" ve "En hızlı kaynak" — ; altında "ağ isteği yok (hepsi önbellekten)" |
| [ ] 17.7 | Başka bir şey ara, sonra tarayıcının **geri** tuşu | Önceki arama anında, önbellekten gelir |
| [ ] 17.8 | ⋯ → **Yeniden ara (önbelleksiz)** | Bütün kaynaklar yeniden sorulur; "önbellek" etiketleri kaybolur |
| [ ] 17.9 | Sekmeyi yenile (F5), aynı aramayı yap | Önbellek yenilemeden sonra da geçerli (sessionStorage) |
| [ ] 17.10 | 10 dakika bekle, aynı aramayı yap | Kaynaklar ağdan yeniden sorulur |
| [ ] 17.11 | Hata veren bir kaynakla aynı aramayı tekrarla | Yalnızca hata veren kaynak ağdan yeniden sorulur, diğerleri önbellekten gelir |
| [ ] 17.12 | Bütün kaynaklar önbellekten gelince özet satırı | "65 sonuç · önbellekten" (EN: "65 results · from cache"); kaynakların yalnızca bir kısmı önbellekten geliyorsa süre normal yazar |
| [ ] 17.13 | Telefonda (320–414 px) kaynak sekmeleri | Yazısı kesik ya da yalnızca noktası görünen sekme yok; sığmayan kaynaklar "Diğer ▾" listesinde; telefonu yan çevirince sığan sekme sayısı artar |

## 18. Arama kalitesi, Aşama 2e

| # | Adım | Beklenen |
|---|---|---|
| [ ] 18.1 | Türkçe arayüzde `kuantum bilgisayar` ara | Wikidata sonucu Türkçe: "kuantum bilgisayarı — kuantum mekaniğini kullanan bilgisayar donanım teknolojisi" |
| [ ] 18.2 | İngilizce arayüzde `kuantum bilgisayar` ara | Wikidata İngilizce sorulur ("quantum computer"); Sistem günlüğünde adres `language=en` |
| [ ] 18.3 | İngilizce arayüzde `işlemsel yükselteç` ara | Türkçe harf olduğu için Wikidata Türkçe sorulur (`language=tr`) |
| [ ] 18.4 | Aynı aramayı önce Türkçe, sonra İngilizce arayüzde yap | Wikidata ikinci seferde önbellekten gelmez (dil farklı); diğer 7 kaynak önbellekten gelir |
| [ ] 18.5 | Bir arama yap, **Filtrele** menüsünü aç | "Puanlama" seçimi var, "Klasik" seçili |
| [ ] 18.6 | Puanlamayı **BM25** yap | Yeni arama yapılmaz (Sistem günlüğünde yeni istek yok); puanlar ve sıra hemen değişir; Filtrele düğmesinde nokta görünür |
| [ ] 18.7 | BM25'teyken bir sonucun puanına tıkla | "Neden N puan? · BM25" tablosu: her terim için bir satır (başlıkta / açıklamada kaç kez, nadirlik, uzunluk etkisi) ve altta kısa bir açıklama; dil değişince tablo da değişir |
| [ ] 18.8 | Sayfayı yenile | BM25 seçimi hatırlanır |
| [ ] 18.9 | Puanlamayı yeniden **Klasik** yap | Puanlar ve sıra ilk aramadakiyle birebir aynı |
| [ ] 18.10 | Türkçe arayüzde `Turing machine` ara, Wikidata'nın "Turing makinesi" sonucuna bak | Başlığın altında küçük gri satır: "eşleşen ad: Turing machine"; puan yaklaşık 80 (eskiden 33). Puana tıklayınca tabloda "Wikidata bu sonucu “Turing machine” adıyla buldu…" notu |
| [ ] 18.11 | Aynı aramada başka kaynakların sonuçları | Gri "eşleşen ad" satırı yok |

## 19. Telefona yüklenebilir uygulama (PWA), Aşama 2f

Bu maddeler canlı sitede (https) denenir; `index.html`'e çift tıklayarak (`file://`) açınca uygulama yüklenemez, bu normaldir.

| # | Adım | Beklenen |
|---|---|---|
| [ ] 19.1 | Android'de Chrome ile siteyi aç → ⋮ menüsü | "Ana ekrana ekle" veya "Uygulamayı yükle" var; yükleyince ana ekranda SearchLens logosu (büyüteç) çıkar |
| [ ] 19.2 | iPhone'da Safari ile aç → Paylaş → "Ana Ekrana Ekle" | Ad "SearchLens", simge logo; ana ekrandan açınca Safari çubuğu yok |
| [ ] 19.3 | Yüklenen uygulamayı aç | Tarayıcı çubuğu olmadan tam ekran açılır; arama normal çalışır |
| [ ] 19.4 | Bir kez açtıktan sonra uçak modunu aç, uygulamayı kapatıp yeniden aç | Sayfa açılır (kayıtlı kopyadan) |
| [ ] 19.5 | Uçak modundayken yeni bir şey ara | Arama başlamaz; altta "İnternet bağlantısı yok · Bağlantı gelince yeniden ara." (EN: "No internet connection · Search again when you are back online."); adres değişmez |
| [ ] 19.6 | İnterneti aç | Mesaj kaybolur; arama normal çalışır |
| [ ] 19.7 | `index.html`'e çift tıklayarak aç, F12 → Console | Service worker ile ilgili kırmızı hata yok |
| [ ] 19.8 | Yeni bir sürüm yayınlandıktan sonra siteyi aç (veya sekmeye geri dön) | Altta "Yeni sürüm hazır · Yenile"; "Yenile"ye basınca sayfa bir kez yenilenir, bildirim kaybolur |

## 20. Gerçek isabet: 👍 / 👎, Aşama 3a

| # | Adım | Beklenen |
|---|---|---|
| [ ] 20.1 | Masaüstünde bir arama yap | Her sonucun puanının yanında soluk gri 👍 ve 👎 simgeleri (emoji değil, çizgi simge); fareyle sonucun üstüne gelince belirginleşir |
| [ ] 20.2 | Telefonda (360 px) aynı arama | Simgeler her zaman görünür, küçük; parmakla rahat basılır |
| [ ] 20.3 | Bir sonuçta 👍'ye bas | Simge vurgu rengine döner; puanlar ve sıra değişmez |
| [ ] 20.4 | Aynı 👍'ye tekrar bas | İşaret kalkar |
| [ ] 20.5 | "Ayrıntılar"ı aç (hiç işaret yokken, sonra işaretleyince) | Önce "Sonuçları 👍/👎 ile işaretleyerek gerçek isabeti ölç."; işaretleyince "Tahmini isabet %… · Gerçek isabet %… (N işaretli sonuçtan) · Puanlamanın sana uyumu: Klasik %… · BM25 %…" |
| [ ] 20.6 | Perde arkası → **Değerlendirme** | "Bu arama", "Bütün işaretli aramalar" (her biri için Klasik ve BM25'in 2 × 2 tablosu: Puan ≥ 50 / < 50 × Sen: ilgili / ilgisiz), işaretli aramaların listesi |
| [ ] 20.7 | Sayfayı yenile, aynı aramayı yap (büyük/küçük harf farkıyla da) | İşaretler yerinde |
| [ ] 20.8 | Filtrele → Puanlama: BM25 | İşaretler yerinde; Değerlendirme'deki sayılar değişmez (iki yöntem her zaman hesaplanır) |
| [ ] 20.9 | Dili İngilizce yap | Değerlendirme sekmesi ve düğme adları İngilizce ("Relevant", "Not relevant", "Evaluation") |
| [ ] 20.10 | **İşaretleri temizle** → önce İptal, sonra Tamam | İptal: hiçbir şey silinmez. Tamam: bütün işaretler silinir, simgeler normale döner |

## 21. Çok anlamlı aramalar: "Bunu mu kastettin?", Aşama 3b

| # | Adım | Beklenen |
|---|---|---|
| [ ] 21.1 | Türkçe arayüzde `apple` ara | Özet satırının altında küçük, soluk tek satır: "Bunu mu kastettin? meyve · teknoloji şirketi" (3b-2'den beri en bilinen önce) |
| [ ] 21.2 | `Turing machine`, `yapay zeka`, `linux kernel` ara | Bu satır çıkmaz (tek açık anlam) |
| [ ] 21.3 | `apple` aramasında **meyve**'ye bas | Yeni arama "apple meyve"; üstte "Anlam: meyve ✕"; adres `?q=apple+meyve&from=apple&sense=meyve&sid=Q89` |
| [ ] 21.4 | Tarayıcının geri düğmesi, sonra ileri | Geri: "apple" ve anlam satırı; ileri: yine "Anlam: meyve ✕" |
| [ ] 21.5 | ✕'e bas | "apple" aramasına döner, adreste `from` / `sense` kalmaz |
| [ ] 21.6 | "Linki kopyala" (anlam seçiliyken), linki yeni sekmede aç | Aynı arama ve "Anlam: meyve ✕" açılır |
| [ ] 21.7 | Dili İngilizce yap | "Did you mean?" / "Meaning:"; anlamlar Wikidata'nın İngilizce açıklamalarından |
| [ ] 21.8 | Telefonda (320 px) `mercury` ara | Satır alta kayar, yana taşmaz; anlamlara ve ✕'e parmakla rahat basılır |
| [ ] 21.9 | Bir anlam seçip Filtrele → Puanlama'yı değiştir | Puanlar eskisi gibi hesaplanır; anlam yalnızca aramaya eklenen kelimelerdir |

## 22. Anlamların bilinirliği ve ana sayfası, Aşama 3b-2

| # | Adım | Beklenen |
|---|---|---|
| [ ] 22.1 | Türkçe arayüzde `mercury` ara | "Bunu mu kastettin? gezegen · kimyasal element · mitoloji"; en bilinen önce, plak şirketi ve otomobil markası yok (az bilinen) |
| [ ] 22.2 | Perde arkası → Kaynaklar ve Zaman Çizelgesi | 8 kaynağın altında ayrı bir satır: "Wikidata · anlamlar" (ek istek, "puanlanmaz, sayılmaz"); Genel Bakış'ta hâlâ "8/8" |
| [ ] 22.3 | Sistem Günlüğü | "Anlamlar için ek istek → www.wikidata.org (… kayıt; puanlanmaz, kaynak sayısına girmez)" ve "Anlamlar ← HTTP 200 …" |
| [ ] 22.4 | **gezegen**'e bas | Sonuçların üstünde sade kart: "Bu anlamın ana sayfası · Wikipedia (TR)", **Merkür**; günlükte "Daraltılmış arama: İngilizce kaynaklar “mercury planet”, Türkçe kaynaklar “mercury gezegen”" |
| [ ] 22.5 | Kartın başlığına bas | tr.wikipedia.org'da Merkür sayfası yeni sekmede açılır |
| [ ] 22.6 | Dili İngilizce yap | Kart "Main page for this meaning · Wikipedia (EN)", Mercury (planet); anlam adı "planet" |
| [ ] 22.7 | Linki kopyala, yeni sekmede aç | Aynı daraltılmış arama ve kart; Kaynaklar'da ek istek satırı (bu kez yalnız o anlamın kaydı) |
| [ ] 22.8 | 10 dakika içinde aynı `mercury` aramasını tekrar yap | Ek istek satırında "önbellek"; ağ isteği yapılmaz |
| [ ] 22.9 | `Turing machine` ara | Satır yok, ek istek de yok (Kaynaklar'da 8 satır) |

## 23. Önizleme, Aşama 3c

| # | Adım | Beklenen |
|---|---|---|
| [ ] 23.1 | Geniş ekranda (en az 1360 piksel) `Turing machine` ara, fareyi Wikipedia sonucunun üstünde bekle | Yaklaşık yarım saniye sonra sağda sade bir panel: başlık, küçük resim, sayfanın ilk paragrafı, puan, kaynak |
| [ ] 23.2 | Fareyi hızlıca birkaç sonucun üstünden geçir | Panel her geçişte açılıp kapanmaz; ancak fare durduğu sonuçta güncellenir |
| [ ] 23.3 | Fareyi Stack Overflow veya Hacker News sonucunda beklet | Panelde tam açıklama, bilgi satırı, puan dökümü ve "Şurada da"; yeni istek yok |
| [ ] 23.4 | Esc'e bas | Panel kapanır, odak sonucun başlığına döner |
| [ ] 23.5 | Tab ile sonuçlar arasında gez | Panel klavyeyle gelinen sonucu gösterir |
| [ ] 23.6 | Perde arkası → Kaynaklar, Zaman Çizelgesi, Sistem Günlüğü | Ayrı "Wikipedia · önizlemeler" satırı (puanlanmaz, sayılmaz); Zaman Çizelgesi'nde eksenin altında istek listesi; günlükte "Önizleme: istek → en.wikipedia.org …"; Genel Bakış'ta hâlâ "8/8" |
| [ ] 23.7 | Sayfayı yenile, aynı sonucu tekrar önizle | Günlükte "önizlemesi önbellekten"; ağ isteği yok |
| [ ] 23.8 | Telefonda veya dar pencerede bir sonucun altındaki "Önizle"ye dokun | Önizleme sonucun içinde açılır; düğme "Önizlemeyi gizle" olur; tekrar dokununca kapanır; yana taşma yok |
| [ ] 23.9 | Dili İngilizce yap | Düğme "Preview", panel başlıkları İngilizce |
| [ ] 23.10 | İnterneti kesip önbellekte olmayan bir Wikipedia sonucunu önizle | Hata mesajı yok; sonucun açıklaması gösterilir |

## 24. Ölçüm laboratuvarı, Aşama 4a

Telefonda (gerçek telefon veya 320–430 piksel), internet açıkken.

| # | Adım | Beklenen |
|---|---|---|
| [ ] 24.1 | `Turing machine` ara | Sonuçlar gelir |
| [ ] 24.2 | Sonuç satırındaki "Ayrıntılar"ı aç, en alttaki **Kaynak hızlarını 5 kez ölç** bağlantısına dokun | Perde arkası → Kaynaklar açılır, aşağıda "Ölçüm" bölümü ve "5 kez ölç" düğmesi görünür |
| [ ] 24.3 | **5 kez ölç**'e dokun | Yanında "Tur 1/5", "Tur 2/5"… yazar; "Durdur" düğmesi çıkar; "5 kez ölç" soluklaşır (ikinci ölçüm başlatılamaz). Turlar arası yaklaşık 2 saniye beklenir |
| [ ] 24.4 | Bitmesini bekle (yaklaşık 15 saniye) | Tablo: Kaynak, Ortalama (ms), Std sapma, Başarı (ör. 5/5); en hızlı ortalamalı kaynak kalın ve ★ ile; altında "Std sapma küçükse kaynak tutarlıdır. İlk tur genelde daha yavaştır çünkü bağlantı ilk kez kurulur." |
| [ ] 24.5 | Yana kaydırmayı dene | Sayfa ve tablo yana kaymaz, hiçbir sütun kesilmez |
| [ ] 24.6 | **Daha fazla**'ya dokun | Her satırın altında "Medyan … · En hızlı … · En yavaş …" açılır; düğme "Daha az" olur |
| [ ] 24.7 | Çekmeceyi kapat, sonuçlara bak | Sonuç listesi, puanlar, 👍 / 👎 işaretlerin ve adres çubuğu ölçümden önceki gibi |
| [ ] 24.8 | Yeniden **5 kez ölç**, "Tur 3/5"te **Durdur** | Ölçüm hemen durur; tablo biten turlarla gösterilir, üstte "(durduruldu, 2/5 tur)" gibi bir not |
| [ ] 24.9 | Sistem Günlüğü | "Ölçüm başladı: …, 8 kaynak × 5 tur (önbellek kullanılmaz, sonuçlar değişmez)" ve "Ölçüm bitti" / "Ölçüm durduruldu" satırları |
| [ ] 24.10 | Dili İngilizce yap | "Measurement", "Measure 5×", "Mean (ms)", "Std dev", "Success", "(stopped, 2/5 rounds)" |
| [ ] 24.11 | Koyu temaya geç | Tablo okunaklı, yazılar soluk değil |
| [ ] 24.12 | GitHub sınırı (girişsiz arama: dakikada 10): **1 dakika içinde 2 ölçüm yap** (5 + 5 ölçüm isteği + arama > 10) | Sınır aşılınca GitHub satırında "4/5" ve altında "1 sınır aşıldı"; ortalama yalnız başarılı turlardan |

## 25. İki aramayı karşılaştırma, Aşama 4b

Telefonda (gerçek telefon veya 320–430 piksel). Örnek deney: aynı kavram iki dilde, "Turing machine" ile "Turing makinesi".

| # | Adım | Beklenen |
|---|---|---|
| [ ] 25.1 | `Turing machine` ara, bitince `Turing makinesi` ara | İki arama da sonuç verir |
| [ ] 25.2 | "Ayrıntılar"ı aç | Alt satırda "Kaynak hızlarını 5 kez ölç" ile yan yana **Öncekiyle karşılaştır**. 👍 / 👎 vermeden de hemen görünür (4c'de düzeltildi: önceden Ayrıntılar kayıttan önce çiziliyordu) |
| [ ] 25.3 | **Öncekiyle karşılaştır**'a dokun | Perde arkası → Geçmiş açılır; üstte "“Turing machine” ile “Turing makinesi”" başlıklı karşılaştırma ve "Kapat ✕" |
| [ ] 25.4 | Özet tablosuna bak | Satırlar: Sonuç sayısı, Tekil sonuç, İlgili (≥50), Tahmini isabet, Gerçek isabet ("—" olabilir), Süre, Puanlama, Dil. Daha iyi değer kalın ve ▲ ile; eşitse işaret yok. Sayılar Türkçe biçimde (1.234, %68) |
| [ ] 25.5 | "Kaynak başına sonuç" | Her kaynak için A ve B çubukları, yanlarında sayılar yazılı (ör. Wikipedia (EN): A 10, B 0) |
| [ ] 25.6 | "Ortak sonuçlar (ilk 10)" | "Ortak: … · Sadece A’da: … · Sadece B’de: …", "Benzerlik (Jaccard): %…" ve açıklaması; ortak sonuç varsa "3. → 1." gibi sıralar (gerçek internette bu ikili için ortak 0, %0 çıktı) |
| [ ] 25.7 | Yana kaydırmayı dene | Sayfa ve karşılaştırma yana kaymaz |
| [ ] 25.8 | "Kapat ✕", sonra geçmişte iki satırın **Karşılaştır** kutusuna dokun | Birinci kutuda "Karşılaştırmak için bir arama daha seç.", ikincide karşılaştırma açılır; kutular parmakla rahat işaretlenir |
| [ ] 25.9 | Üçüncü bir arama yap (`kedi`), Geçmiş'e dön | Yeni satırın kutusu soluk (seçilemez); altta "En fazla iki arama seçilebilir…". Bir işareti kaldırınca açılır |
| [ ] 25.10 | `Turing machine`'i yeniden ara (önbellekten gelir), onu ve `Turing makinesi`ni karşılaştır | Sürenin altında "önbellekten" ve "En az bir arama önbellekten geldi: süre karşılaştırması adil değil."; sürede ▲ yok. Eski `Turing machine` satırında kutu yok |
| [ ] 25.11 | Çekmeceyi kapat | Sonuç listesi, puanlar, 👍 / 👎 ve adres karşılaştırmadan önceki gibi |
| [ ] 25.12 | Dili İngilizce yap | "“…” vs “…”", "Results", "Similarity (Jaccard): 25%" gibi; kutular "Compare" |
| [ ] 25.13 | Geçmiş → **Temizle** | Geçmiş, kutular ve karşılaştırma kaybolur |

## 26. CSV indirme, Aşama 4c

Önce bilgisayarda (Excel veya LibreOffice Calc), sonra iPhone'da. CSV dosyası yeni istek atmaz; ekranda hiçbir şey değişmez.

| # | Adım | Beklenen |
|---|---|---|
| [ ] 26.1 | Bilgisayarda Türkçe arayüzle `Turing machine` ara, bir sonuca 👍 ver, "Ayrıntılar"ı aç | Alt satırda "Kaynak hızlarını 5 kez ölç", "Öncekiyle karşılaştır" (varsa) ve **Sonuçları CSV indir** |
| [ ] 26.2 | Bir kaynak süzgecini seç, sonra **Sonuçları CSV indir** | `searchlens-results-turing-machine-YYYY-AA-GG-SSDD.csv` iner. Sistem günlüğünde "CSV indirildi: … (n satır)". Sonuç listesi ve adres aynı kalır |
| [ ] 26.3 | Dosyayı Excel'de çift tıklayarak aç | Sütunlar **ayrı ayrı** (rank, title, url, source, score, …); Türkçe harfler doğru (ç, ğ, ı, ş, ö, ü bozuk değil). Süzgeç açıkken bile **bütün** tekil sonuçlar var; 👍 verdiğin satırda judgment = 1 |
| [ ] 26.4 | Perde arkası → Kaynaklar → **Kaynak hızlarını 5 kez ölç**; bitince tablonun altındaki **CSV indir** | Ölçüm yokken düğme görünmez. Dosyanın başında query / lang / scoring / startedAt, boş satır, 40 ham satır (5 tur × 8 kaynak), boş satır, 8 kaynaklık özet |
| [ ] 26.5 | Ölçüm CSV'sini Excel'de aç | ms sütunu sayı olarak (sağa yaslı), ondalık **virgülle** (ör. 165,4); binlik ayırıcı yok |
| [ ] 26.6 | İkinci bir arama yap, **Öncekiyle karşılaştır** → karşılaştırmadaki **CSV indir** | metric / A / B satırları, boş satır, kaynak başına A / B, boş satır, ortak sonuçlar, en sonda `jaccard` |
| [ ] 26.7 | Dili İngilizce yap, ölçüm CSV'sini yeniden indir, Excel'de aç | Düğme "Download CSV"; dosyada ayırıcı **virgül**, ondalık **nokta** (İngilizce Excel'de sütunlar ayrı) |
| [ ] 26.8 | Başı `=` ile başlayan bir şey ara (ör. `=1+1`), sonuçları indir, Excel'de aç | Hücrede formül çalışmaz; metin `'=1+1` gibi görünür |
| [ ] 26.9 | Telefonda (genişlik ≤ 720 px) düğmelere bak | Üç CSV düğmesi parmakla rahat basılır (en az 44 px), yana taşma yok |
| [ ] 26.10 | iPhone'da ana ekrana eklenmiş uygulamada (PWA) **Sonuçları CSV indir**'e dokun | Dosya indirilir **ya da** önizleme açılır (iPhone uygulamasında önizleme normal); hata mesajı çıkmaz, uygulama donmaz. Önizlemeden "Bitti" ile geri dönülür, sonuç listesi yerinde |

## 27. Görseller, Aşama 5a

Telefonda (gerçek telefon veya 320–430 piksel), internet açık. Görseller sekmesi yalnız açılınca arar.

| # | Adım | Beklenen |
|---|---|---|
| [ ] 27.1 | `moon` ara | Sonuçların üstünde **Tümü · Görseller**; Tümü seçili, sonuç listesi ve kaynak sekmeleri her zamanki gibi |
| [ ] 27.2 | Perde arkası → Sistem Günlüğü | "Görsel araması" satırı **yok** (Tümü'nde görsel istenmez) |
| [ ] 27.3 | **Görseller**'e dokun | Kaynak sekmeleri ve sonuç listesi gizlenir; "Görseller Wikimedia Commons, NASA ve Openverse'ten gelir; her birinin lisansı kartında yazar. Commons'ta güvenli arama filtresi yoktur." notu, "… görsel · … sn" satırı ve **2 sütunlu** ızgara. Sekmeler parmakla rahat basılır |
| [ ] 27.4 | Kartlara bak | Her kartta küçük resim, en fazla 2 satır başlık, kaynak adı ve küçük "puan …", altında "Yazar · Lisans" (ör. "… · CC BY-SA 4.0", NASA'da "NASA — genelde kamu malı"). Aşağı kaydırırken sayfa zıplamaz |
| [ ] 27.5 | Bir kartın lisansına dokun | Lisans sayfası yeni sekmede açılır (bağlantı yoksa lisans düz yazı) |
| [ ] 27.6 | Bir kartın resmine dokun | Kaynaktaki sayfa (Commons dosya sayfası, NASA ayrıntı sayfası, Flickr vb.) yeni sekmede açılır |
| [ ] 27.7 | Adres çubuğuna bak, sonra **Tümü**'ye dön, telefonun geri tuşuna bas | Görseller'de adres `?q=moon&tab=images`; Tümü'de `tab` yok; geri tuşu Görseller'e döner ve yeni arama yapmaz |
| [ ] 27.8 | Tümü ↔ Görseller arasında birkaç kez geç, Sistem Günlüğü'ne bak | Görsel istekleri yalnız ilk açılışta (3 satır "GET …"); sonra yeni istek yok |
| [ ] 27.9 | Perde arkası → Kaynaklar ve Zaman Çizelgesi | 8 kaynağın satırları aynı; altlarında ayrı **Görsel kaynakları** (süre, durum, sonuç, boyut) ve **Görsel istekleri** satırları. Genel Bakış'taki "8/8" ve süreler değişmez |
| [ ] 27.10 | `?q=kedi&tab=images` adresini yeni sekmede aç (paylaşılan link) | Doğrudan Görseller açılır, kedi resimleri gelir |
| [ ] 27.11 | Aynı aramayı 10 dakika içinde tekrar yap | Görseller satırında "önbellekten"; Kaynaklar'da "önbellek" rozeti |
| [ ] 27.12 | `zzqqxxgorsel` gibi anlamsız bir şey ara (Görseller açıkken) | "Bu arama için görsel bulunamadı." |
| [ ] 27.13 | Dili İngilizce yap | "All · Images", "No images found for this search." / "… images · …", "NASA — generally public domain" |
| [ ] 27.14 | Telefonu yan çevir, tablette ve bilgisayarda aç | Yana kaydırma yok; tablette 3, bilgisayarda 4 sütun |
| [ ] 27.15 | Uzun yazarlı bir karta bak (ör. `moon`, NASA SVS yazarı); bilgisayarda yazarın üstünde fareyi beklet | Yazar en fazla 2 satır, sonu "…" ile kesilir; tam ad ipucunda görünür. "( talk )" / "(tartışma)" gibi kalıntı yok |

## 28. Videolar, Aşama 5b

Telefonda (gerçek telefon veya 320–430 piksel), internet açık. Videolar sekmesi yalnız açılınca arar; sayfada hiçbir video oynamaz.

| # | Adım | Beklenen |
|---|---|---|
| [ ] 28.1 | `moon` ara | Sonuçların üstünde **Tümü · Görseller · Videolar**; Tümü seçili. Sistem Günlüğü'nde "Video araması" **yok** |
| [ ] 28.2 | **Videolar**'a dokun | "Videolar Wikimedia Commons ve NASA'dan gelir; her birinin lisansı kartında yazar. Commons'ta güvenli arama filtresi yoktur." notu, "… video · … sn" satırı ve 2 sütunlu ızgara. Sekmeler parmakla rahat basılır |
| [ ] 28.3 | Kartlara bak | Küçük resmin ortasında ▶, köşesinde süre (ör. 2:00, 0:25; NASA kartlarında süre yok), altında başlık, kaynak, "puan …", "Yazar · Lisans" |
| [ ] 28.4 | Bir karta dokun | Videonun kaynaktaki sayfası (Commons dosya sayfası veya NASA ayrıntı sayfası) **yeni sekmede** açılır; SearchLens sayfasında hiçbir şey oynamaz, ses çıkmaz |
| [ ] 28.5 | **Görseller**'e, sonra yine **Videolar**'a dokun; Sistem Günlüğü | Görseller kendi aramasını bir kez yapar (3 istek); Videolar'a dönünce yeni istek yok, aynı kartlar |
| [ ] 28.6 | Adres çubuğu ve geri tuşu | Videolar'da `?q=moon&tab=videos`; geri tuşu bir önceki sekmeye döner, yeni arama yapmaz |
| [ ] 28.7 | Perde arkası → Kaynaklar ve Zaman Çizelgesi | 8 kaynak aynı; altında ayrı **Video kaynakları** (Wikimedia Commons, NASA) ve **Video istekleri** satırları |
| [ ] 28.8 | `?q=kedi&tab=videos` adresini yeni sekmede aç | Doğrudan Videolar açılır; kedi videoları (yalnız Commons; NASA'da kedi videosu yok) |
| [ ] 28.9 | `zzqqxxvideo` gibi anlamsız bir şey ara (Videolar açıkken) | "Bu arama için video bulunamadı." |
| [ ] 28.10 | Dili İngilizce yap | "All · Images · Videos", "… videos · …", "No videos found for this search." |
| [ ] 28.11 | Telefonu yan çevir, tablette ve bilgisayarda aç | Yana kaydırma yok; tablette 3, bilgisayarda 4 sütun; süre rozeti ve ▶ resmin üstünde okunaklı |
| [ ] 28.12 | `Turing machine` → Videolar; "Golly Langton's Ant" kartının yazarına bak | "… PantheraLeo1359531 😺" (emoji kalır), sonda "( talk )" yok; yazar en fazla 2 satır |

## 29. Sesli arama, Aşama 7a

Gerçek bir mikrofon gerekir; otomatik testler sahte bir ses tanıma kullanır. Ses tanımayı tarayıcı yapar: Chrome'da ses Google'a gönderilir, bu yüzden internet gerekir. Site `https://` (GitHub Pages) üzerinden açılmalıdır; dosya olarak (`file://`) açınca tarayıcı mikrofon izni vermeyebilir.

| # | Adım | Beklenen |
|---|---|---|
| [ ] 29.1 | **Masaüstü Chrome**'da siteyi aç | Arama kutusunda ✕ ile büyüteç arasında 🎤 düğmesi. Üzerine gelince "Ses tanımayı tarayıcın yapar; Chrome'da ses Google'a gönderilir." |
| [ ] 29.2 | 🎤'a bas | Tarayıcı **mikrofon izni** sorar. İzin ver. Düğme vurgulanır, kutunun altında "Dinleniyor…" ve ilk seferde gizlilik notu |
| [ ] 29.3 | "yapay zeka" de | Konuşurken kelimeler kutuya yazılır; cümle bitince arama kendiliğinden başlar, adres `?q=yapay+zeka` olur |
| [ ] 29.4 | Perde arkası → Sistem Günlüğü | "Sesli arama başladı (tr-TR)" ve "Sesli arama bitti: “yapay zeka”" satırları |
| [ ] 29.5 | 🎤'a bas, bir şey deme, 8 saniye bekle | Dinleme kendiliğinden durur, "Ses duyulmadı" yazar; birkaç saniye sonra mesaj kaybolur (✕ ile de kapanır) |
| [ ] 29.6 | 🎤'a bas, sonra tekrar bas; bir daha başlat ve **Esc**'e bas | İkisinde de dinleme durur, arama başlamaz, kutudaki yazı silinmez. İkinci seferde gizlilik notu çıkmaz |
| [ ] 29.7 | Adres çubuğundaki kilit → Mikrofon: **Engelle**; sayfayı yenile, 🎤'a bas | "Mikrofon izni verilmedi" (sayfa donmaz, normal arama çalışır). Sonra izni geri aç |
| [ ] 29.8 | Mikrofonu çıkar (veya Windows ayarlarından kapat), 🎤'a bas | "Mikrofon bulunamadı" |
| [ ] 29.9 | İnterneti kes, 🎤'a bas | "Ses tanıma için internet gerekli" (veya çevrimdışı bildirimi) |
| [ ] 29.10 | Dili İngilizce yap, 🎤'a bas, "quantum computer" de | "Listening…"; İngilizce tanınır ve aranır; hatalar İngilizce ("Microphone permission was not given" …) |
| [ ] 29.11 | **iPhone**'da Safari ile aç (iOS 14.5 ve sonrası) | 🎤 görünür. İlk basışta Safari mikrofon ve **konuşma tanıma** izni ister; izin verince 29.3'teki gibi çalışır. Telefonda düğme parmakla rahat basılır, kutu yana taşmaz |
| [ ] 29.12 | Firefox'ta aç (ses tanıma desteği yok) | 🎤 düğmesi **hiç görünmez**; arama kutusu eskisi gibi |

## 30. Sesli okuma, Aşama 7b

Hoparlör veya kulaklık açık. Okumayı tarayıcının kendi sesi yapar; internet ve izin gerekmez. Otomatik testler sahte bir ses kullanır.

| # | Adım | Beklenen |
|---|---|---|
| [ ] 30.1 | **Masaüstü Chrome**'da `Turing machine` ara | Her sonucun altında küçük 🔊 **Oku** (geniş ekranda "Önizle" görünmese de) |
| [ ] 30.2 | Wikipedia (TR) sonucunda **Oku**'ya bas | Başlık ve açıklama **Türkçe sesle** okunur; düğme ■ **Durdur** olur. HTML parçaları ve "…" okunmaz; uzun açıklamada en çok ~600 karakter |
| [ ] 30.3 | Wikipedia (EN) veya GitHub sonucunda **Oku**'ya bas | Önceki okuma hemen durur; bu sonuç **İngilizce sesle** okunur. Aynı anda yalnız bir okuma, yalnız bir "Durdur" |
| [ ] 30.4 | **Durdur**'a bas | Okuma hemen durur, düğme yine "Oku" |
| [ ] 30.5 | Okurken yeni bir arama yap; sonra okurken **Görseller** sekmesine geç; sonra okurken logoya (ana sayfa) bas | Üçünde de okuma durur |
| [ ] 30.6 | Okuma kendiliğinden bitsin | Düğme "Oku"ya döner. Perde arkası → Sistem Günlüğü: "Sesli okuma başladı (tr-TR): “…”", "Sesli okuma bitti" |
| [ ] 30.7 | Dili İngilizce yap | Düğme "Read" / "Stop". Wikipedia (TR) sonucu yine Türkçe sesle okunur (dil metne göre seçilir) |
| [ ] 30.8 | **iPhone**'da Safari ile aç, bir sonuçta **Oku**'ya dokun | Tek dokunuşta okumaya başlar (sessiz modda ses çıkmayabilir: yan düğmeyi kontrol et). Düğmenin dokunma alanı rahat; kart yana taşmaz |
| [ ] 30.9 | Türkçe sesi olmayan bir cihazda Türkçe sonuç oku | Hata yok; cihazın varsayılan sesiyle okunur |
| [ ] 30.10 | Daha doğal ses için (iPhone): **Ayarlar → Erişilebilirlik → Seslendirilen İçerik → Sesler → İngilizce** → bir **"Gelişmiş"** (Enhanced) ses indir (Türkçe için aynı yoldan Türkçe). Sonra SearchLens'te bir sonucu oku | İndirilen "Gelişmiş" ses kendiliğinden seçilir. SearchLens önce adında Enhanced / Premium / Gelişmiş / Neural / Natural geçen sesi, sonra cihazdaki sesi seçer |

## Sonraki aşamalarda eklenecek maddeler

Her aşama bittiğinde o aşamanın yeni özellikleri bu listeye eklenecek (sırada: Aşama 2, hız ve doğruluk). Yol haritası: [YOL_HARITASI.md](YOL_HARITASI.md).
