# SearchLens yol haritası

Hedef: Google kadar sade ama arka planda olanları açıkça gösteren, modern ve kullanıcı dostu bir arama motoru.

Durum işaretleri: ✅ tamamlandı · ⏳ sıradaki · ⬜ planlandı

> Bütün çalışmalar `asama-1` dalında yapılıyor. `main` dalı ve canlı site (GitHub Pages) henüz **değişmedi**. Aşamalar onaylanmadan `main`'e birleştirilmeyecek.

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

**Aşama 1 tamamlandı. 129 otomatik testin tamamı geçiyor.**

## Aşama 2: Hız ve doğruluk ⬜
- Sonuçların geldikçe gösterilmesi, önbellek, BM25 puanlaması, Türkçe Wikidata araması

## Aşama 3: Anlam ayrımı ve önizleme ⬜
- "Apple" gibi çok anlamlı aramalarda seçenek sunma, fareyle üstüne gelince önizleme

## Aşama 4: Görsel ve video sekmeleri ⬜

## Aşama 5: Sunucu tarafı ve yapay zekâ ⬜
- Cloudflare Worker, Claude ile fotoğraf analizi

## Aşama 6: Ses ⬜
- Sonuçları sesli okuma
- Mikrofonla sesli arama

---

## Doğrulananlar
- ✅ GitHub Pages ayarı kontrol edildi: "Deploy from a branch", **Branch: main / (root)**. Canlı site yalnızca `main` dalından yayınlanır; `asama-1` dalına gönderilen değişiklikler canlı siteyi etkilemez.

## Açık konular
- `asama-1` dalındaki son değişiklikler GitHub'a henüz gönderilmedi (push yapılmadı) ve `main`'e birleştirilmedi; canlı sitede henüz yok.
- Sayfa düzeni (taşma, üst üste binme) `tests/index.html` içinde değil, ayrı bir tarayıcı betiğiyle kontrol edildi. Otomatik test sayfası hesapları, kaynakları, dili, içgörüleri ve temayı denetler.
