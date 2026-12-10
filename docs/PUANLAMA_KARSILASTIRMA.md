# Puanlama karşılaştırması: Klasik ve BM25

Bu belge, SearchLens'in iki puanlama yönteminin gerçek aramalarda verdiği ilk 5 sonucu yan yana koyar ve hangisinin varsayılan olması gerektiğine dair bir öneri sunar.

> **Önemli:** "İlgili / ilgisiz" işaretleri **benim (Claude'un) kendi değerlendirmemdir**. Tek bir kişinin, tek bir gündeki sonuçlara verdiği karardır. Gerçek bir ölçüm için birden fazla kişinin, daha çok aramayı işaretlemesi gerekir (bu, yol haritasında Aşama 3'teki 👍 / 👎 maddesidir).

## Nasıl yapıldı?

- **Tarih:** 10 Aralık 2026. Gerçek internet, 8 kaynağın hepsi cevap verdi.
- **Arayüz:** Türkçe. Bu yüzden Wikidata Türkçe soruldu (Aşama 2e-1).
- **Aynı sonuç kümesi:** Her arama bir kez yapıldı; iki yöntem **aynı sonuçlar** üzerinde karşılaştırıldı. "Filtrele → Puanlama" seçeneği yeniden arama yapmadan puanları değiştirir. Yani fark yalnızca sıralamadan gelir.
- **Klasik puan:** Başlıkta terim kapsaması (45), açıklamada terim kapsaması (20), tam ifade (15), başlığın sorguyla başlaması (10), kaynağın kendi sırası (10).
- **BM25:** `js/bm25.js`. Derlem, o aramada gelen bütün sonuçlardır (başlık + açıklama). Ayarlar: k1 = 1,2, b = 0,75; başlıkta geçmek açıklamada geçmekten 3 kat değerli (BM25F). Puan şöyle 0–100'e çevrilir: ortalama uzunlukta bir başlıkta her terim bir kez geçerse 100 puan. 100'ün üstü 100 sayılır; eşit puanlılar ham BM25 değerine göre sıralanır.
- **"İlgili" ölçütü:** Sonucun ana konusu sorgudaki kavramın kendisi ya da onun doğrudan bir alt konusuysa (ürünü, türü, uygulaması, tartışması) "ilgili" sayıldı. Kelimeyi yalnızca içerip başka bir konuyu anlatan sonuçlar "ilgisiz" sayıldı. Çok anlamlı "apple" aramasında hem meyve hem şirket ilgili sayıldı.
- **İsabet (precision@5):** İlk 5 sonuçtan kaç tanesinin ilgili olduğu ÷ 5.

## Özet

