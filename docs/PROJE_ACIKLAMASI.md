# SearchLens: Projenin tam açıklaması

Bu belge projeyi **sıfırdan**, hiçbir şey bilmediğini varsayarak anlatır. Okuduktan sonra şunları yapabilmelisin:
- Projeyi birine sunarken her bölümün ne yaptığını açıklamak
- Kodda bir şeyi değiştirmek (yeni kaynak eklemek, renk değiştirmek, puanlamayı ayarlamak)
- Hocanın sorabileceği "bu nasıl çalışıyor?" sorularını cevaplamak

---

## İçindekiler
1. [Büyük resim: proje ne yapıyor?](#1-büyük-resim)
2. [Temel kavramlar: web nasıl çalışır?](#2-temel-kavramlar)
3. [Dosyalar ve görevleri](#3-dosyalar-ve-görevleri)
4. [Bir aramanın baştan sona yolculuğu](#4-bir-aramanın-yolculuğu)
5. [Süre ölçümü nasıl yapılıyor?](#5-süre-ölçümü)
6. [Sorgu analizi: örnekle](#6-sorgu-analizi)
7. [İlgililik puanı: örnekle](#7-ilgililik-puanı)
8. [Tekilleştirme](#8-tekilleştirme)
9. [Ekrandaki her bölüm ne anlatıyor?](#9-ekrandaki-bölümler)
10. [Güvenlik ve sağlamlık önlemleri](#10-güvenlik-ve-sağlamlık)
11. [Projeyi nasıl değiştirirsin?](#11-projeyi-değiştirmek)
12. [Sınırlamalar: dürüst olmak gereken yerler](#12-sınırlamalar)
13. [Geliştirme fikirleri](#13-geliştirme-fikirleri)
14. [Sunumda sorulabilecek sorular ve cevapları](#14-olası-sorular)
15. [Sözlük](#15-sözlük)

---

## 1. Büyük resim

Normal bir arama motoru (Google gibi) sana sadece **sonuçları** gösterir. Arka planda ne olduğunu göremezsin. SearchLens bunun tersini yapar: sonuçların yanında **mutfağı da** gösterir.

> **Benzetme: Restoran.** Normal bir restoranda yemeğin gelir, mutfağı görmezsin. SearchLens açık mutfaklı bir restoran gibi. Garson siparişini aynı anda 8 farklı mutfağa iletiyor (Wikipedia, GitHub, Stack Overflow...). Bir ekranda her mutfağın siparişi ne zaman aldığı, ne zaman pişirmeye başladığı, ne zaman teslim ettiği yazıyor. Gelen tabaklara da bir kalite puanı veriliyor.

Kısaca proje bir **meta-arama motoru**. Kendi veritabanı yok. Başka sitelerin arama servislerini kullanıp sonuçları birleştiriyor. Odağı **şeffaflık**: her ölçümü ekranda gösteriyor.

---

## 2. Temel kavramlar

### 2.1 Bir web sayfasının üç dili

| Dil | Görevi | Benzetme (ev) | Bu projede |
|---|---|---|---|
| **HTML** | İçerik ve iskelet: "burada bir başlık, burada bir tablo var" | Evin duvarları, odaları | `index.html` |
| **CSS** | Görünüm: renk, boyut, yerleşim | Boya, mobilya, dekorasyon | `css/style.css` |
| **JavaScript (JS)** | Davranış: "butona basınca şunu yap" | Elektrik tesisatı, düğmeler | `js/*.js` |

Tarayıcı `index.html`'i açar. HTML'in içindeki `<link>` satırı CSS'i, `<script>` satırları JS dosyalarını yükler.

### 2.2 İstemci (client) ve sunucu (server)
- **İstemci:** Senin tarayıcın. İsteği gönderen taraf.
- **Sunucu:** Wikipedia'nın bilgisayarları. İsteği cevaplayan taraf.

SearchLens'in kendine ait bir sunucusu **yok**. Bütün kod ziyaretçinin tarayıcısında çalışır. Bu yüzden GitHub Pages gibi sadece dosya barındıran ücretsiz bir yerde çalışabiliyor.

### 2.3 HTTP isteği ve cevabı
Tarayıcı bir sunucudan bir şey istediğinde bir **HTTP isteği** gönderir. Bu projede hep `GET` isteği gönderiyoruz, yani "bana veri ver" diyoruz.

Örnek istek adresi (URL):
```
https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=Turing%20machine&format=json&origin=*
└──────── sunucu ───────┘└─ yol ─┘└────────────────────── parametreler ──────────────────────────┘
```
- `?`'den sonrası **parametrelerdir**: `isim=değer` çiftleri, aralarında `&` var.
- `Turing%20machine`: boşluk URL'de olamaz, `%20`'ye çevrilir. Bunu `encodeURIComponent()` fonksiyonu yapar.

Sunucu bir **cevap** döndürür. Cevabın iki parçası var:
1. **Başlıklar (headers):** cevap hakkında bilgi: durum kodu, veri türü, boyut...
2. **Gövde (body):** verinin kendisi.

**HTTP durum kodları** (tabloda "HTTP" sütununda görürsün):

| Kod | Anlamı |
|---|---|
| **200** | Tamam, işte veri |
| **403** | Yasak (GitHub hız sınırında da bunu döndürür) |
| **404** | Bulunamadı |
| **429** | Çok fazla istek gönderdin, biraz bekle |
| **500** | Sunucuda bir hata oldu |

### 2.4 API nedir?
**API (Application Programming Interface)**, bir programın başka bir programla konuşma kuralıdır. Wikipedia'nın normal sayfası insanlar için (renkli, resimli). API'si ise programlar için: sadece ham veri döner.

> Benzetme: Restoranın menüsü insanlar içindir. API ise mutfağın tedarikçilerle kullandığı sipariş formudur. Belirli alanlar var, belirli biçimde doldurulur.

### 2.5 JSON nedir?
API'ler veriyi genelde **JSON** biçiminde döndürür. JSON, insanın da okuyabildiği bir veri yazım şeklidir:
```json
{
  "query": {
    "searchinfo": { "totalhits": 1234 },
    "search": [
      { "title": "Turing machine", "wordcount": 9000 },
      { "title": "Alan Turing", "wordcount": 12000 }
    ]
  }
}
```
- `{ }` **nesne** (object): isim–değer çiftleri
- `[ ]` **dizi** (array): sıralı liste

JavaScript'te `JSON.parse(metin)` bu metni kullanılabilir bir nesneye çevirir. Sonra `veri.query.search[0].title` diyerek `"Turing machine"`'e ulaşırız.

### 2.6 CORS nedir? (önemli)
Tarayıcılar güvenlik için bir kural uygular: **bir sitedeki JavaScript, başka bir siteye istek atıp cevabı okuyamaz.** Ancak o site "bana herkes istek atabilir" diye izin verirse okuyabilir. Bu izin sistemine **CORS (Cross-Origin Resource Sharing)** denir.

> Neden böyle bir kural var? Kötü niyetli bir site, senin tarayıcın üzerinden bankana istek atıp hesap bilgini okuyabilseydi felaket olurdu.

Seçtiğim 8 kaynağın hepsi CORS izni veriyor. Wikipedia'da adresteki `origin=*` parametresi bunu açıyor. Bir site CORS izni vermezse tarayıcı isteği engeller ve tabloda **"Network/CORS error"** görürsün.

### 2.7 Senkron ve asenkron, Promise, async/await
Bir sunucudan cevap gelmesi yüzlerce milisaniye sürebilir. JavaScript bu sırada **donup beklemez**, başka işlere devam eder. Cevap gelince "haber verilir". Buna **asenkron** çalışma denir.

- `fetch(url)` hemen bir **Promise** döndürür. Promise, "ileride bir sonuç vereceğim" sözüdür. Kargo takip numarası gibi düşünebilirsin.
- `await` "bu söz yerine gelene kadar bu fonksiyonda bekle" demektir. Sayfanın geri kalanı donmaz.
- `async function` içinde `await` kullanılabilen bir fonksiyondur.

### 2.8 Paralel istek: `Promise.all`
Projenin en önemli tasarım kararlarından biri bu.

**Sıralı (yavaş) yol:**
```
Wikipedia [====]
                GitHub [======]
                              Crossref [========]
Toplam: 4 + 6 + 8 = 18 birim
```
**Paralel (bizim) yol:**
```
Wikipedia [====]
GitHub    [======]
Crossref  [========]
Toplam: en uzunu = 8 birim
```
Kodda:
```js
const promises = active.map((src) => runSource(src, ...)); // 8 isteği AYNI ANDA başlat
const recs = await Promise.all(promises);                   // hepsi bitene kadar bekle
```
`Promise.all` "hepsi bitince haber ver" demektir. Toplam süre **en yavaş kaynağın süresi** kadar olur. Ekrandaki **"Parallel speed-up"** kartı tam olarak bu kazancı gösteriyor: `toplam süreler ÷ gerçek süre`. Örneğin 5.2× demek, istekler sırayla gönderilseydi arama 5.2 kat uzun sürerdi demek.

---

## 3. Dosyalar ve görevleri

```
search-lens/
├── index.html        ~255 satır  Sayfanın iskeleti
├── css/style.css     ~990 satır  Görünüm: renk paleti, yazı tipleri, ana sayfa ve sonuç sayfası düzeni
├── assets/                       Logo (logo.svg) ve sekme simgesi (favicon.svg)
├── js/lang/en.js     ~250 satır  İngilizce arayüz metinleri (sözlük)
├── js/lang/tr.js     ~250 satır  Türkçe arayüz metinleri (sözlük)
├── js/i18n.js        ~260 satır  Dil motoru: TR | EN düğmesi, çeviri, sayı/saat biçimleri
├── js/theme.js       ~110 satır  Açık / koyu tema (sayfa çizilmeden önce, <head> içinde yüklenir)
├── js/insights.js    ~100 satır  Arama İçgörüleri: biten bir aramanın özeti (yalnızca okur)
├── js/ranking.js     ~190 satır  Sorgu analizi, puanlama, tekilleştirme (saf mantık)
├── js/bm25.js        ~110 satır  İkinci puanlama seçeneği: BM25 (saf mantık; varsayılan değil)
├── js/sources.js     ~210 satır  8 kaynağın tanımları
├── js/drawer.js      ~200 satır  "Perde arkası" çekmecesi: aç / kapat, sekmeler, klavye, panelleri sabitleme
├── js/menu.js        ~110 satır  Açılır menüler (⋯, "More ▾", "Filter"): aç / kapat, Esc, dışarı tıklama, ↑ ↓
├── js/share.js       ~95 satır   Paylaşılabilir link: adresteki ?q= okuma / yazma, bağlantıyı kopyalama
├── js/retry.js       ~80 satır   "Tekrar dene": hangi kaynaklar yeniden sorulur, cevapları birleştirme (saf mantık)
├── js/cache.js       ~105 satır  Önbellek: kaynak + sadeleştirilmiş sorgu başına cevap; 10 dakika, en çok 30 kayıt (saf mantık)
├── js/stream.js      ~60 satır   Geldikçe gösterme: yeni sonucun ekranda nereye gireceği, liste zıplamadan (saf mantık)
├── js/judge.js       ~160 satır  👍 / 👎: gerçek isabet ve puanlamanın kullanıcıyla uyumu (saf mantık)
├── js/senses.js      ~240 satır  "Bunu mu kastettin?": çok anlamlı aramaların anlamları, bilinirlikleri, sayfaları (saf mantık)
├── js/preview.js     ~100 satır  Önizleme: 400 ms bekleme kuralı, Wikipedia sayfa özetini okuma (saf mantık)
├── js/stats.js       ~60 satır   Ölçüm istatistiği: ortalama, örneklem std sapması, medyan, en küçük, en büyük (saf mantık)
├── js/measure.js     ~195 satır  Ölçüm laboratuvarı: aynı arama 5 kez, önbelleksiz; kaynak başına hız tablosu
├── js/compare.js     ~160 satır  İki aramayı karşılaştırma: arama kayıtları, ortak sonuçlar (Jaccard), karşılaştırma görünümü
├── js/images.js      ~195 satır  Görseller sekmesi: Commons, NASA ve Openverse istek adresleri ve cevapları tek biçimde (başlık, sayfa, küçük resim, yazar, lisans)
├── js/videos.js      ~110 satır  Videolar sekmesi: Commons ve NASA video istekleri ve cevapları (aynı biçim + süre), "3:25" süre biçimi
├── js/voice.js       ~135 satır  Sesli arama: arayüz dili → tr-TR / en-US, hata kodu → sade mesaj, tek dinleme oturumu (tarayıcının ses tanıması)
├── js/speak.js       ~145 satır  Sesli okuma: metin temizliği, metnin dili, ses seçimi, aynı anda tek okuma (tarayıcının sesi)
├── js/csv.js         ~125 satır  CSV indirme (ölçüm, sonuçlar, karşılaştırma): Excel için güvenli hücreler, TR'de ; ve ondalık virgül, EN'de , ve nokta
├── js/pwa.js         ~65 satır   Telefona yüklenebilir uygulama: service worker kaydı, "Yeni sürüm hazır" bildirimi
├── js/app.js         ~1900 satır Akışı yöneten ana dosya + ekrana çizim
├── tests/index.html              Tarayıcıda çalışan otomatik testler (303 test)
├── tests/dokunma-testi.py        Telefon dokunma testi: düğmelere parmakla dokunur gibi dener (395 kontrol)
├── tests/duzen-testi.py          Düzen testi: 21 genişlik × 2 görünüm × 27 durum; taşma, üst üste binme, kontrast (1134 ekran)
├── tests/e2e/                    Uçtan uca testler: sayfayı kullanıcı gibi kullanır, internetsiz (14 dosya, 386 kontrol; ortak.py = ortak yardımcılar)
├── tests/hepsini-calistir.py     Bütün testleri sırayla çalıştırıp tek özet verir
├── manifest.json                 Uygulama bilgisi: ad, renkler, ikonlar (telefona yüklemek için)
├── sw.js                         Service worker: site dosyalarını internetsiz açılabilsin diye saklar
├── assets/icons/                 Uygulama ikonları (192, 512, maskable 512, iPhone için 180 px)
├── README.md                     GitHub'daki tanıtım sayfası
├── LICENSE                       MIT lisansı: başkaları kodu kullanabilir, adını korumak şartıyla
├── screenshot.png                README'de görünen ekran görüntüsü
├── .gitignore                    Git'in görmezden geleceği dosyalar (Mac/Windows çöpleri)
└── docs/                         Türkçe belgeler (bu dosya, GitHub rehberi, kontrol listesi, yol haritası)
```

### Neden üç ayrı JS dosyası?
Buna **sorumlulukların ayrılması (separation of concerns)** denir. Her dosyanın tek bir işi var:
- `ranking.js` → **"Ne kadar iyi?"** Sayfayla hiç ilgilenmez, sadece hesap yapar. Bu yüzden ekransız (Node.js ile) test edilebilir.
- `sources.js` → **"Nereye sorayım, cevabı nasıl okuyayım?"** Yeni bir kaynak eklemek için sadece buraya dokunursun.
- `app.js` → **"Ne zaman, hangi sırayla?"** Diğer ikisini kullanır, ekranı çizer.

Yükleme sırası önemli. `index.html`'in en altında:
```html
<script src="js/lang/en.js"></script>   <!-- 1. sözlükler -->
<script src="js/lang/tr.js"></script>
<script src="js/i18n.js"></script>      <!-- 2. dil motoru (sözlükleri kullanır) -->
<script src="js/ranking.js"></script>   <!-- 3. yardımcılar -->
<script src="js/sources.js"></script>
<script src="js/insights.js"></script>
<script src="js/app.js"></script>       <!-- 4. en son, çünkü diğerlerini kullanıyor -->
```
`js/theme.js` ise bunlardan ayrı olarak sayfanın en başında, `<head>` içinde yüklenir. Böylece koyu tema seçilmişse sayfa daha çizilmeden koyu açılır.
`ranking.js` kendini `window.Ranking`, `sources.js` `window.Sources`, `i18n.js` ise `window.I18n` adıyla tanıtır. `app.js` bunları oradan alır.

### Dil sistemi (Türkçe / İngilizce)
- Ekrandaki her yazının bir **anahtarı** var, ör. `kpi.totalTime`. Sözlükte bu anahtarın karşılığı yazar: `en.js`'te "Total time", `tr.js`'te "Toplam süre". Kod yazıyı doğrudan yazmaz, `t('kpi.totalTime')` diye sözlükten ister.
- Değişen kısımlar süslü parantezle yazılır: `'Son arama {t} sürdü'` → "Son arama 540 ms sürdü".
- İngilizcede tekil/çoğul ayrılır ("1 answer" / "2 answers"); Türkçede sayıdan sonra çoğul eki gelmediği için tek biçim yeterli ("2 cevap").
- `index.html`'deki sabit yazılar `data-i18n="…"` işaretiyle çevrilir; JavaScript'in yazdıkları `t()` ile.
- Seçilen dil tarayıcıda `al.lang` adıyla saklanır. Varsayılan dil İngilizce.
- Dil değişince `app.js` ekranı **bellekteki verilerden yeniden çizer**; arama tekrar yapılmaz.
- Tema da aynı mantıkla çalışır: CSS'te her renk bir **değişken** (ör. `--bg`, `--text`). Koyu tema yalnızca bu değişkenlerin değerlerini değiştirir; `<html data-theme="dark">` olunca devreye girer. Seçim `al.theme` adıyla saklanır.
- **Arama İçgörüleri** paneli `js/insights.js` ile hesaplanır. Bu dosya biten aramanın sonuçlarını yalnızca **okur**; puanları ve sırayı değiştirmez. Eşikler sayfanın geri kalanıyla aynıdır: 70 ve üstü yüksek, 50 ve üstü ilgili.
- **Arama sonuçları çevrilmez.** Puan, sonucun başlığı ve açıklaması üzerinden hesaplandığı için kaynakların verdiği metinler olduğu gibi kalır; "Author: …" gibi SearchLens'in eklediği etiketlerin yalnızca **ekranda gösterilen** hâli çevrilir. Böylece aynı sonuç iki dilde de aynı puanı alır.

### Neden hiç kütüphane (React, Chart.js vb.) yok?
- Kurulum gerekmesin, çift tıklayınca çalışsın.
- Her satırı anlayabilesin. Grafikler bile sadece HTML kutuları ve CSS genişlikleriyle çizildi.
- Sayfa çok hafif (~80 KB), hızlı açılır.

---

## 4. Bir aramanın yolculuğu

"Turing machine" yazıp Enter'a bastığında sırayla şunlar oluyor (`app.js` içindeki `search()` fonksiyonu):

```
 Enter
   │
   ▼
┌──────────────────────┐
│ 1. Sorgu analizi      │  "Turing machine" → terimler: [turing, machine]
└──────────┬───────────┘
           ▼
┌──────────────────────┐
│ 2. İstek dağıtımı     │  8 kaynağa aynı anda fetch()
└──────────┬───────────┘
           ▼
┌──────────────────────────────────────────────────────┐
│ 3. Cevapları bekleme (her kaynak kendi içinde):        │
│    gönder → başlıklar geldi → gövde indi → JSON çözüldü │
│    → her sonuca puan verildi                           │
└──────────┬───────────────────────────────────────────┘
           ▼
┌──────────────────────┐
│ 4. Birleştir+tekilleş │  Tüm listeler tek listede, aynı URL'ler birleşir
└──────────┬───────────┘
           ▼
┌──────────────────────┐
│ 5. Sırala             │  Puana göre büyükten küçüğe
└──────────┬───────────┘
           ▼
┌──────────────────────┐
│ 6. Ekrana çiz         │  Kartlar, işlem hattı, zaman çizelgesi, tablo, sonuçlar
└──────────────────────┘
```

Her aşamanın süresi `stage()` adlı küçük bir fonksiyonla ölçülüyor:
```js
let mark = t0;
const stage = (name, detail) => {
  const now = performance.now();
  stages.push({ name, dur: now - mark, detail }); // bir önceki işaretten bu yana geçen süre
  mark = now;                                     // yeni işaret
};
```
> Benzetme: Kronometrenin **"tur" (lap)** düğmesi. Her basışta bir önceki turdan bu yana geçen süreyi kaydeder.

Bu süreler ekrandaki **"Processing pipeline"** bölümünde görünür. Genelde "Waiting for responses" aşaması açık ara en uzunudur. Bu da önemli bir gözlem: **bir meta-arama motorunda darboğaz ağdır, hesaplama değil.** Puanlama gibi işler 1 ms bile sürmez.

### Tek bir kaynağın işlenmesi: `runSource()`
```js
const rec = { start: performance.now() - t0 };      // (a) başlangıç zamanı

const res  = await fetch(url, { signal });          // istek gönderildi...
rec.headersAt = performance.now() - t0;             // (b) başlıklar geldi = ilk bayt

const text = await res.text();
rec.bodyAt = performance.now() - t0;                // (c) gövde tamamen indi

const data   = JSON.parse(text);                    // metni nesneye çevir
const parsed = src.parse(data);                     // kaynağa özel okuma
// ... puanlama ...
rec.end = performance.now() - t0;                   // (d) işleme bitti
```
Bu dört an (a, b, c, d) zaman çizelgesinin üç renkli parçasını oluşturur. Ayrıntısı bir sonraki bölümde.

### Zaman aşımı (timeout): `AbortController`
Bir site hiç cevap vermezse sonsuza kadar beklemek istemeyiz:
```js
const ctrl  = new AbortController();
const timer = setTimeout(() => ctrl.abort(), timeoutMs); // 8 sn sonra isteği iptal et
fetch(url, { signal: ctrl.signal });
```
> Benzetme: Pizza siparişi verip "40 dakikada gelmezse iptal" demek.

İptal edilen istek `AbortError` hatası verir. Kod bunu yakalar ve tabloda "⏱ timeout" yazar. Ekrandaki **Timeout** menüsü bu süreyi değiştirir. 3 saniye seçersen yavaş kaynakların (genelde Crossref) zaman aşımına düştüğünü görebilirsin. Sunumda canlı göstermek için güzel bir deney.

### Hata yönetimi: `try / catch / finally`
```js
try {
  // her şeyin yolunda gittiği senaryo
} catch (err) {
  // bir şey patlarsa buraya düşer: ağ hatası, zaman aşımı, HTTP 429...
} finally {
  clearTimeout(timer); // her durumda zamanlayıcıyı temizle
}
```
Önemli nokta: **bir kaynağın hatası diğerlerini etkilemiyor.** Stack Overflow 429 verse bile diğer 7 kaynağın sonuçları gelir. Buna **zarif bozulma (graceful degradation)** denir.

---

## 5. Süre ölçümü

### `performance.now()` neden `Date.now()` değil?
| | `Date.now()` | `performance.now()` |
|---|---|---|
| Hassasiyet | 1 milisaniye | Milisaniyenin kesirleri (mikrosaniye düzeyi) |
| Bilgisayarın saati değişirse | Etkilenir (ileri geri atlayabilir) | Etkilenmez, hep ileri gider |
| Kullanım | "Saat kaç?" | "Ne kadar sürdü?" |

Süre ölçmek için doğru araç `performance.now()`. Ölçümler sayfanın açıldığı andan itibaren, kesirli milisaniye cinsinden.

### Zaman çizelgesindeki üç renk

```
  (a) gönderildi       (b) ilk bayt        (c) gövde indi   (d) bitti
      │────── gri ───────│───── mavi ───────│──── yeşil ─────│
      Waiting + first byte    Download          Processing
```

1. **Gri: Waiting + first byte (bekleme + ilk bayt).** İçinde şunlar var:
   - **DNS:** `en.wikipedia.org` adının IP adresine çevrilmesi. Telefon rehberinde numara aramak gibi.
   - **TCP:** Sunucuyla bağlantı kurulması (el sıkışma).
   - **TLS:** Bağlantının şifrelenmesi (`https`'teki `s`).
   - **Sunucunun düşünme süresi:** Sunucunun kendi veritabanında araması.
   - İlk verinin ağdan sana ulaşması.

   Bu süreye genelde **TTFB (Time To First Byte)** denir. Neredeyse her zaman en uzun parça budur.
2. **Mavi: Download (indirme).** Cevabın gövdesinin tamamen inmesi. Veri küçük olduğu için (birkaç KB) genelde çok kısa.
3. **Yeşil: Processing (işleme).** `JSON.parse`, sonuçların ortak biçime çevrilmesi ve puanlama. Genelde 1 ms'nin altında, çubukta zor görünür.

4. **Kırmızı çizgili:** İstek başarısız oldu (hata ya da zaman aşımı).

### Hacker News'teki "server-side: 3 ms" nedir?
Hacker News'in arama motoru (Algolia) cevabın içinde **kendi sunucusunda aramanın kaç ms sürdüğünü** de yazıyor (`processingTimeMS`). Toplam süre 300 ms, sunucu içi süre 3 ms ise geri kalan ~297 ms **ağda** geçmiş demektir: verinin İstanbul'dan ABD'deki sunucuya gidip gelmesi. Bu, ağ gecikmesinin ne kadar baskın olduğunu gösteren güzel bir kanıt.

### Fareyle üstüne gelince çıkan DNS / TCP / TLS
Bu ayrıntılar tarayıcının **Resource Timing API**'sinden (`performance.getEntriesByName(url)`) okunuyor. Ama tarayıcı güvenlik nedeniyle başka sitelerin bu ayrıntılarını **gizler**. Sunucu `Timing-Allow-Origin` başlığıyla izin verirse gösterir. İzin vermeyenlerde "hidden by the server" yazar. Wikipedia gibi bazı siteler izin veriyor.

### "Size" (boyut) sütunu
Cevabın **açılmış** hâlinin bayt cinsinden boyutu (`new Blob([text]).size`). Sunucular veriyi genelde sıkıştırarak (gzip) gönderir, yani ağdan geçen gerçek miktar daha küçüktür.

---

## 6. Sorgu analizi

`ranking.js` → `analyzeQuery()`. Örnek sorgu: **"The history of Turing machines"**

| Adım | İşlem | Sonuç |
|---|---|---|
| 1. Küçük harf | `toLocaleLowerCase('tr')` | `the history of turing machines` |
| 2. Türkçe sadeleştirme | ç→c, ğ→g, ı→i, ö→o, ş→s, ü→u | (bu örnekte değişmez) |
| 3. Aksan silme | `é → e` gibi | (değişmez) |
| 4. Kelimelere bölme | Harf/rakam olmayan her şey ayraç | `[the, history, of, turing, machines]` |
| 5. Dolgu kelimeleri atma | `the`, `of` listede var | `[history, turing, machines]` |

**Dolgu kelimeleri (stopwords):** "the, of, and, ve, ile, bir, için..." gibi her yerde geçen ve anlam taşımayan kelimeler. Bunlar puanlamaya katılırsa "the" geçen her sonuç puan alırdı.

**Türkçe sadeleştirme neden gerekli?** Kullanıcı "kuantum bilgisayar" yazar, başlıkta "Kuantum Bilgisayarı" geçer. "ı" ile "i" farklı harf olduğu için eşleşmeyebilirdi. İkisi de `i`'ye çevrilince sorun kalmaz. Ayrıca Türkçede büyük "I"nın küçüğü "ı"dır. `toLocaleLowerCase('tr')` bunu doğru yapar, sonra "ı" da "i"ye çevrilir.

Bu adımlar **Sistem Günlüğü**'nde de yazıyor:
```
Query analysis: normalized="the history of turing machines" · terms=[history, turing, machines] · stopwords removed=[the, of]
```

---

## 7. İlgililik puanı

`ranking.js` → `scoreResult()`. Her sonuç 0–100 arası puan alır:

| Bileşen | En fazla | Mantığı |
|---|---|---|
| Başlıkta terim kapsaması | **45** | Başlık en önemli yer. Terimler başlıktaysa sonuç büyük ihtimalle konuyla ilgili |
| Açıklamada terim kapsaması | **20** | Açıklamada geçmesi de iyi ama başlık kadar güçlü değil |
| Tam ifade eşleşmesi | **15** | Kelimeler yan yana ve aynı sırada mı? "turing machine" ile "machine ... turing" farklı |
| Başlık sorguyla başlıyor | **10** | "Turing machine" araması için "Turing machine simulator" çok güçlü bir işaret |
| Kaynağın kendi sıralaması | **10** | Wikipedia'nın kendi arama motoru da akıllı. Onun 1. sırasına biraz güven |

### Kelime eşleşme dereceleri: `termMatch()`
| Durum | Puan çarpanı | Örnek |
|---|---|---|
| Birebir aynı | 1.00 | `machine` = `machine` |
| Kelime terimle başlıyor (ek almış) | 0.75 | `machine` → `machines`, `kedi` → `kediler` |
| Terim kelimeyle başlıyor | 0.60 | `machines` aranıyor, başlıkta `machine` var |
| 1 harf fark (yazım hatası) | 0.50 | `trasistor` → `transistor` |
| Eşleşme yok | 0 | |

1 harf farkı **Levenshtein (düzenleme) mesafesi** ile hesaplanıyor: bir kelimeyi diğerine çevirmek için kaç harf eklemek, silmek veya değiştirmek gerekir? `trasistor → transistor` için 1 ekleme yeterli, mesafe = 1. Kısa kelimelerde yanlış eşleşme olmasın diye bu kural sadece 5+ harfli terimlere uygulanıyor.

### Hesaplama örneği 1
**Sorgu:** `Turing machine` → terimler `[turing, machine]`, ifade `"turing machine"`
**Sonuç:** Başlık *"Universal Turing machine"*, açıklama *"A Turing machine is a model…"*, Wikipedia'nın 5 sonucu içinde **3.** sırada (indeks 2)

| Bileşen | Hesap | Puan |
|---|---|---|
| Başlık kapsaması | turing ✓ (1), machine ✓ (1) → ortalama 1.0 × 45 | **45** |
| Açıklama kapsaması | ikisi de var → 1.0 × 20 | **20** |
| Tam ifade | "universal **turing machine**" içinde geçiyor | **15** |
| Başlık sorguyla başlıyor mu? | "universal…" ile başlıyor → hayır | **0** |
| Kaynak sırası | 10 × (1 − 2/5) = 10 × 0.6 | **6** |
| **Toplam** | | **86** |

### Hesaplama örneği 2
**Aynı sorgu**, başlık *"Alan Turing"*, açıklama aynı, kaynakta **2.** sırada (indeks 1)

| Bileşen | Hesap | Puan |
|---|---|---|
| Başlık kapsaması | turing ✓ (1), machine ✗ (0) → ortalama 0.5 × 45 | **22.5** |
| Açıklama kapsaması | ikisi de var | **20** |
| Tam ifade | başlıkta yok, açıklamada var | **7** |
| Başlık sorguyla başlıyor mu? | hayır | **0** |
| Kaynak sırası | 10 × (1 − 1/5) | **8** |
| **Toplam** | 57.5 → yuvarlanır | **58** |

Ekranda her sonucun altında **"Why 86 points?"** yazısına tıklayınca bu tablo görünür. Sitenin "şeffaflık" fikrinin en önemli parçası bu.

### Renkler ve "relevant" eşiği
- **70+** yeşil: çok ilgili
- **50–69** sarı: ilgili
- **0–49** gri: zayıf

**Estimated precision (tahmini isabet)** = puanı ≥ 50 olan sonuçların oranı. Bilgi erişimi (information retrieval) alanında **precision**, "bulunan sonuçların ne kadarı gerçekten ilgili?" sorusunun cevabıdır. Gerçek precision için her sonucu bir insanın "ilgili/ilgisiz" diye etiketlemesi gerekir. Biz metin eşleşmesiyle **tahmin** ediyoruz. Sunumda bunu açıkça söylemek seni güçlü gösterir.

### İkinci seçenek: BM25 (Aşama 2e)
`js/bm25.js`. **Filtrele → Puanlama** menüsünden "Klasik" yerine "BM25" seçilebilir. Varsayılan Klasik'tir; seçim tarayıcıda hatırlanır (`al.scoring`). Seçimi değiştirmek yeni arama yapmaz, aynı sonuçları yeniden puanlar.

- **Derlem:** O aramada gelen bütün sonuçlar (başlık + açıklama).
- **Nadirlik (idf):** Bir terim az sonuçta geçiyorsa daha değerlidir: `idf = ln(1 + (N − n + 0,5) / (n + 0,5))`. N sonuç sayısı, n terimin geçtiği sonuç sayısıdır.
- **Doyma (k1 = 1,2):** Terimin 2. ve 3. kez geçmesi puanı artırır ama giderek daha az: `tf·(k1+1) / (tf+k1)`.
- **Uzunluk etkisi (b = 0,75):** Ortalamadan uzun bir metinde aynı terim daha az değerlidir.
- **BM25F:** Başlıkta geçmek açıklamada geçmekten 3 kat değerlidir.
- **Türkçe:** Kelime eşleşmesi klasik puandakiyle aynıdır (`termMatch`). Harf katlama, ek eşleşmesi ve yazım hatası payı korunur. Örneğin "kediler" kelimesi "kedi" terimi için 0,75 kez sayılır.
- **0–100'e çevirme:** Ortalama uzunlukta bir başlıkta her terim bir kez geçerse 100 puan verilir; üstü 100 sayılır. Böylece "≥ 50 ilgili" eşiği iki yöntemde de anlamlıdır. Eşit puanlılar ham BM25 değerine göre sıralanır.
- **"Neden N puan?"** tablosu BM25'te terim terim çalışır: başlıkta ve açıklamada kaç kez geçtiği, nadirlik ve uzunluk etkisi.

### Wikidata'nın eşleşen adı (Aşama 2e)
Wikidata cevabında sonucun **hangi adla bulunduğu** yazar (`match`). Türkçe arayüzde "Turing machine" arayınca başlık "Turing makinesi" gelir ama eşleşen ad "Turing machine"dır. Bu ad başlıktan farklıysa (yalnızca harf/şapka farkı sayılmaz) `ranking.js` → `scoreWithMatch()` sonucu bir de bu adı başlık sayarak puanlar ve **yüksek olanı** alır. `scoreResult()` değişmedi; eşleşen adı olmayan sonuçlar aynen eski puanını alır. BM25'te de başlık alanı, sorgu terimlerini daha çok içeren ad olur. Sonucun altında küçük gri bir satır "eşleşen ad: …" diye gösterilir; "Neden N puan?" tablosunda da bir not çıkar.

Gerçek aramalarda iki yöntemin karşılaştırması ve hangisinin varsayılan olması gerektiğine dair öneri: [PUANLAMA_KARSILASTIRMA.md](PUANLAMA_KARSILASTIRMA.md).

---

## 8. Tekilleştirme

Farklı kaynaklar aynı sayfayı getirebilir. Örneğin Hacker News'teki bir haber, GitHub'daki bir repoya link verebilir. `dedupe()`:
1. Her URL'yi sadeleştirir (`normalizeUrl`): `https://www.GitHub.com/foo/turing/` → `github.com/foo/turing`
   - `https://` atılır, `www.` atılır, sondaki `/` atılır, küçük harfe çevrilir.
2. Aynı sadeleştirilmiş URL'ye sahip sonuçlardan **puanı yüksek olanı** tutar.
3. Diğerinin kaynağını "**also in: Hacker News**" etiketi olarak ekler.

Bunun için bir `Map` (anahtar → değer sözlüğü) kullanılıyor. Anahtar sadeleştirilmiş URL. Her sonuç için "bu anahtar daha önce görüldü mü?" diye bakılıyor. Bu işlem sonuç sayısıyla doğru orantılı, yani O(n) sürede çalışıyor.

---

## 9. Ekrandaki bölümler

Sitenin iki hâli var. Hangisinde olduğumuzu `<body>` etiketindeki sınıf belirliyor (`is-home` ya da `is-results`). Geçişi `app.js` içindeki `setMode()` fonksiyonu yapıyor. Aynı arama kutusu iki hâlde de kullanılıyor, sadece CSS onu farklı yere yerleştiriyor.

### Ana sayfa (Google tarzı)
```
                                                         ⋯
                 🔍 SearchLens
        ┌──────────────────────────────────────┐
        │ 🔍 Search Wikipedia, GitHub, ...    🔍 │
        └──────────────────────────────────────┘
                 [Search]  surprise me
        Try: (en çok 4 örnek arama, küçük ve soluk)
                         ⚙
              Recent: (en çok 4 önceki arama)
```
- **Surprise me:** örnek aramalardan rastgele birini çalıştırır (Google'daki "I'm Feeling Lucky" gibi).
- **⚙ (dişli):** tıklayınca kaynak seçimi ve zaman aşımı ayarı açılır. Üzerine gelince "8 sources · 8 s timeout" özetini gösterir.
- **Recent:** önceki aramaların. Tıklayınca tekrar arar.
- **⋯ (sağ üst):** dil (TR | EN), açık / koyu tema, "How it works" ve GitHub bu menüde.

### Sonuç sayfası (sade görünüm 2a, sakin tasarım 2b)
```
┌ 🔍 SearchLens  [ Turing machine        🔍 ] ⚙          [≡ Behind the scenes]  ⋯ ┐
│                All 15 · Wikipedia (TR) 5 · Wikipedia (EN) 5 · Wikidata 3 · More ▾  [Filter] │
├───────────────────────────────────────────────────────────────────────────────────┤
│                ● 15 results · 0.5 s                                    Details ▾  │
│                · Wikipedia (EN) · en.wikipedia.org › wiki › Turing_machine        │
│                Turing machine                                             100     │
│                A Turing machine is a model ... (en çok 2 satır)                   │
└───────────────────────────────────────────────────────────────────────────────────┘
```
Varsayılan düzen tek sütundur. Sonuçlar arama kutusunun hizasında durur. Ekranda yalnızca gerekenler var; geri kalanı bir tık uzakta:
- **Kaynak sekmeleri:** "All" + en çok sonuç veren 3 kaynak. Kalanlar **More ▾** listesinde; oradan seçilen kaynağın adı düğmede yazar. Bir satıra sığmayan sekme (telefonda) kesik gösterilmez, "More ▾" listesine geçer; ekran genişliği değişince ve yazı tipleri yüklenince yeniden ölçülür.
- **Filter:** sıralama (relevance / source) ve "Relevant only (≥ 50)". Varsayılandan farklı bir seçim varsa düğmede küçük bir nokta görünür.
- **Kısa özet satırı:** renkli değerlendirme noktası (yeşil: güçlü, sarı: karışık, kırmızı: zayıf; adı noktanın üzerinde ve ekran okuyucuda) + sonuç sayısı ve süre.
- **Sonuç:** küçük gri "kaynak · adres yolu", başlık, en çok 2 satır açıklama. Bilgi satırı (kaynaktaki sırası, kelime sayısı, tarih, oy, "also in") fareyle üzerine gelince, klavyeyle odaklanınca veya puan açılınca görünür. **Puan** küçük bir sayıdır; tıklayınca "Why N points?" tablosu açılır.
- **Details:** Arama İçgörülerinin tamamını açar: önce eski uzun satır (kaç kaynaktan kaç sonuç, süre, tahmini isabet), sonra puan dağılımı, en ilgili kaynaklar, öneriler. Seçim hatırlanır, varsayılan kapalı.
- **Behind the scenes (Perde arkası):** eski sol ve sağ panellerin hepsini tek bir çekmecede toplar. Masaüstünde sağdan kayar, telefonda alttan açılır. Esc, ✕ veya dışarı tıklamayla kapanır. Sekmeler arasında ← → tuşlarıyla geçilir, çekmece açıkken Tab tuşu çekmecenin içinde kalır.

Çekmecedeki **Pin panels to the sides (Panelleri yanlarda sabitle)** seçeneği v1.0'daki üç sütunlu düzeni geri getirir: solda Overview, Pipeline ve History; sağda Timeline, Sources ve System log. Seçim `al.pinPanels` anahtarıyla hatırlanır. Panellerin içeriğini yine `app.js` çizer; `drawer.js` yalnızca hangi panelin nerede görüneceğine karar verir.

| Bölüm | Nerede | Ne gösterir? | Nereden gelir? |
|---|---|---|---|
| **Logo** | Sol üst | Tıklayınca ana sayfaya döner | `goHome()` |
| **Durum ışığı** | Ekranda görünmez, ekran okuyucular duyurur | Hazır / aranıyor / son arama süresi | `setStatus()` |
| **Kaynak sekmeleri** | Arama çubuğunun altı | All + en çok sonuç veren 3 kaynak; kalanlar "More ▾" listesinde. Tıklayınca o kaynağın sonuçları süzülür | `renderFilterChips()`, `Menu.splitTop()` |
| **Özet satırı** | Sonuçların üstü | Değerlendirme noktası + "15 results · 0.5 s" + Details | `renderResultStats()`, `renderInsights()` |
| **Sonuçlar** | Orta | Kaynak, adres yolu (breadcrumb), başlık, açıklama, puan; puana tıklayınca "Why N points?" | `renderResults()` |
| **Overview** | Çekmece (sabitlenince sol) | 6 özet sayı. "high / partial" gibi etiketler renge ek olarak simge ve yazıyla da durumu söyler | `renderKpis()` |
| **Processing pipeline** | Çekmece (sabitlenince sol) | 6 aşama ve her birinin süresi, dikey adımlar hâlinde | `stage()` ölçümleri |
| **Search history** | Çekmece (sabitlenince sol) | Son 15 arama. Tıklayınca tekrar arar | `localStorage` |
| **Timeline** sekmesi | Çekmece (sabitlenince sağ) | Her kaynak için zaman çubuğu (waterfall). Üstüne gelince ayrıntı | (a)(b)(c)(d) anları |
| **Sources** sekmesi | Çekmece (sabitlenince sağ) | Kaynak bazında ayrıntılar: HTTP, ilk bayt, boyut, sonuç... İstekler sürerken canlı güncellenir | `updateRow()` |
| **System log** sekmesi | Çekmece (sabitlenince sağ) | Her olayın zaman damgalı kaydı | `log()` |
| **Tekrar dene (N)** | Özet satırında, yalnızca hata varsa | Yalnızca hata veren veya zaman aşımına uğrayan kaynakları yeniden sorar; Sources sekmesinde her hatalı satırda da var | `retry()`, `Retry.plan()`, `Retry.combine()` |
| **Copy link** | ⋯ menüsü (yalnızca sonuç sayfasında) | `?q=...` bağlantısını kopyalar, altta kısa bir "Copied" bildirimi çıkar | `Share.shareUrl()`, `Share.copyText()` |
| **How it works** | ⋯ menüsü ve alt bilgi | Yöntem açıklaması, açılır pencere (dialog) | `index.html`'de sabit metin |

Ekran daraldıkça düzen kendini ayarlıyor (responsive tasarım):
- **1280 pikselden dar:** sağ üst menü arama kutusunun üstüne kendi satırına geçer.
- **720 pikselden dar** (telefon): çekmece alttan açılır; "Behind the scenes" düğmesi yalnızca simge olarak görünür. Puan rozeti başlığın üstüne küçük bir etiket olarak geçer.
- Paneller sabitlenmişse: 1080 pikselden darda sonuçlar üstte, iki panel altta yan yana; 720 pikselden darda her şey alt alta.

### Paylaşılabilir link ve "Tekrar dene" (Aşama 2c)
**Link.** Arama yapılınca adres `index.html?q=turing+machine` olur. Bunu `history.pushState` yapar: sayfa yeniden yüklenmez, yalnızca adres çubuğu ve tarayıcı geçmişi değişir. Türkçe harfler adreste kodlanır (`yazılım` → `yaz%C4%B1l%C4%B1m`). Böyle bir adresle açılan sayfa aramayı kendiliğinden başlatır. Tarayıcının geri / ileri tuşları `popstate` olayını tetikler; o zaman adresteki arama (ya da ana sayfa) gösterilir ve geçmişe yeni kayıt eklenmez. Dil ve tema adresi değiştirmez. Sayfa dosya olarak (`file://`) açıldığında tarayıcı adres yazmayı reddederse hata yakalanır ve bu adım sessizce atlanır.

**Tekrar dene.** Yalnızca hata veren veya zaman aşımına uğrayan kaynaklar yeniden sorulur; cevap vermiş kaynaklara yeni istek gitmez. Yeni cevaplar eski hatalı kayıtların yerine konur (`Retry.mergeRecs`), sonra normal aramadaki adımların aynısı yapılır: birleştirme, tekilleştirme, puana göre sıralama (`Retry.combine`). Puanlar yeniden hesaplanmaz; her sonuç, kendi kaynağı cevap verdiğinde aldığı puanı korur. İşlem Hattı'na "Retry" adımı eklenir; Zaman Çizelgesi'nde yeniden denenen kaynak, gerçekten sorulduğu anda görünür. GitHub "çok fazla istek" (hız sınırı) derse düğme 60 saniye pasif kalır ve kalan süreyi yazar.

### Geldikçe gösterme ve önbellek (Aşama 2d)
**Geldikçe gösterme.** Her kaynak cevap verince, o ana kadar gelen bütün cevaplar normal aramadaki adımlarla birleştirilir (aynı tekilleştirme, aynı puanlar) ve ekrana konur; en yavaş kaynak beklenmez. Özet satırı canlıdır: "23 sonuç · 3 kaynak bekleniyor". Ekrandaki kartlar yeniden çizilmez, yerinde kalır; yeni sonuç puan sırasındaki yerine girer. Kullanıcı okuyorsa (sayfa aşağı kaydırılmışsa, bir sonuca odaklanılmışsa veya bir "Neden N puan?" açıksa) ekranda ve üstünde olan sonuçların üstüne hiçbir şey girmez (`Stream.place`). Tam sıralama arama bitince yapılır; kullanıcı okuyorsa, sayfanın en üstüne dönene kadar bekler. Bittiğinde sonuçlar normal aramayla birebir aynıdır. Genel Bakış'taki **İlk sonuç süresi**, Enter'dan ilk sonuçların gelmesine kadar geçen süredir. Bütün kaynaklar önbellekten geldiyse özet satırı süre yerine "65 results · from cache" yazar.

**Önbellek.** Her kaynağın başarılı cevabı "kaynak + sadeleştirilmiş sorgu" anahtarıyla (ör. `github|turing machine`) 10 dakika saklanır; en çok 30 kayıt tutulur, en eskisi silinir. Bellekte ve `sessionStorage`'da durur (sekme yenilenince kalır, yeni sekme boş başlar; tarayıcı izin vermezse yalnızca bellek). Hata veren kaynak saklanmaz, her seferinde yeniden sorulur. Saklanan şey kaynağın kendi cevabıdır (puanlamadan önceki sonuçlar); puan aynı fonksiyonla yeniden hesaplanır, bu yüzden önbellekten gelen sonuç ağdan gelenle aynı puanı alır. Önbellekten gelen kaynak Kaynaklar sekmesinde gri "önbellek" etiketiyle, Zaman Çizelgesi'nde küçük boş bir işaretle gösterilir; ağ süresi gibi sayılmaz: paralel hızlanmaya, en hızlı / en yavaş kaynağa girmez. ⋯ menüsündeki **Yeniden ara (önbelleksiz)** bütün kaynakları ağdan yeniden sorar. "Tekrar dene" ile gelen başarılı cevaplar da önbelleğe girer.

### Gerçek isabet: 👍 / 👎 (Aşama 3a)
Tahmini isabet metin eşleşmesine dayanır. Gerçek isabeti ölçmek için kullanıcı sonuçları işaretler: puanın yanındaki 👍 "ilgili", 👎 "ilgisiz" demektir; aynı düğmeye tekrar basınca işaret kalkar. İşaretler **puanı ve sırayı değiştirmez**, yalnızca ölçülür (`js/judge.js`, saf fonksiyonlar).
- **Saklama:** `localStorage` → `al.judgments`. Anahtar: sadeleştirilmiş sorgu (ör. `turing machine`) + sonucun sadeleştirilmiş adresi. Aynı arama yeniden yapılınca işaretler yerinde durur. Her işaretle sonucun iki puanı da (Klasik ve BM25) saklanır, aynı arama tekrar yapılınca yenilenir; böylece bütün işaretli aramaların toplamı yeni arama yapmadan hesaplanır. En çok 200 arama tutulur.
- **Gerçek isabet** = 👍 / (👍 + 👎).
- **Puanlamanın doğruluğu:** Puanın tahmini (puan ≥ 50 → ilgili) kullanıcının kararıyla karşılaştırılır. **Doğru pozitif**: puan ilgili dedi, kullanıcı da. **Yanlış pozitif**: puan ilgili dedi, kullanıcı ilgisiz. **Yanlış negatif**: puan ilgisiz dedi, kullanıcı ilgili. **Doğru negatif**: ikisi de ilgisiz. **Uyum oranı** = (doğru pozitif + doğru negatif) / işaretli sonuç. Bu, hangi yöntem seçili olursa olsun hem Klasik hem BM25 puanıyla hesaplanır.
- **Nerede görünür?** "Ayrıntılar"da bu arama için tek satır; Perde arkası → **Değerlendirme** sekmesinde bu arama ve bütün işaretli aramalar için iki yöntemin 2 × 2 tablosu, işaretli aramaların listesi (tıklayınca arama yeniden yapılır) ve "İşaretleri temizle" (onay sorar).
- **Dikkat:** Yalnızca ilk sonuçları işaretlemek iki yöntemi ayırmaz; ilk sonuçların çoğu iki yöntemde de 50'nin üstündedir, bu durumda uyum oranı gerçek isabete eşit çıkar. Yöntemleri karşılaştırmak için puanı düşük sonuçları da işaretlemek gerekir.

### Çok anlamlı aramalar: "Bunu mu kastettin?" (Aşama 3b, 3b-2)
"apple" meyve de olabilir, teknoloji şirketi de. Arama bitince özet satırının altında küçük, soluk tek satır çıkar: "Bunu mu kastettin? meyve · teknoloji şirketi". Bir anlama basınca arama daraltılır, üstte "Anlam: meyve ✕" görünür; ✕ asıl aramaya döner. Adres `?q=apple+meyve&from=apple&sense=meyve&sid=Q89` olur (`sid`: anlamın Wikidata kimliği); geri / ileri düğmeleri, "Linki kopyala" ve önbellek bununla çalışır.

**Adaylar** aynı aramanın **Wikidata** cevabından gelir (istek yok). Kural (`js/senses.js`, saf fonksiyonlar):
1. **Aday:** adı aramanın kendisi olan kayıtlar (küçük harf ve Türkçe harfler sadeleştirilerek). "Ad" = kaydın etiketi veya Wikidata'nın eşleştiği ad (ör. "elma" kaydı İngilizce "apple" adıyla bulundu). Arkasından şirket eki gelebilir: "Apple Inc.", "Apple Records", "Jaguar Cars".
2. **İkincil kayıtlar sayılmaz:** kişi adları (ad / soyadı), anlam ayrımı ve liste sayfaları, açıklaması olmayanlar, eserler (albüm, şarkı, film, kitap, roman, kutu oyunu, grup, tiyatro…), küçük yerler (köy, kasaba, yerleşim, komün…), gemiler, lunapark trenleri, ticari markalar ve açıklaması bir yılla başlayanlar ("1978 air-to-air missile family").
3. **Kendi adıyla bulunan kayıt, yalnızca takma adla bulunanı geçer:** adıyla eşleşen bir aday varsa takma adla bulunanlar düşer ("linux kernel" → "Linux" kaydı takma adla bulundu, düşer).

En az 2 aday yoksa satır da ek istek de yoktur. Varsa **tek bir ek istek** yapılır (Aşama 3b-2): Wikidata `wbgetentities`, adayların kimlikleri (en çok 8), `props=labels|descriptions|sitelinks`, `languages=tr|en`.

4. **Bilinirlik:** bir anlamın kaç Wikipedia'da sayfası olduğu (sitelink sayısı; Commons, Wikispecies, Vikisöz gibi Wikipedia olmayanlar sayılmaz). İngilizce açıklama da 2. kurala göre denetlenir.
5. **Az bilinen elenir:** 10'dan az Wikipedia'da sayfası olan **veya** en bilinen anlamın sayısının **%20'sinden** azı olan. Eşik gerçek verilerle seçildi: jaguar'ın süper bilgisayarı (16'ya karşı 128), java'nın böcek cinsi (3) ve Java yazılım platformu (28'e karşı 149) elenir; mercury'nin gezegeni, elementi ve Roma tanrısı (251, 178, 85) kalır. Bedeli: Apple Records (38'e karşı 210) ve Mercury Records (40'a karşı 251) da elenir.
6. **Sıra:** kalanlar bilinirliğe göre (en bilinen önce). Aynı adlı canlı grupları (tür / cins / familya …) tek anlam sayılır, en bilineni kalır (python: yılan cinsi ve yılan familyası → bir).
7. **Kısa ad:** her dilde açıklamadan en çok 2 kelime ("Çok uluslu Amerikan teknoloji şirketi" → "teknoloji şirketi"; "species of big cat" → "big cat"). Türkçe arayüzde Türkçe açıklama varsa o; yoksa Türkçe Wikipedia sayfa adının sonundaki parantez ("Merkür (mitoloji)" → "mitoloji"); o da yoksa İngilizcesi. Ortak kelimesi olan anlamlar birleşir (daha bilinen kalır); en çok 4 anlam.
8. **En az 2 anlam kalmazsa satır çıkmaz.** "Turing machine": kutu oyunu, müzik grubu ve tiyatro oyunu eser olduğu için sayılmaz, tek aday kalır.

**Anlama dokununca:**
- **Ana sayfa kartı:** sonuçların en üstünde sade bir kart, "Bu anlamın ana sayfası": anlamın kendi Wikipedia sayfası (Türkçe arayüzde trwiki, yoksa enwiki; İngilizce arayüzde tersi). Kart puanlanmaz, sonuç sayısına girmez.
- **İki dilde daraltılmış arama:** Wikipedia (TR) (ve Türkçe sorulan Wikidata) "apple meyve" ile, İngilizce kaynaklar "apple edible fruit" ile aranır. Kutuda arayüz dilindeki hâli görünür. Her sonuç, **kendi kaynağına gönderilen sorguyla** puanlanır (puanlama kuralları ve dosyaları aynı; BM25 her sorgu için ayrı hesaplanır). Normal aramada tek sorgu vardır, hiçbir şey değişmez.
- Link veya geri düğmesiyle açılınca anlamın kaydı bellekten, önbellekten ya da tek bir istekle (yalnız o kimlik) alınır.

**Ek istek dürüstçe görünür ama karışmaz:** Perde arkası → Kaynaklar ve Zaman Çizelgesi'nde 8 kaynağın altında ayrı "Wikidata · anlamlar" satırı ("puanlanmaz, sayılmaz" notuyla), Sistem Günlüğü'nde kendi satırları. "8/8", kaynak süreleri, isabet ve sonuç sayısı yalnız 8 kaynaktan hesaplanır. Cevap önbelleğe (10 dakika) ve sayfanın belleğine girer. İstek başarısız olursa satır gösterilmez.

Wikipedia'nın anlam ayrımı sayfaları işaret olarak **kullanılmadı**: denemelerde Türkçe Wikipedia neredeyse hiç döndürmedi, İngilizce Wikipedia "yüz" için başka bir kelimenin ("Yuz") sayfasını getirdi, Wikidata'da "Turing machine" için bile anlam ayrımı kaydı var.

**Gerçek internette (Türkçe arayüz, 3b-2):** satır çıktı → apple (meyve · teknoloji şirketi), mercury (gezegen · kimyasal element · mitoloji), python (programlama dili · reptiles · mitoloji), java (Endonezya adası · programlama dili), jaguar (kedi türü · car company); çıkmadı → Turing machine, yapay zeka, yüz, kristal, linux kernel. Ana sayfa kartı her anlamda doğru sayfayı buldu (Elma, Apple, Merkür, Cıva, Merkür (mitoloji), Python, Piton, Pithon (mitoloji), Cava, Java, Jaguar, Jaguar Cars). İlk 5 sonuç: "mercury planet", "python programming language", "java programming language" ve "jaguar car company"de doğru kayıt 1. sırada. Hâlâ zayıf: Türkçe açıklaması ve sayfa adında parantezi olmayan anlamlar Türkçe arayüzde İngilizce görünür (reptiles, car company; "Roman god" ve "dragon" artık "mitoloji"); python → "dragon" 47 Wikipedia'da sayfası olan gerçek bir anlam olduğu için kalıyor, ama sonuçları "Dragon Curve in Python" gibi; "python reptiles"de GitHub'daki "reptile" (örümcek program) projeleri öne çıkıyor; "yüz"ün sayı anlamı Wikidata'nın ilk 10 kaydında yok.

### Önizleme (Aşama 3c)

Sonuca gitmeden önce ne olduğunu görmek için.

- **Geniş ekranda** (en az 1360 piksel, fareli cihaz, paneller sabitlenmemiş): fare bir sonucun üstünde **400 ms** durunca veya klavyeyle (Tab) sonuca gelince sağdaki boş alanda yapışkan, sade bir panel açılır. Fare başka sonuca geçince güncellenir; hızlıca üstünden geçmek paneli açmaz, panel sonuçlar arasında gidip gelirken kapanıp açılmaz (titremez). **Esc** kapatır, odak sonucun başlığına döner.
- **Dar ekranda ve telefonda**: her sonucun altında silik bir **"Önizle"** düğmesi (44 piksellik dokunma alanı); önizleme sonucun içinde açılır, tekrar dokununca kapanır.
- **Wikipedia sonuçlarında** sayfanın ilk paragrafı ve küçük resmi, Wikipedia'nın REST API'sinden (`/api/rest_v1/page/summary/…`) alınır. **Diğer kaynaklarda** yeni istek yapılmaz: tam açıklama, bilgi satırı, puanın kısa dökümü ve "Şurada da" gösterilir.
- Kural `js/preview.js` dosyasında, saf fonksiyonlar: hangi sonuç Wikipedia sayfası (`wikiOf`), istek adresi, cevaptan ilk paragrafı ve resmi okuma (yalnız https resim, metin en çok 700 karakter), 400 ms ve titrememe kuralı (`createHover`, sahte saatle test edilir).

**Önizleme istekleri dürüstçe görünür ama karışmaz:** Perde arkası → Kaynaklar'da 8 kaynağın altında ayrı "Wikipedia · önizlemeler" satırı (istek, önbellekten, hata, boyut); Zaman Çizelgesi'nde eksenin altında ayrı liste (aramadan sonra yapıldıkları için eksene girmez); Sistem Günlüğü'nde kendi satırları. Puanlanmaz, "8/8"e ve sonuç sayısına girmez. Kendi önbelleği vardır (10 dakika, en çok 40 kayıt), aynı sayfa ikinci kez istenmez. İstek başarısız olursa hata gösterilmez, elimizdeki bilgi (sonucun açıklaması) gösterilir.

**Gerçek internette (Türkçe arayüz, 1440 px ve 390 px):** Turing machine, Yapay zekâ, Mercury (planet), Linux kernel sayfalarında ilk paragraf ve küçük resim geldi; Stack Overflow, Wikidata, Hacker News ve Crossref sonuçlarında istek yapılmadan kendi bilgileri göründü. Türkçe "Merkür" anlam ayrımı sayfası boş özet döndürdü → sessizce sonucun açıklaması gösterildi. Telefonda sonucun içinde açıldı, yana taşma yok.

### Sesli arama ve sesli okuma (Aşama 7)

İkisi de tarayıcının kendi ses özelliklerini kullanır: kütüphane, anahtar veya bizim bir sunucumuz yok. Tarayıcı desteklemiyorsa düğmeler hiç görünmez.

- **Sesli arama (🎤, `js/voice.js`):** `SpeechRecognition` (Chrome'da `webkitSpeechRecognition`). Dil arayüzü izler: Türkçe arayüzde `tr-TR`, İngilizcede `en-US`. `interimResults` açık: konuşurken kelimeler kutuya yazılır; sonuç kesinleşince arama kendiliğinden başlar. Tekrar basınca, Esc ile veya 8 saniye ses gelmezse durur. Hata kodları (`not-allowed`, `no-speech`, `network`, `audio-capture` …) iki dilde sade mesaja çevrilir. **Gizlilik:** ses tanımayı tarayıcı yapar; Chrome sesi tanıma için Google'a gönderir. Sayfa bunu ilk kullanımda bir kez söyler, düğmenin ipucunda her zaman yazar.
- **Sesli okuma (🔊, `js/speak.js`):** `speechSynthesis`. Sonucun başlığı ve açıklaması okunur; HTML ve "…" kalıntıları temizlenir, en çok ~600 karakter. Ses dili **metne** göre seçilir (Wikipedia (TR) veya Türkçe harf → `tr-TR`, yoksa `en-US`); o dilin sesleri arasında önce adında Enhanced / Premium / Gelişmiş / Neural / Natural geçen, sonra cihazdaki (localService), sonra ilk ses seçilir; o dilde ses yoksa varsayılan ses kullanılır. Ses listesi ilk anda boşsa (Chrome, iPhone) `voiceschanged` olayı en çok 1 saniye beklenir. Aynı anda tek okuma; yeni arama, sekme değişimi ve ana sayfa okumayı durdurur. Okuma cihazın içinde olur, hiçbir yere gönderilmez.
- Saf kısımlar (dil eşleşmesi, hata mesajı, metin temizliği, dil seçimi, uzunluk sınırı) birim testlerinde; düğmelerin davranışı sahte ses tanıma / sahte ses ile `tests/e2e/sesli-arama.py` ve `sesli-okuma.py` testlerinde denenir. Gerçek mikrofon ve hoparlör otomatik denenemez: elle kontrol listesinde 29. ve 30. bölümler.

### Telefona yüklenebilir uygulama, PWA (Aşama 2f)
**PWA (Progressive Web App)**, bir web sitesinin telefona uygulama gibi yüklenebilmesidir: ana ekranda simgesi olur, tarayıcı çubuğu olmadan tam ekran açılır. Üç parçası var:
- **`manifest.json`**: Uygulamanın adı, renkleri, ikonları ve nasıl açılacağı (`display: standalone`). `start_url` ve `scope` "./" olduğu için site GitHub Pages'in alt klasöründe (`/search-lens/`) de doğru çalışır. **Maskable** ikon, Android'in ikonu daire veya yuvarlak kare biçiminde kesmesine göre logoyu ortada, kenarlardan uzak tutar.
- **`sw.js` (service worker)**: Tarayıcının sayfadan ayrı çalıştırdığı küçük bir betik; sitenin kendi dosyalarına giden istekleri arada yakalar. Burada **önce ağ** kuralı var: dosya önce sunucudan istenir (böylece herkes en yeni sürümü alır), kopyası saklanır; internet yoksa saklanan kopya verilir. Kaynakların API'lerine giden istekler hiç yakalanmaz.
- **`js/pwa.js`**: Service worker'ı kaydeder (yalnızca http / https; `file://` ile açınca hiçbir şey yapmaz). Yeni bir `sw.js` beklemedeyse "Yeni sürüm hazır · Yenile" bildirimini gösterir.

İnternet yokken (`navigator.onLine === false`) arama yapılırsa ve aranan şey uygulamanın önbelleğinde yoksa arama hiç başlamaz; altta "İnternet bağlantısı yok" mesajı çıkar.

### Sistem günlüğündeki renkler
- **Açık renk:** genel bilgi (sorgu analizi, birleştirme, sıralama)
- **Pembe:** istek gönderildi (`GET ... → request sent`)
- **Yeşil:** başarılı cevap (`← 200 · 929 B · 5 results · 312 ms`)
- **Kırmızı:** hata ya da zaman aşımı
- **Gri:** ek bilgi (GitHub'da kalan istek hakkı, Stack Exchange kotası)

`[+  152.7ms]` biçimindeki zaman damgası, aramanın başlangıcından bu yana geçen süredir. Böylece olayların sırası ve aralarındaki boşluklar net görünür. İsteklerin hepsinin ilk ~20 ms içinde gönderildiğini, cevapların ise farklı zamanlarda döndüğünü buradan görebilirsin. Paralelliğin kanıtı bu.

### `localStorage` nedir?
Tarayıcının her site için ayırdığı küçük bir not defteri. Sayfa kapanıp açılsa bile durur. Kaynak seçimlerin ve arama geçmişin burada tutuluyor. Bilgisayarından dışarı çıkmaz, hiçbir sunucuya gönderilmez. Kod, depolama kapalıysa (örneğin gizli sekme) çökmesin diye `try/catch` ile korunuyor.

---

## 10. Güvenlik ve sağlamlık

### XSS koruması: `esc()` fonksiyonu
Sonuç başlıkları başka sitelerden geliyor. Birisi bir GitHub reposunun açıklamasına `<script>kötü kod</script>` yazmış olabilir. Bunu doğrudan sayfaya koyarsak tarayıcı o kodu **çalıştırır**. Buna **XSS (Cross-Site Scripting)** saldırısı denir.

Çözüm: Dışarıdan gelen her metin ekrana konmadan önce `esc()` fonksiyonundan geçiyor:
```js
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
```
`<` işareti `&lt;` olur. Tarayıcı bunu **yazı olarak gösterir, kod olarak çalıştırmaz.**

### Diğer önlemler
- Linkler `target="_blank" rel="noopener noreferrer"` ile açılıyor. Açılan site, bizim sayfamızı kontrol edemez.
- `"use strict"` modu: JavaScript'in bazı sessiz hatalarını gerçek hataya çevirir.
- Her dosya kendi içinde bir fonksiyona sarılı (IIFE: `(function(){ ... })()`). Değişkenler birbirine karışmaz.
- Aynı anda iki arama başlamasın diye `state.busy` bayrağı var.

---

## 11. Projeyi değiştirmek

### Yeni bir kaynak eklemek
`js/sources.js` içindeki `SOURCES` listesine yeni bir nesne ekle. Örnek: **Open Food Facts** (gıda ürünleri veritabanı). Eklemeden önce API'nin CORS desteğini mutlaka kontrol et:
```js
{
  id: 'food', name: 'Open Food Facts', host: 'world.openfoodfacts.org', color: '#888888',
  note: 'Food products database',
  buildUrl: (q) => `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${enc(q)}&json=1&page_size=10`,
  parse: (d) => ({
    totalHits: d.count,
    items: (d.products || []).map((p) => ({
      title: p.product_name || '(untitled)',
      url: p.url,
      snippet: p.brands || '',
      meta: p.countries || ''
    }))
  })
},
```
Başka bir şeye dokunmana gerek yok. Çip, tablo satırı ve zaman çizelgesi otomatik oluşur.

**Bir API'nin cevabını nasıl öğrenirsin?** İstek adresini tarayıcının adres çubuğuna yapıştır. Ham JSON'u görürsün. Firefox bunu güzel biçimlendirir. Hangi alanın başlık, hangisinin link olduğunu oradan bulursun.

### "İlgili" eşiğini değiştirmek
`js/ranking.js` en altta: `const RELEVANT_THRESHOLD = 50;`

### Puan ağırlıklarını değiştirmek
`js/ranking.js` → `scoreResult()` içinde `45 * cT.ratio`, `20 * cS.ratio`... Toplam 100 olacak şekilde değiştir. Örneğin açıklamaya daha çok önem vermek için 35/30 yapabilirsin.

### Renkleri değiştirmek
`css/style.css` en üstteki `:root { ... }` bloğu. Paletin beş rengi orada isimleriyle duruyor:

| Değişken | Renk | Nerede kullanılıyor |
|---|---|---|
| `--plum` | `#6D2E46` | Logo ("Search"), ana buton, başlık linkleri, seçili sekme |
| `--rose` | `#A26769` | Logo ("Lens"), büyüteç sapı, indirme çubuğu, ikonlar |
| `--blush` | `#D5B9B2` | Arama kutusunun üzerine gelince kenarlık, yumuşak vurgular |
| `--mauve` | `#CEBEBE` | Kenarlıklar, zaman çizelgesindeki "bekleme" parçası |
| `--cream` | `#ECE2D0` | Yumuşak dolgular, adım numaralarının arka planı |

Bir rengi değiştirirsen sitenin her yerinde değişir, çünkü bileşenler rengi doğrudan değil, bu değişkenler üzerinden kullanıyor. Buna **tasarım token'ı** denir.

Kaynak renkleri (`sources.js` içindeki `color` alanı) palete uyumlu ama birbirinden ayırt edilebilir seçildi. Renk körlüğü testinden de geçirildi. Yine de her renkli noktanın yanında kaynağın adı yazıyor, yani bilgi sadece renge bağlı değil.

Logo `assets/logo.svg`, sekme simgesi `assets/favicon.svg` dosyasında. Büyütecin içindeki üç çubuk, sağ paneldeki zaman çizelgesini temsil ediyor. "Aramanın içini görmek" fikri buradan geliyor.

### Örnek aramaları değiştirmek
`js/app.js` → `renderExamples()` içindeki liste.

### Değişikliği test etmek
1. Dosyayı kaydet.
2. Tarayıcıda `F5` ile yenile.
3. Bir şey bozulduysa `F12` → **Console** sekmesi. Kırmızı hata mesajı ve satır numarası orada görünür.

---

## 12. Sınırlamalar

Bunları bilmek ve sunumda kendiliğinden söylemek, projeyi anladığını gösterir.

1. **İsabet bir tahmin.** Metin eşleşmesi anlamı bilmez. "Apple" araması meyveyi mi şirketi mi kastediyor, bilemez; Aşama 3b'deki "Bunu mu kastettin?" satırı kullanıcıya seçtirir, ama anlamlar yalnızca Wikidata'nın ilk 10 kaydından gelir ve Türkçe açıklaması ve Türkçe sayfa adında parantezi olmayan anlamların adı İngilizce kalır.
2. **Kaynak başına 10 sonuç.** Kaynakların 1.234 eşleşmesi olsa bile sadece ilk 10'u alınıyor ("Total matches" sütunu ile "Results" sütunu arasındaki fark).
3. **Hız sınırları.** GitHub dakikada ~10, Stack Exchange günde ~300 isteğe izin veriyor (anahtarsız).
4. **Ölçümler ağa bağlı.** Aynı arama yurt Wi-Fi'ında ve mobil veride çok farklı süreler verir. Ölçümler sunucunun değil, **senin bağlantının** da performansını yansıtır.
5. **İlk istek daha yavaş.** İlk aramada DNS ve TLS bağlantısı kuruluyor. Aynı aramayı tekrar yap, genelde daha hızlıdır, çünkü bağlantı yeniden kullanılıyor. Sunumda gösterilebilecek güzel bir deney.
6. **Wikidata'nın dili bir kurala bağlı.** Arayüz Türkçeyse veya sorguda Türkçe harf (çğıöşü) varsa Wikidata Türkçe sorulur (`language=tr&uselang=tr`), yoksa İngilizce. Türkçe arayüzde İngilizce bir arama yapılırsa Wikidata kavramları Türkçe etiketleriyle döner (ör. "Turing machine" → "Turing makinesi"); bu yüzden o sonuçların puanı düşebilir. Wikidata'nın "eşleşen ad" bilgisi bunu büyük ölçüde düzeltir (33 → 80), ama Türkçe açıklamada İngilizce terimler geçmediği için açıklama puanı gelmez.
7. **İnternetsiz kullanım sınırlı.** Uygulama telefona yüklenip internetsiz açılabilir, ama arama için internet gerekir; yalnızca son 10 dakikada yapılmış ve uygulamanın önbelleğinde olan aramalar internetsiz gösterilebilir.

---

## 13. Geliştirme fikirleri

Kolaydan zora:
- [ ] Açık/koyu tema düğmesi
- [ ] Sonuçları CSV olarak indirme düğmesi
- [ ] Kaynak başına sonuç sayısını (10) ekrandan ayarlanabilir yapmak
- [ ] Aynı sorguyu 5 kez çalıştırıp **ortalama ve standart sapma** göstermek (bilimsel ölçüm)
- [x] Kullanıcının sonuçlara 👍/👎 vermesi ve **gerçek precision** hesabı (Aşama 3a)
- [x] BM25 gibi bilinen bir bilgi erişimi algoritmasını puanlama seçeneği olarak eklemek (Aşama 2e; bkz. bölüm 7 sonu)
- [ ] Geçmiş aramaların sürelerini zaman içinde gösteren bir çizgi grafik

---

## 14. Olası sorular

**S: Neden kendi sunucunu yazmadın?**
C: Gerek yoktu. Kullandığım API'lerin hepsi CORS destekliyor, yani tarayıcıdan doğrudan çağrılabiliyor. Sunucusuz mimari sayesinde GitHub Pages'te ücretsiz barındırılabiliyor ve ölçümler gerçek kullanıcının deneyimini yansıtıyor.

**S: İstekler gerçekten aynı anda mı gidiyor?**
C: Evet. Her kaynak için `fetch` çağrısı beklemeden başlatılıyor, sonra `Promise.all` ile hepsinin bitmesi bekleniyor. Sistem günlüğünde 8 isteğin ilk ~20 ms içinde gönderildiğini görebilirsiniz. "Parallel speed-up" kartı kazancı sayıyla gösteriyor.

**S: JavaScript tek iş parçacıklı (single-threaded) değil mi? Nasıl paralel oluyor?**
C: JavaScript kodu tek iş parçacığında çalışır, ama ağ işlemlerini tarayıcı arka planda yürütür. JS isteği başlatır ve beklemeden diğerine geçer. Cevaplar geldikçe **event loop** sırayla ilgili kodu çalıştırır. Bekleme paralel, hesaplama sıralı. Hesaplama süresi de 1 ms'nin altında olduğu için fark edilmiyor.

**S: Ölçümler ne kadar doğru?**
C: `performance.now()` mikrosaniye düzeyinde hassastır, ama tarayıcılar güvenlik nedeniyle bunu bir miktar yuvarlar (~0.1 ms). Asıl belirsizlik ağdan gelir. Aynı sorgu farklı zamanlarda farklı süreler verir. Bu yüzden tek ölçüm yerine birkaç ölçümün ortalaması daha güvenilir olur.

**S: "Estimated precision" gerçek doğruluk mu?**
C: Hayır, bir yaklaşık değer. Gerçek precision için insan etiketlemesi gerekir. Burada her sonuca metin eşleşmesine dayalı bir puan verip 50 üstünü "ilgili" kabul ediyorum. Yöntem ekranda ve her sonucun puan dökümünde açıkça gösteriliyor.

**S: Bir kaynak çökerse ne olur?**
C: Sadece o satır kırmızıya döner. `try/catch` her kaynağı ayrı koruyor, diğerleri etkilenmez. Hiç cevap gelmezse `AbortController` seçilen süre sonunda isteği iptal ediyor.

**S: Güvenlik açığı var mı?**
C: Dışarıdan gelen tüm metinler `esc()` fonksiyonuyla kaçışlanıyor (escaping), bu XSS'i önlüyor. Kullanıcı verisi hiçbir sunucuya gönderilmiyor. Geçmiş sadece kullanıcının kendi tarayıcısında tutuluyor.

---

## 15. Sözlük

| Terim | Açıklama |
|---|---|
| **API** | Programların birbirleriyle konuşma arayüzü |
| **async / await** | Bekleme gerektiren işleri sayfayı dondurmadan yazma biçimi |
| **CORS** | Tarayıcının başka sitelere istek iznini kontrol eden güvenlik kuralı |
| **DNS** | Alan adını (wikipedia.org) IP adresine çeviren sistem |
| **DOM** | Tarayıcının HTML'den oluşturduğu, JS ile değiştirilebilen ağaç yapısı |
| **Escaping** | Özel karakterleri zararsız hâle getirme (`<` → `&lt;`) |
| **fetch** | JS'in HTTP isteği gönderme fonksiyonu |
| **HTTP durum kodu** | Sunucunun cevabının sonucunu bildiren sayı (200, 404, 429...) |
| **JSON** | Veri yazım biçimi: `{ "ad": "değer" }` |
| **KPI** | Key Performance Indicator, yani özet performans göstergesi |
| **Latency (gecikme)** | Bir isteğin gidip gelme süresi |
| **Levenshtein mesafesi** | İki kelime arasındaki en az harf değişikliği sayısı |
| **localStorage** | Tarayıcının site başına kalıcı küçük deposu |
| **Meta-arama motoru** | Kendi veritabanı olmayan, başka motorların sonuçlarını birleştiren motor |
| **Precision** | Bulunan sonuçların ne kadarının gerçekten ilgili olduğu |
| **Promise** | "İleride bir sonuç vereceğim" diyen JS nesnesi |
| **Rate limit** | Bir API'nin belli sürede kabul ettiği en fazla istek sayısı |
| **Stopword** | Anlam taşımayan sık kelime (the, ve, of...) |
| **TLS** | HTTPS bağlantısını şifreleyen protokol |
| **Token (kelime)** | Metnin bölündüğü parçalar, genelde kelimeler |
| **TTFB** | Time To First Byte: isteği gönderdikten sonra ilk verinin gelme süresi |
| **Waterfall** | İsteklerin zaman içinde ne zaman başlayıp bittiğini gösteren yatay çubuk grafiği |
| **XSS** | Sayfaya dışarıdan zararlı kod sokma saldırısı |
