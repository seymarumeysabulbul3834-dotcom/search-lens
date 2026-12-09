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
| [ ] 0.1 | `tests/index.html` dosyasına çift tıkla | Üstte yeşil bir kutu: "Tüm testler geçti" |
| [ ] 0.2 | Kırmızı test var mı bak | Hiç kırmızı (✗) satır yok |

Kırmızı satır varsa: o satırın adı hangi davranışın değiştiğini söyler. Bilerek yapılmış bir değişiklik mi, yoksa yanlışlıkla bozulan bir şey mi, karar ver.

---

## 1. Sayfanın açılması

| # | Adım | Beklenen |
|---|---|---|
| [ ] 1.1 | `index.html` dosyasına çift tıkla | Ortada logo ve arama kutusu, sağ üstte "How it works" ve "GitHub" |
| [ ] 1.2 | `F12` → Console | Kırmızı hata yok |
| [ ] 1.3 | Sağ üstteki durum yazısı | "System ready" |
| [ ] 1.4 | "Try:" satırı | 5 örnek arama düğmesi |
| [ ] 1.5 | Sekme başlığı ve simgesi | "SearchLens: behind the scenes of a search" ve büyüteç simgesi |

## 2. Arama yapmak

| # | Adım | Beklenen |
|---|---|---|
| [ ] 2.1 | Kutuya `Turing machine` yaz, Enter'a bas | Sonuç sayfasına geçer, durum yazısı "Searching… 120 ms" gibi canlı sayar |
| [ ] 2.2 | Arama bitince | Durum: "Last search took … ms" |
| [ ] 2.3 | Sonuç sayısı satırı | "… results from X of 8 sources (… seconds) · estimated precision …%" |
| [ ] 2.4 | Sonuçlar | Her sonuçta: renkli nokta, kaynak adı ve sırası, adres yolu, başlık, açıklama, sağda puan rozeti |
| [ ] 2.5 | Açıklamada aranan kelimeler | Kalın/vurgulu görünür |
| [ ] 2.6 | Bir sonuç başlığına tıkla | Site **yeni sekmede** açılır |
| [ ] 2.7 | Arama kutusundaki ✕ | Kutuyu temizler |
| [ ] 2.8 | "Surprise me" (ana sayfada) | Rastgele bir örnek aramayı çalıştırır |
| [ ] 2.9 | Örnek arama düğmesine tıkla (ana sayfada) | O aramayı çalıştırır |
| [ ] 2.10 | Arama sürerken tekrar Enter'a bas | İkinci arama başlamaz (düğmeler pasif) |

## 3. Sonuçları süzmek ve sıralamak

| # | Adım | Beklenen |
|---|---|---|
| [ ] 3.1 | Sekmelerde "All" ve kaynak adları | Her birinin yanında sonuç sayısı |
| [ ] 3.2 | Bir kaynağa tıkla (ör. Wikipedia (EN)) | Sadece o kaynağın sonuçları |
| [ ] 3.3 | "Sort: source" seç | Sonuçlar kaynağa göre gruplanır |
| [ ] 3.4 | "Relevant only (≥ 50)" işaretle | 50 altı puanlı sonuçlar gizlenir |
| [ ] 3.5 | Bir sonucun altındaki "Why N points?" | Açılan tabloda 5 satır, toplamı rozetteki puana eşit (yuvarlama farkı olabilir) |
| [ ] 3.6 | Aynı adres iki kaynaktan gelirse | Tek sonuç ve "also in: …" yazısı |

## 4. Sol panel

| # | Adım | Beklenen |
|---|---|---|
| [ ] 4.1 | Overview | 6 kart: Total time, Unique results, Estimated precision, Sources succeeded, Parallel speed-up, Fastest source |
| [ ] 4.2 | Processing pipeline | 6 aşama, her birinde çubuk ve süre |
| [ ] 4.3 | Search history | Son arama en üstte; tıklayınca aynı arama tekrar yapılır |
| [ ] 4.4 | History → "Clear" | Geçmiş silinir ve kart kaybolur |

## 5. Sağ panel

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
| [ ] 6.1 | Ana sayfada "8 sources · 8 s timeout" | Açılınca kaynak düğmeleri ve Timeout seçimi |
| [ ] 6.2 | Bir kaynağı kapat, arama yap | O kaynak sorgulanmaz, yazı "7 sources" olur |
| [ ] 6.3 | Bütün kaynakları kapat, arama yap | "Select at least one source." uyarısı, arama yapılmaz |
| [ ] 6.4 | Timeout'u 3 s yap, arama yap | Yavaş kaynaklar "timeout" olarak görünebilir, diğerleri çalışır |
| [ ] 6.5 | Ayarları geri al (8 kaynak, 8 s) | |

## 7. Hatırlama (localStorage)

| # | Adım | Beklenen |
|---|---|---|
| [ ] 7.1 | Bir kaynağı kapat, sayfayı `F5` ile yenile | Kaynak hâlâ kapalı |
| [ ] 7.2 | Birkaç arama yap, sayfayı yenile | Ana sayfada "Recent" satırında önceki aramalar |
| [ ] 7.3 | Kaynağı tekrar aç | |

## 8. Diğer

| # | Adım | Beklenen |
|---|---|---|
| [ ] 8.1 | Arama kutusu dışındayken `/` tuşuna bas | İmleç arama kutusuna gider |
| [ ] 8.2 | "How it works" | Açıklama penceresi açılır |
| [ ] 8.3 | Pencerenin dışına tıkla veya ✕ | Pencere kapanır |
| [ ] 8.4 | Sonuç sayfasında logoya tıkla | Ana sayfaya döner, kutu boşalır |
| [ ] 8.5 | Alt bilgideki "How it works" | Aynı pencere açılır |

## 9. Ekran boyutları

`F12` → sol üstteki telefon/tablet simgesi (Device toolbar) ile genişliği değiştir.

| # | Genişlik | Beklenen |
|---|---|---|
| [ ] 9.1 | 1440 px (masaüstü) | Üç sütun: sol panel, sonuçlar, sağ panel |
| [ ] 9.2 | 1000 px (tablet) | Sonuçlar üstte, iki panel altta yan yana |
| [ ] 9.3 | 375 px (telefon) | Her şey alt alta, yatay kaydırma çubuğu yok |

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

## Sonraki aşamalarda eklenecek maddeler

Her aşama bittiğinde o aşamanın yeni özellikleri bu listeye eklenecek (ör. 1a'dan sonra: TR | EN düğmesi, dilin hatırlanması, sonuçların çevrilmemesi).