| Arama | Klasik P@5 | BM25 P@5 | Not |
|---|---|---|---|
| Turing machine | 4/5 | 4/5 | İkisinde de "Turing machine gallery" (Wikidata'da resim galerisi) ilk 5'te |
| apple | **5/5** | 3/5 | BM25 kelimeyi çok tekrar eden kısa sonuçları öne çıkardı: "AppleWin/AppleWin", "Apples, apples, apples" |
| yapay zeka | 5/5 | 5/5 | Klasikte asıl madde 1. sırada, BM25'te 5. sırada |
| linux kernel | 5/5 | 5/5 | |
| kuantum bilgisayar | **5/5** | 4/5 | BM25, "bilgisayar" kelimesini çok tekrar eden "Teorik bilgisayar bilimi"ni 2. sıraya koydu |
| binary search tree | 5/5 | 5/5 | |
| ikili arama ağacı | 5/5 | 5/5 | Sıra aynı. Klasik, Türkçe GitHub sonuçlarına düşük puan veriyor (54–67); BM25 97–100 veriyor |
| işlemsel yükselteç | **3/5** | 2/5 | Klasik, asıl Türkçe madde "İşlemsel kuvvetlendirici"yi 3. sıraya koydu; BM25'te ilk 5'te yok |
| **Toplam** | **37/40 = 0,925** | **33/40 = 0,825** | |

"İlgili ≥ 50" sayılan sonuçlar (bütün liste içinde, klasik → BM25): Turing machine 54 → 66, apple 65 → 69, yapay zeka 46 → 53, linux kernel 69 → 74, kuantum bilgisayar 9 → 13, binary search tree 43 → 56, ikili arama ağacı 5 → 18, işlemsel yükselteç 2 → 4. BM25 her aramada daha çok sonucu "ilgili" sayıyor. Kısa ve Türkçe sonuçlarda bu bir düzeltme gibi görünüyor ("ikili arama ağacı"). Ama yalnızca kelimeyi tekrar eden sonuçlar da 50'yi geçebiliyor ("Sallen-Key filtresi": 75).

## Arama arama ilk 5 sonuç

İşaretler: ✓ ilgili, ✗ ilgisiz (Claude'un değerlendirmesi).

### 1. Turing machine (79 sonuç)

| # | Klasik | | BM25 | |
|---|---|---|---|---|
| 1 | Wikipedia (EN) · Turing machine · 98 | ✓ | Wikipedia (EN) · Turing machine · 100 | ✓ |
| 2 | Stack Overflow · Turing machine vs Von Neuman machine · 98 | ✓ | Wikidata · Turing machine gallery · 100 | ✗ |
| 3 | Stack Overflow · Turing Machine and Ciphers · 94 | ✓ | Stack Overflow · Right Turing machine · 100 | ✓ |
| 4 | Stack Overflow · Turing Machine Instruction Table · 93 | ✓ | Stack Overflow · Turing Machine Design · 100 | ✓ |
| 5 | Wikidata · Turing machine gallery · 93 | ✗ | Hacker News · Turing Machines · 100 | ✓ |
| | **P@5** | **4/5** | | **4/5** |

### 2. apple (80 sonuç)

| # | Klasik | | BM25 | |
|---|---|---|---|---|
| 1 | Wikipedia (TR) · Apple · 100 | ✓ | GitHub · AppleWin/AppleWin · 100 | ✗ (Apple II öykünücüsü) |
| 2 | Wikipedia (EN) · Apple · 100 | ✓ | Open Library · Apples, apples, apples · 100 | ✗ (resimli çocuk kitabı) |
| 3 | Hacker News · Apple Vision Pro: Apple's first spatial computer · 100 | ✓ | Wikipedia (EN) · Apple · 100 | ✓ |
| 4 | Wikipedia (TR) · Apple kulaklıkları · 99 | ✓ | Wikipedia (TR) · Apple Music · 100 | ✓ |
| 5 | Wikipedia (EN) · Apple Inc. · 99 | ✓ | Wikipedia (TR) · Apple · 100 | ✓ |
| | **P@5** | **5/5** | | **3/5** |

### 3. yapay zeka (65 sonuç)

| # | Klasik | | BM25 | |
|---|---|---|---|---|
| 1 | Wikipedia (TR) · Yapay zekâ · 100 | ✓ | Wikipedia (TR) · Hükûmette yapay zekâ · 100 | ✓ |
| 2 | Wikipedia (TR) · Yapay zekâ etiği · 98 | ✓ | Wikipedia (TR) · Yapay genel zekâ · 100 | ✓ |
| 3 | Wikipedia (TR) · Yapay zekâ güvenliği · 96 | ✓ | Wikidata · yapay zekâ · 100 | ✓ |
| 4 | Wikidata · yapay zeka araştırmacısı · 96 | ✓ | Wikipedia (TR) · Yapay zekâ patlaması · 100 | ✓ |
| 5 | Wikipedia (TR) · Yapay Zekâ Yasası · 95 | ✓ | Wikipedia (TR) · Yapay zekâ · 100 | ✓ |
| | **P@5** | **5/5** | | **5/5** |

### 4. linux kernel (80 sonuç)

| # | Klasik | | BM25 | |
|---|---|---|---|---|
| 1 | Wikipedia (EN) · Linux kernel · 100 | ✓ | Wikipedia (EN) · Linux kernel · 100 | ✓ |
| 2 | Wikipedia (EN) · Linux kernel version history · 99 | ✓ | Wikidata · Linux kernel module · 100 | ✓ |
| 3 | Wikidata · Linux Kernel API · 98 | ✓ | GitHub · SecWiki/linux-kernel-exploits · 100 | ✓ |
| 4 | Wikidata · Linux kernel mailing list · 96 | ✓ | Wikipedia (EN) · Linux kernel interfaces · 100 | ✓ |
| 5 | Wikipedia (EN) · Linux kernel oops · 95 | ✓ | Wikidata · Linux Kernel API · 100 | ✓ |
| | **P@5** | **5/5** | | **5/5** |

### 5. kuantum bilgisayar (30 sonuç)

| # | Klasik | | BM25 | |
|---|---|---|---|---|
| 1 | Wikidata · kuantum bilgisayarı · 94 | ✓ | Wikidata · kuantum bilgisayarı · 100 | ✓ |
| 2 | GitHub · talayv/kuantum-bilgisayarlari- · 81 | ✓ | Wikipedia (TR) · Teorik bilgisayar bilimi · 100 | ✗ (yalnızca geçiyor) |
| 3 | Crossref · Kuantum Bilgisayar Nedir? Geleceğin Bilgisayarları Nasıl Üretiliyor? · 79 | ✓ | GitHub · htsk0180/kuantum-bilgisayar · 100 | ✓ |
| 4 | Crossref · Makine Öğrenmesi Yöntemlerinde Yüksek Başarım için Kuantum Bilgisayar… · 77 | ✓ | GitHub · talayv/kuantum-bilgisayarlari- · 100 | ✓ |
| 5 | Crossref · Finans, Muhasebe ve Denetimde Kuantum Bilgisayar Uygulamaları · 70 | ✓ | Crossref · Kuantum Bilgisayar Nedir? … · 100 | ✓ |
| | **P@5** | **5/5** | | **4/5** |

### 6. binary search tree (68 sonuç)

| # | Klasik | | BM25 | |
|---|---|---|---|---|
| 1 | Wikipedia (EN) · Binary search tree · 100 | ✓ | Wikipedia (EN) · Binary search tree · 100 | ✓ |
| 2 | Hacker News · Binary Search Tree with SIMD · 94 | ✓ | Stack Overflow · Binary search vs binary search tree · 100 | ✓ |
| 3 | Stack Overflow · Difference between binary tree and binary search tree · 90 | ✓ | Stack Overflow · Difference between binary search and binary search tree? · 100 | ✓ |
| 4 | GitHub · louischatriot/node-binary-search-tree · 88 | ✓ | Stack Overflow · Difference between binary tree and binary search tree · 100 | ✓ |
| 5 | Wikipedia (EN) · Self-balancing binary search tree · 87 | ✓ | Wikipedia (EN) · Optimal binary search tree · 100 | ✓ |
| | **P@5** | **5/5** | | **5/5** |

### 7. ikili arama ağacı (32 sonuç)

| # | Klasik | | BM25 | |
|---|---|---|---|---|
| 1 | Wikipedia (TR) · İkili arama ağacı · 100 | ✓ | Wikipedia (TR) · İkili arama ağacı · 100 | ✓ |
| 2 | Wikidata · İkili arama ağacı · 80 | ✓ | Wikidata · İkili arama ağacı · 100 | ✓ |
| 3 | GitHub · melikebektas/ikili-arama-agac-fonksiyonlari · 67 | ✓ | GitHub · melikebektas/ikili-arama-agac-fonksiyonlari · 100 | ✓ |
| 4 | GitHub · enginseven/-kili-Arama-A-ac- · 59 | ✓ | GitHub · enginseven/-kili-Arama-A-ac- · 100 | ✓ |
| 5 | GitHub · KadriyePolat/-kili-arama-a-ac-projesi · 54 | ✓ | GitHub · KadriyePolat/-kili-arama-a-ac-projesi · 97 | ✓ |
| | **P@5** | **5/5** | | **5/5** |

### 8. işlemsel yükselteç (18 sonuç)

| # | Klasik | | BM25 | |
|---|---|---|---|---|
| 1 | Wikidata · işlemsel yükselteç · 80 | ✓ | Wikidata · işlemsel yükselteç · 100 | ✓ |
| 2 | Crossref · Memristör taklit devresi kullanılarak yeni bir işlemsel yükselteç modeli… · 70 | ✓ | Wikipedia (TR) · Sallen-Key filtresi · 75 | ✗ (filtre devresi; terim yalnızca geçiyor) |
| 3 | Wikipedia (TR) · İşlemsel kuvvetlendirici · 43 | ✓ (asıl madde, eş anlamlı ad) | Crossref · Raman Yükselteç Modeli Üzerine Bir Çalışma · 72 | ✗ (optik yükselteç) |
| 4 | Crossref · Bilişsel araçlar ve bilgi işlemsel düşünme · 42 | ✗ | Crossref · Memristör taklit devresi… işlemsel yükselteç modeli… · 70 | ✓ |
| 5 | Crossref · Bilgi işlemsel düşünme tanımı ve kapsamı · 41 | ✗ | Wikipedia (TR) · Sayaç (dijital elektronik) · 39 | ✗ |
| | **P@5** | **3/5** | | **2/5** |

## Ne gördüm?

1. **BM25 tekrarı ödüllendiriyor.** Burada derlemdeki "belgeler" yalnızca bir başlık ve bir-iki cümlelik açıklamadan oluşuyor. Bu kadar kısa metinde bir kelimenin 3–4 kez geçmesi büyük fark yaratıyor. "AppleWin/AppleWin", "Apples, apples, apples", "Teorik bilgisayar bilimi" ve "Hükûmette yapay zekâ" (açıklaması bir bağlantı listesi) bu yüzden öne çıktı.
2. **Klasik puandaki iki sinyal BM25'te yok:** tam ifade eşleşmesi ("yapay zeka" yan yana geçiyor mu?) ve kaynağın kendi sıralaması. Wikipedia'nın asıl maddeyi 1. sıraya koyması klasik puanda işe yarıyor. Örneğin "yapay zeka" aramasında asıl madde klasikte 1., BM25'te 5. sırada.
3. **Derlem küçük.** Her aramada 18–80 sonuç var; idf (nadirlik) bu kadar az belgeyle oynak. "işlemsel" kelimesi "bilgi işlemsel düşünme" sonuçlarında da geçtiği için iki terimin nadirliği birbirine yakın çıkıyor.
4. **BM25'in iyi olduğu yer:** Klasik puan kısa ve Türkçe sonuçları (özellikle GitHub depo adlarını) fazla düşük puanlıyor. "ikili arama ağacı" aramasında 32 sonuçtan yalnızca 5'i "ilgili" sayılıyor. BM25 aynı sırayı koruyup bu sonuçlara daha makul puan veriyor.
5. **Puan anlamı:** BM25'te ilk 5'in neredeyse hepsi 100 aldı. Sıralama bu durumda ham BM25 değerine kalıyor, ekranda görünen puan ise ayırt edici olmuyor.

## Öneri: Varsayılan **Klasik** kalsın; BM25 seçenek olarak dursun

- **Gerekçe 1, isabet:** Bu 8 aramada klasik puanın ilk 5 isabeti 0,925, BM25'inki 0,825. Klasik hiçbir aramada daha kötü değil; 3 aramada daha iyi.
- **Gerekçe 2, asıl sonucun yeri:** Klasik puan asıl maddeyi (Wikipedia'daki ana makaleyi) her aramada ilk 3'e koydu. BM25 bunu "yapay zeka" ve "işlemsel yükselteç" aramalarında yapamadı.
- **Gerekçe 3, açıklanabilirlik:** Klasik puanın 5 parçası, kısa metinlerden oluşan bu derlemde daha anlaşılır ve daha az oynak. BM25'in 100'de toplanan puanları sıralamayı ekrandan okunur kılmıyor.
- **BM25'i kaldırmak yerine tutmak doğru:** Kullanıcının iki yöntemi aynı sonuçlar üzerinde karşılaştırabilmesi SearchLens'in "perde arkasını göster" fikrine uyuyor. BM25 kısa ve Türkçe sonuçlarda klasik puanın düşük kaldığı yerleri de gösteriyor.
- **Sınırlar:** Değerlendirme tek kişiye ve 8 aramaya dayanıyor. Sonuçlar gün gün değişebilir. Kesin bir karar için daha çok arama ve gerçek kullanıcı işaretleri (Aşama 3, 👍 / 👎) gerekir.

**Sonraki adım için fikir (yapılmadı, onay gerekir):** İki yöntemin güçlü yanlarını birleştirmek mümkün. Örneğin klasik puandaki "terim kapsaması" yerine BM25'in idf ağırlıklı kapsamasını kullanmak, tam ifade ve kaynak sırası sinyallerini korumak. Bu yeni bir özellik olacağı için bu aşamada yapılmadı.
