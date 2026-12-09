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
- ✅ **114 otomatik testin tamamı geçiyor**

### 1b: Arama İçgörüleri paneli ⏳
### 1c: Sade ana sayfa ve koyu tema ⏳
### 1d: Mobil düzenleme ⏳
Bu aşamada ele alınacak bilinen sorunlar:
- Telefonda sonuç sayfası yana kayıyor (kaynak sekmeleri satırı ekrandan taşıyor). Bu sorun 1a'dan önce de vardı.
- 360 piksel genişlikte "Sadece ilgili olanlar (≥ 50)" yazısı iki satıra iniyor.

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

## Açık konular
- GitHub Pages ayarının "Branch: main" olduğu henüz doğrulanmadı (Settings → Pages).
- `asama-1` dalındaki son değişiklikler GitHub'a henüz gönderilmedi (push yapılmadı).
