# Lighthouse ölçümü

SearchLens'in canlı sitesinin (v2.0) Lighthouse puanları bu dosyaya yazılır. Ölçüm elle, Chrome'un kendi geliştirici araçlarıyla yapılır; kurulum gerekmez.

Canlı site: https://seymarumeysabulbul3834-dotcom.github.io/search-lens/

## Neden elle?

Kapanış sırasında ölçüm Google'ın PageSpeed Insights API'si ile (anahtarsız) yapılmak istendi. API, anahtarsız kullanımın ortak günlük kotası dolu olduğu için her denemede **HTTP 429 "Quota exceeded … Queries per day"** döndü (12 Aralık 2026; mobil ve masaüstü için 1'er dakika arayla 3'er deneme). Bu yüzden "önce / sonra" karşılaştırması ve Lighthouse'a göre düzeltmeler yapılamadı. API anahtarı koda yazılmayacağı için ölçüm aşağıdaki yöntemle elle yapılır.

## Ölçüm yöntemi (Chrome DevTools → Lighthouse)

1. Chrome'da **gizli pencere** aç (eklentiler sonucu bozmasın). Canlı siteyi aç.
2. `F12` (veya sağ tık → **İncele**) → üstteki sekmelerden **Lighthouse** (görünmüyorsa `»` menüsünde).
3. **Mode:** Navigation (default).
4. **Device:** önce **Mobile**.
5. **Categories:** dördünü de işaretle: **Performance**, **Accessibility**, **Best practices**, **SEO**.
6. **Analyze page load**'a bas, bitmesini bekle (yarım dakika kadar).
7. Dört puanı aşağıdaki tabloya yaz. Kırmızı / turuncu denetimleri (ör. "Image elements do not have explicit width and height") "Notlar" bölümüne kopyala.
8. Aynısını **Device: Desktop** ile tekrarla.
9. Puanlar ölçümden ölçüme biraz oynar (özellikle Performance). Daha güvenilir sonuç için her biri 3 kez ölçülüp ortanca (ortadaki) değer yazılabilir.

Dikkat: GitHub Pages'in önbellek başlıklarını (Cache-Control) değiştiremeyiz; "Serve static assets with an efficient cache policy" uyarısı bu yüzden düzeltilemez. Siteyi `file://` ile açarak ölçme: service worker ve bazı denetimler çalışmaz.

## Sonuçlar

| Tarih | Sürüm | Cihaz | Performance | Accessibility | Best practices | SEO |
|---|---|---|---|---|---|---|
| 12 Aralık 2026 | v2.0 | Mobil | 99 | 98 | 100 | 100 |
| 12 Aralık 2026 | v2.0 | Masaüstü | 100 | 100 | 100 | 100 |

Ölçüm: [pagespeed.web.dev](https://pagespeed.web.dev/) (PageSpeed Insights), canlı site.

## Notlar (başarısız denetimler)

- 

## İsteğe bağlı: PageSpeed Insights API

Kota boşaldığında (genelde ertesi gün) aynı ölçüm tarayıcıdan da alınabilir:

```
https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=https://seymarumeysabulbul3834-dotcom.github.io/search-lens/&strategy=mobile&category=performance&category=accessibility&category=best-practices&category=seo
```

Masaüstü için `strategy=mobile` yerine `strategy=desktop`. Ya da https://pagespeed.web.dev/ sayfasına site adresini yapıştır.
