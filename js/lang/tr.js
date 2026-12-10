/* =========================================================================
   lang/tr.js — Türkçe sözlük
   -------------------------------------------------------------------------
   Anahtarlar en.js ile birebir aynıdır (tests/index.html bunu kontrol eder).

   Kurallar:
     - {isim} bir yer tutucudur, kod doldurur: t('x', { isim: 5 }).
     - Türkçede sayıdan sonra çoğul eki gelmez ("3 cevap", "3 cevaplar" değil).
       Bu yüzden en.js'teki { one, other } biçimleri burada düz yazıdır.
     - "Html" ile biten anahtarlar biçim etiketi içerebilir.
     - Kaynaklardan gelen sonuçlar (başlık, açıklama) ASLA çevrilmez.

   Onaylanan terimler:
     SearchLens (marka, çevrilmez) · Search Insights = Arama İçgörüleri ·
     Relevance score = İlgililik Puanı · Estimated precision = Tahmini İsabet ·
     Timeline = Zaman Çizelgesi · System log = Sistem Günlüğü ·
     Surprise me = Şaşırt Beni
   ========================================================================= */

(function (global) {
  'use strict';

  const tr = {
    // ---------- Sayfa ----------
    'page.title': 'SearchLens: bir aramanın perde arkası',
    'page.titleSearch': '{q} – SearchLens',
    'page.description': 'Her aramanın perde arkasında neler olduğunu gösteren şeffaf bir meta-arama motoru.',
    'a11y.skip': 'Aramaya geç',

    // ---------- Üst menü ve dil seçimi ----------
    'nav.label': 'Ana menü',
    'nav.how': 'Nasıl çalışır?',
    'nav.github': 'GitHub',
    'nav.more': 'Diğer seçenekler',
    'nav.copyLink': 'Bağlantıyı kopyala',
    'nav.searchFresh': 'Yeniden ara (önbelleksiz)',
    'scoring.label': 'Puanlama',
    'scoring.classic': 'Klasik',
    'scoring.bm25': 'BM25',
    'log.scoring': 'Puanlama yöntemi: {name}',
    'bm25.term': '“{term}” terimi',
    'bm25.detail': 'başlıkta {title}×, açıklamada {snippet}× · nadirlik (idf) {idf} · uzunluk etkisi ×{len}',
    'bm25.note': 'BM25: her terim, kaç kez geçtiğine (her tekrar daha az ekler), bu aramanın sonuçları arasında ne kadar nadir olduğuna ve metnin uzunluğuna göre puan ekler. Ortalama uzunlukta bir başlıkta bir kez geçen terim payının tamamını alır; toplam en fazla 100; eşit puanlı sonuçlar ham BM25 değerine göre sıralanır.',
    'share.copied': 'Kopyalandı',
    'net.offline': 'İnternet bağlantısı yok',
    'net.offlineHint': 'Bağlantı gelince yeniden ara.',
    'log.offline': 'İnternet bağlantısı yok: arama başlatılmadı',
    'pwa.ready': 'Yeni sürüm hazır',
    'pwa.reload': 'Yenile',
    'share.failed': 'Bağlantı kopyalanamadı',
    'lang.label': 'Dil',
    'lang.changed': 'Dil: {name}',
    'footer.tagline': 'SearchLens · şeffaf bir meta-arama motoru',
    'dialog.title': 'Nasıl çalışır?',

    // ---------- Arama kutusu ve ana sayfa ----------
    'brand.home': 'SearchLens ana sayfa',
    'search.label': 'Arama sorgusu',
    'search.placeholder': 'Wikipedia, GitHub, makale, kitap ara…',
    'search.clear': 'Aramayı temizle',
    'search.submit': 'Ara',
    'home.search': "SearchLens'te Ara",
    'home.go': 'Ara',
    'home.surprise': 'Şaşırt Beni',
    'home.examplesLabel': 'Örnek aramalar',
    'home.try': 'Dene:',
    'home.recent': 'Son aramalar',
    'home.tagline': '8 açık kaynakta aynı anda ara ve her sonucun nasıl sıralandığını gör.',
    'theme.toDark': 'Koyu temaya geç',
    'theme.toLight': 'Açık temaya geç',
    'home.examples': ['Turing makinesi', 'yapay zekâ', 'kuantum bilgisayar', 'ikili arama ağacı', 'Linux çekirdeği', 'işlemsel yükselteç', 'afin dönüşüm'],

    // ---------- Ayarlar ----------
    'settings.sources': 'Kaynaklar',
    'settings.timeout': 'Zaman aşımı',
    'settings.secondsOption': '{s} sn',
    'settings.summary': '{n} kaynak · {s} sn zaman aşımı',

    // ---------- Durum ışığı ----------
    'status.ready': 'Sistem hazır',
    'status.searching': 'Aranıyor…',
    'status.searchingTime': 'Aranıyor… {t}',
    'status.done': 'Son arama {t} sürdü',
    'status.retrying': 'Yeniden deneniyor…',
    'status.retried': 'Tekrar deneme bitti: {ok}/{n} kaynak cevap verdi',
    'retry.btn': 'Tekrar dene ({n})',
    'results.liveN': '{n} sonuç',
    'results.liveWait': '{n} kaynak bekleniyor',
    'cache.ageNow': 'az önce',
    'cache.ageMin': '{n} dk önce',
    'badge.cache': 'önbellek',
    'legend.cache': 'Önbellekten',
    'tip.cached': 'Önbellekten: {age} alındı',
    'tip.cacheNote': 'Ağ isteği yok; ağ sürelerine sayılmaz',
    'src.cachedNote': 'Önbellekten ({age} alındı); ağ isteği yapılmadı',
    'kpi.firstResult': 'İlk sonuç süresi',
    'kpi.firstResultSub': 'ilk sonuçlar ekrana gelene kadar',
    'kpi.fromCache': '{n} tanesi önbellekten',
    'kpi.noNetwork': 'ağ isteği yok (hepsi önbellekten)',
    'retry.wait': 'Tekrar dene ({n}) · {s} sn',
    'retry.one': 'Tekrar dene',
    'retry.oneWait': 'Tekrar dene · {s} sn',
    'retry.title': 'Yalnızca hata veren kaynakları yeniden sorgula',
    'retry.rateTitle': 'Hız sınırı: {s} sn sonra tekrar deneyebilirsin',

    // ---------- Sonuç sayfası: araç çubuğu ----------
    'results.tabsLabel': 'Sonuçları kaynağa göre süz',
    'results.sortLabel': 'Sırala',
    'results.sortScore': 'Sırala: ilgililik',
    'results.sortSource': 'Sırala: kaynak',
    'results.onlyRelevant': 'Sadece ilgili olanlar (≥ {n})',
    'filter.all': 'Tümü',
    'filter.more': 'Diğer',
    'filter.moreLabel': 'Diğer kaynaklar',

    // ---------- Sonuç sayfası: liste ----------
    'results.searchingN': '{n} kaynakta aranıyor…',
    'results.statsHtml': '<b>{total} kaynağın {ok}</b> tanesinden <b>{n}</b> sonuç (<span class="num">{sec}</span> saniye) · tahmini isabet <b>{prec}</b>',
    'results.emptyFilter': 'Bu filtrede sonuç yok.',
    'results.empty': 'Sonuç bulunamadı. Daha kısa bir arama ya da başka bir dil dene.',
    'results.alsoIn': 'şurada da var: {list}',
    'results.matchedName': 'eşleşen ad:',
    'results.why': 'Neden {n} puan?',
    'results.score': 'puan',
    'results.filterBtn': 'Filtrele',
    'results.statsShort': '{n} sonuç · {sec} sn',
    'results.statsCached': '{n} sonuç · önbellekten',
    'results.sourceRank': 'Kaynaktaki sırası: #{n}',
    'results.scoreTitle': 'İlgililik Puanı (0–100)',

    // ---------- Paneller ----------
    'side.overviewLabel': 'Arama özeti',
    'side.behindLabel': 'Perde arkası',
    'panel.overview': 'Genel Bakış',
    'panel.pipeline': 'İşlem Hattı',
    'panel.history': 'Arama Geçmişi',
    'insights.title': 'Arama İçgörüleri',
    'drawer.pin': 'Panelleri yanlarda sabitle',
    'tab.overview': 'Genel Bakış',
    'tab.pipeline': 'İşlem Hattı',
    'tab.history': 'Geçmiş',
    'history.empty': 'Henüz arama yok.',
    'tab.judge': 'Değerlendirme',
    'panel.judge': 'Değerlendirme',
    'judge.group': 'Bu sonuç ilgili mi?',
    'judge.up': 'İlgili',
    'judge.down': 'İlgisiz',
    'judge.hint': 'Sonuçları 👍/👎 ile işaretleyerek gerçek isabeti ölç.',
    'judge.empty': 'Henüz işaretli sonuç yok. Sonuçları 👍 (ilgili) veya 👎 (ilgisiz) ile işaretle; işaretler puanı ve sırayı değiştirmez.',
    'judge.insLine': 'Tahmini isabet {est} · Gerçek isabet {real} ({n} işaretli sonuçtan)',
    'judge.insAgree': 'Puanlamanın sana uyumu: Klasik {c} · BM25 {b}',
    'judge.thisSearch': 'Bu arama: “{q}”',
    'judge.allSearches': 'Bütün işaretli aramalar',
    'judge.searchCount': '{n} arama',
    'judge.realLine': 'Gerçek isabet {p} ({n} işaretli sonuç: {up} ilgili, {down} ilgisiz)',
    'judge.agree': 'uyum {p}',
    'judge.guess': 'Puanın tahmini',
    'judge.userUp': 'Sen: ilgili',
    'judge.userDown': 'Sen: ilgisiz',
    'judge.guessUp': 'Puan ≥ {th}',
    'judge.guessDown': 'Puan < {th}',
    'judge.tp': 'Doğru pozitif: puan ilgili dedi, sen de',
    'judge.fp': 'Yanlış pozitif: puan ilgili dedi, sen ilgisiz',
    'judge.fn': 'Yanlış negatif: puan ilgisiz dedi, sen ilgili',
    'judge.tn': 'Doğru negatif: puan ilgisiz dedi, sen de',
    'judge.listTitle': 'İşaretli aramalar',
    'judge.listLine': '{n} işaretli · uyum: Klasik {c}, BM25 {b}',
    'judge.clear': 'İşaretleri temizle',
    'judge.confirmClear': 'Bütün 👍 / 👎 işaretleri silinsin mi? Bu geri alınamaz.',
    'log.judged': '{mark} olarak işaretlendi: {title}',
    'log.unjudged': 'İşaret kaldırıldı: {title}',
    'log.judgeCleared': 'Bütün 👍 / 👎 işaretleri silindi',
    'settings.open': 'Arama ayarları',
    'insights.hide': 'Ayrıntıları gizle',
    'insights.show': 'Ayrıntılar',
    'insights.verdict.strong': 'Güçlü sonuçlar',
    'insights.verdict.mixed': 'Karışık sonuçlar',
    'insights.verdict.weak': 'Zayıf sonuçlar',
    'insights.verdict.none': 'Sonuç yok',
    'insights.summary': '{n} sonuçtan {rel} tanesi ilgili görünüyor (puan ≥ {th}).',
    'insights.top': 'En yüksek puan: {s}',
    'insights.confirmed': '{n} sonuç birden fazla kaynakta bulundu.',
    'insights.dist': 'Puan dağılımı',
    'insights.band.high': 'Yüksek (≥ 70)',
    'insights.band.mid': 'Orta (50–69)',
    'insights.band.low': 'Düşük (< 50)',
    'insights.bestSources': 'En ilgili kaynaklar',
    'insights.bestCount': '{n} ilgili',
    'insights.showOnly': 'Yalnızca {name} sonuçlarını göster',
    'insights.noBest': 'Hiçbir kaynak ilgili sonuç döndürmedi.',
    'insights.query': 'Aranan terimler',
    'insights.ignored': 'Yok sayılan yaygın kelimeler: {list}',
    'insights.sourcesLine': '{total} kaynaktan {ok} tanesi cevap verdi',
    'insights.noAnswer': 'Cevap vermeyen: {list}',
    'insights.tips': 'Öneriler',
    'insights.tip.none': 'Daha az kelime dene, yazımı kontrol et ya da İngilizce ara.',
    'insights.tip.rateLimit': 'Bir kaynak hız sınırı nedeniyle isteği reddetti. Bir dakika bekleyip tekrar ararsan sonuçlar tamamlanır.',
    'insights.tip.failed': 'Bazı kaynaklar cevap vermedi, sonuçlar eksik olabilir. Tekrar aramak işe yarayabilir.',
    'insights.tip.long': 'Uzun sorgular daha az başlıkla eşleşir. En önemli 2–3 kelimeyi dene.',
    'insights.tip.weak': 'Az sayıda sonuç iyi eşleşiyor. Daha belirgin kelimeler dene ya da yazımı kontrol et.',
    'insights.tip.filter': '“Sadece ilgili olanlar” seçeneğiyle zayıf sonuçları gizleyebilirsin.',
    'common.clear': 'Temizle',
    'common.close': 'Kapat',
    'common.yes': 'Evet',
    'common.no': 'Hayır',
    'common.untitled': '(başlıksız)',
    'common.unknown': 'bilinmiyor',

    // ---------- Genel Bakış kartları ----------
    'kpi.totalTime': 'Toplam süre',
    'kpi.totalTimeSub': 'Ağ {net} · diğer {other}',
    'kpi.unique': 'Benzersiz sonuç',
    'kpi.uniqueSub': '{n} tekrar birleştirildi',
    'kpi.precision': 'Tahmini İsabet',
    'kpi.precisionSub': '{n} sonuç ≥ {th} puan',
    'kpi.sources': 'Başarılı kaynak',
    'kpi.sourcesAll': 'Bütün kaynaklar cevap verdi',
    'kpi.sourcesPartial': 'Bazı kaynaklar cevap vermedi',
    'kpi.speedup': 'Paralel hızlanma',
    'kpi.speedupSub': 'Sırayla olsaydı ≈ {t}',
    'kpi.fastest': 'En hızlı kaynak',
    'kpi.fastestSub': '{t} · en yavaş: {name} ({t2})',
    'tone.high': 'yüksek',
    'tone.medium': 'orta',
    'tone.low': 'düşük',
    'tone.all': 'tümü',
    'tone.partial': 'kısmi',

    // ---------- İşlem hattı ----------
    'stage.analysis': 'Sorgu analizi',
    'stage.analysisDetail': '{words} kelime → {terms} terim',
    'stage.dispatch': 'İstek dağıtımı',
    'stage.dispatchDetail': '{n} istek aynı anda başlatıldı',
    'stage.wait': 'Cevapları bekleme',
    'stage.waitDetail': 'en yavaş kaynak belirler',
    'stage.merge': 'Birleştirme + tekilleştirme',
    'stage.mergeDetail': '{raw} → {unique}',
    'stage.rank': 'Puanlama + sıralama',
    'stage.rankDetail': '{n} sonuç sıralandı',
    'stage.render': 'Ekrana çizim',
    'stage.renderDetail': 'tablolar, grafik ve sonuçlar',
    'stage.retry': 'Tekrar deneme',
    'stage.retryDetail': '{ok}/{n} kaynak cevap verdi',

    // ---------- Arama geçmişi ----------
    'history.again': 'Bu aramayı tekrarla',
    'history.line': '{n} sonuç · isabet {p} · {ok} kaynak · {time}',

    // ---------- Sağ panel sekmeleri ----------
    'tab.timeline': 'Zaman Çizelgesi',
    'tab.sources': 'Kaynaklar',
    'tab.log': 'Sistem Günlüğü',
    'legend.wait': 'Bekleme + ilk bayt',
    'legend.download': 'İndirme',
    'legend.processing': 'İşleme',
    'legend.error': 'Hata',
    'timeline.inFlight': 'İstekler yolda…',

    // ---------- Zaman çizelgesi ayrıntı kutusu ----------
    'tip.started': 'Başlangıç: +{t}',
    'tip.wait': 'Bekleme + ilk bayt: {t}',
    'tip.download': 'İndirme: {t} ({size})',
    'tip.processing': 'İşleme: {t}',
    'tip.netHidden': 'DNS/TCP/TLS: sunucu gizliyor',
    'tip.total': 'Toplam: {t}',

    // ---------- Kaynaklar sekmesi ----------
    'badge.pending': 'bekliyor',
    'badge.ok': 'başarılı',
    'badge.timeout': 'zaman aşımı',
    'badge.error': 'hata',
    'src.http': 'HTTP',
    'src.firstByte': 'İlk bayt',
    'src.size': 'Boyut',
    'src.results': 'Sonuç',
    'src.matches': 'Eşleşme',
    'src.avgScore': 'Ort. puan',
    'src.relevant': 'İlgili',
    'src.server': 'Sunucu',

    // ---------- Hatalar ----------
    'error.noSource': 'En az bir kaynak seç.',
    'error.timeout': '{s} sn içinde cevap gelmedi',
    'error.network': 'Ağ/CORS hatası (sunucuya ulaşılamadı)',
    'error.http': 'HTTP {code}',
    'error.rateLimit': '(istek sınırı aşıldı, biraz bekleyip tekrar dene)',

    // ---------- Sistem günlüğü ----------
    'log.started': 'Sistem başlatıldı · {n} kaynak yüklendi · platform: {p}',
    'log.clock': 'Saat kaynağı: performance.now() (hassasiyet ≈ {p})',
    'log.clockMicro': 'mikrosaniye',
    'log.clockMilli': 'milisaniye',
    'log.newSearch': '──────── yeni arama: "{q}" ────────',
    'log.queryAnalysis': 'Sorgu analizi: sadeleştirilmiş="{norm}" · terimler=[{terms}]',
    'log.stopwordsRemoved': 'atılan dolgu kelimeleri=[{list}]',
    'log.dispatch': '{n} kaynağa paralel istek gönderiliyor (zaman aşımı {ms} ms)',
    'log.requestSent': 'GET {host} → istek gönderildi',
    'log.rateRemaining': '{host}: kalan istek hakkı = {n}',
    'log.quotaRemaining': '{host}: kalan günlük kota = {n}',
    'log.response': '{host} ← {http} · {size} · {results} · {t}',
    'log.timeout': '{host} ✕ zaman aşımı ({ms} ms)',
    'log.error': '{host} ✕ {error}',
    'log.merge': 'Birleştirme: {raw} ham sonuç → {unique} benzersiz ({removed} tekrar silindi)',
    'log.ranking': 'Sıralama: ilgililik puanına göre sıralandı · {rel}/{n} sonuç ≥ {th} puan',
    'log.done': 'Bitti: toplam {t} · {ok}/{n} kaynak başarılı',
    'log.retry': 'Tekrar deneme: yalnızca hata veren kaynaklar ({list})',
    'log.cacheHit': '{host}: önbellekten ({results}, {age} alındı), istek gönderilmedi',

    // ---------- Puan açıklaması ("Neden N puan?") ----------
    'score.titleTerms': 'Başlıkta terim kapsaması',
    'score.titleTermsDetail': 'başlıkta {hits}/{n} terim',
    'score.snippetTerms': 'Açıklamada terim kapsaması',
    'score.snippetTermsDetail': 'açıklamada {hits}/{n} terim',
    'score.phrase': 'Tam ifade eşleşmesi',
    'score.phraseTitle': 'Tam ifade başlıkta geçiyor',
    'score.phraseSnippet': 'Tam ifade açıklamada geçiyor',
    'score.phraseNone': 'Tam ifade bulunamadı',
    'score.matchedUsed': 'Wikidata bu sonucu “{name}” adıyla buldu; bu yüzden başlık yerine bu ad puanlandı.',
    'score.startsWith': 'Başlık sorguyla başlıyor',
    'score.rank': 'Kaynağın kendi sıralaması',
    'score.rankDetail': 'Kaynakta {n} sonuç içinde {pos}. sırada',

    // ---------- Kaynak açıklamaları ----------
    'source.wikiNote': "Wikipedia ({lang}) tam metin arama API'si",
    'source.wikidataNote': 'Kavram ve varlık bilgi tabanı (wbsearchentities)',
    'source.hnNote': 'Teknoloji haberleri (Algolia arama motoru)',
    'source.openlibraryNote': 'Kitap kataloğu',
    'source.githubNote': 'Kod depoları (sınır: dakikada ~10 istek)',
    'source.stackoverflowNote': 'Programlama soru-cevap',
    'source.crossrefNote': 'Akademik makaleler (DOI kayıtları)',

    // ---------- Her sonucun altındaki bilgi satırı ----------
    'meta.lastEdited': 'son düzenleme {date}',
    'meta.firstPublished': 'İlk yayın: {year}',
    'meta.answered': '✓ cevaplandı',
    'meta.languageNotSet': 'dil belirtilmemiş',
    'meta.noAuthors': 'yazar yok',
    'meta.stars': '★ {n}',
    'meta.id': 'ID: {id}',

    // ---------- Açıklamanın önüne eklediğimiz etiketler ----------
    'snippet.author': 'Yazar: {list}',
    'snippet.tags': 'Etiketler: {list}',
    'snippet.link': 'Bağlantı: {url}',
    'snippet.hnDiscussion': 'Hacker News tartışması',
    'snippet.noDescription': 'Açıklama yok',
    'snippet.academic': 'Akademik yayın',

    // ---------- Sayılan kelimeler (Türkçede sayıdan sonra çoğul eki yok) ----------
    'count.words': '{n} kelime',
    'count.points': '{n} puan',
    'count.comments': '{n} yorum',
    'count.editions': '{n} baskı',
    'count.votes': '{n} oy',
    'count.answers': '{n} cevap',
    'count.results': '{n} sonuç',

    // ---------- Birimler ve biçimler ----------
    'unit.ms': '{v} ms',
    'unit.s': '{v} sn',
    'unit.B': '{v} B',
    'unit.KB': '{v} KB',
    'fmt.percent': '%{v}'
  };

  global.SearchLensLang = global.SearchLensLang || {};
  global.SearchLensLang.tr = tr;
  if (typeof module !== 'undefined' && module.exports) module.exports = tr;
})(typeof window !== 'undefined' ? window : globalThis);
