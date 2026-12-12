# GitHub'a yükleme rehberi (sıfırdan, adım adım)

Bu rehberin sonunda projen hem GitHub'da duracak hem de herkesin açabileceği bir web sitesi olacak:
`https://KULLANICIADIN.github.io/search-lens/`

---

## BÖLÜM 1: Önce kavramlar

### Git nedir?
Git, bilgisayarındaki bir klasörün **zaman makinesidir**. Her "kaydet" dediğinde klasörün o anki hâlinin fotoğrafını çeker. Bu fotoğraflara **commit** denir. Bir şeyi bozarsan eski bir fotoğrafa geri dönebilirsin.

> Benzetme: Word'deki "Farklı kaydet → odev_v1, odev_v2, odev_son, odev_son_GERCEK" karmaşasının düzenli hâli.

### GitHub nedir?
GitHub, Git klasörlerini **internette saklayan bir sitedir**. Google Drive'a benzer ama kod için tasarlanmıştır. Herkes projeni görebilir, indirebilir, katkı yapabilir. İş başvurularında öğrencilerin "portfolyosu" olarak da kullanılır.

> Git = program (bilgisayarında çalışır). GitHub = site (internette). Git'i GitHub olmadan da kullanabilirsin, ama ikisi birlikte çok güçlüdür.

### Bilmen gereken 8 kelime

| Terim | Anlamı | Benzetme |
|---|---|---|
| **Repository (repo)** | Projenin klasörü ve tüm geçmişi | Proje dosyası |
| **Commit** | "Şu anki hâli kaydet" ve yanına kısa bir not | Oyundaki kayıt noktası |
| **Commit mesajı** | Ne değiştirdiğini anlatan not | Fotoğrafın arkasına yazılan tarih ve açıklama |
| **Branch (dal)** | Projenin paralel bir kopyası. Ana dalın adı `main` | Taslak defteri ve temiz defter |
| **Push** | Bilgisayardaki commit'leri GitHub'a gönderme | Buluta yükleme |
| **Pull** | GitHub'daki değişiklikleri bilgisayara çekme | Buluttan indirme |
| **Clone** | Bir repoyu bilgisayara ilk kez indirme | Klasörü kopyalama |
| **GitHub Pages** | Repodaki HTML dosyalarını ücretsiz web sitesi olarak yayınlama | Ücretsiz web hosting |

### Bu proje neden GitHub Pages'te çalışır?
GitHub Pages yalnızca **statik** dosyaları (HTML, CSS, JavaScript, resim) yayınlar. Arka planda bir sunucu programı (Python, PHP, veritabanı) çalıştıramaz. SearchLens'in tüm işi **ziyaretçinin tarayıcısında** yapılıyor: istekleri tarayıcı gönderiyor, ölçümleri tarayıcı yapıyor. Bu yüzden Pages'te sorunsuz çalışır.

---

## BÖLÜM 2: Hazırlık

### 2.1 Zip'i aç
- **Windows:** `search-lens.zip` dosyasına sağ tıkla → **Tümünü ayıkla** → **Ayıkla**.
- **Mac:** Zip dosyasına çift tıkla.

`search-lens` adında bir klasör oluşur. İçinde şunlar olmalı:
```
search-lens/
├── index.html
├── README.md
├── LICENSE
├── .gitignore        (Windows/Mac bunu gizleyebilir, sorun değil)
├── css/   → style.css
├── js/    → app.js, ranking.js, sources.js
└── docs/  → GITHUB_REHBERI.md, PROJE_ACIKLAMASI.md, img/ (ekran görüntüleri)
```

### 2.2 Bilgisayarında dene
`index.html` dosyasına çift tıkla. Tarayıcıda açılır. Bir şey ara ve çalıştığını gör. Siteyi yayınlamadan önce bunu kontrol etmek iyi bir alışkanlıktır.

### 2.3 GitHub hesabı aç
1. https://github.com adresine git, sağ üstte **Sign up**.
2. E-posta, şifre ve **kullanıcı adı** gir.
   - Kullanıcı adın sitenin adresinde görüneceği için düzgün bir ad seç. Örnek: `seymabulbul`. `xX_seyma_Xx` gibi bir ad seçme.
3. E-postana gelen kodla hesabını doğrula.
4. Plan sorarsa **Free** yeterli.

---

## BÖLÜM 3: YOL A: Tarayıcıdan yükleme (EN KOLAY, önerilen)

Hiçbir program kurmadan, sadece tarayıcıyla.

### A1. Yeni bir repo oluştur
1. GitHub'a giriş yap. Sağ üstteki **+** simgesine tıkla → **New repository**.
2. Formu doldur:

| Alan | Ne yazacaksın |
|---|---|
| **Owner** | Senin kullanıcı adın (otomatik gelir) |
| **Repository name** | `search-lens` (küçük harf, boşluk yerine tire) |
| **Description** | `A transparent meta-search engine that shows what happens behind every search` |
| **Public / Private** | **Public** (ücretsiz GitHub Pages için şart) |
| **Add a README file** | **İŞARETLEME** (bizde zaten var) |
| **Add .gitignore** | None |
| **Choose a license** | None (bizde zaten var) |

3. Yeşil **Create repository** butonuna bas.

### A2. Dosyaları yükle
1. Açılan sayfanın üst kısmında *"…or create a new file or **uploading an existing file**"* yazısını bul. **uploading an existing file** bağlantısına tıkla.
2. Bilgisayarında `search-lens` klasörünü **aç** (içine gir).
3. İçindeki **her şeyi** seç: Windows'ta `Ctrl + A`, Mac'te `Cmd + A`.
4. Seçtiklerini tarayıcıdaki **"Drag files here"** kutusuna sürükle.

> **Çok önemli:** `search-lens` klasörünün kendisini değil, **içindekileri** sürükle. Klasörü sürüklersen GitHub'da her şey `search-lens/search-lens/` altına girer ve site 404 verir.
>
> `css`, `js` ve `docs` klasörleri de yüklenmeli. Chrome, Edge ve Firefox klasör sürüklemeyi destekler. Yüklenen dosyaların listesinde `css/style.css`, `js/app.js` gibi yollar görmelisin.
>
> Gizli `.gitignore` dosyası yüklenmezse sorun değil, zorunlu değil.

5. Sayfanın altında **Commit changes** kutusu var:
   - İlk satıra: `First version of SearchLens`
   - **Commit directly to the main branch** seçili kalsın.
6. Yeşil **Commit changes** butonuna bas.

Birkaç saniye sonra reponun ana sayfasında dosyaların listelenir. Altta `README.md` dosyası güzel biçimlenmiş hâliyle, ekran görüntüsüyle birlikte görünür.

### A3. Siteyi yayına al (GitHub Pages)
1. Reponun üst menüsünde **Settings** (⚙️) sekmesine tıkla.
   - Görmüyorsan pencere dar olabilir. `…` menüsünün içine bak.
2. Sol menüde **Code and automation** başlığı altında **Pages** seçeneğine tıkla.
3. **Build and deployment** bölümünde:
   - **Source:** `Deploy from a branch`
   - **Branch:** ilk kutudan `main`, ikinci kutudan `/ (root)` seç → **Save**.
4. 1–3 dakika bekle. Bu sırada reponun **Actions** sekmesinde "pages build and deployment" adlı bir iş görürsün. Sarı nokta çalışıyor, yeşil tik bitti demek.
5. **Settings → Pages** sayfasını yenile. En üstte şu yazı çıkar:
   > Your site is live at `https://KULLANICIADIN.github.io/search-lens/`
6. **Visit site** butonuna bas. Siten yayında.

### A4. Repo sayfasını güzelleştir (isteğe bağlı ama önerilir)
1. Reponun ana sayfasında sağdaki **About** kısmının yanındaki ⚙️ simgesine tıkla.
2. **Website** alanında "Use your GitHub Pages website" kutusunu işaretle. Böylece site linki repoda görünür.
3. **Topics** alanına şunları ekle: `javascript`, `search-engine`, `web-performance`, `api`, `github-pages`.
4. **Save changes**.

### A5. Sonradan değişiklik yapmak

**Tek bir dosyayı düzeltmek için:**
1. Repoda dosyaya tıkla (örneğin `js/sources.js`).
2. Sağ üstteki **kalem ✏️ (Edit this file)** simgesine tıkla.
3. Düzenle → sağ üstte **Commit changes…** → kısa bir mesaj yaz (örnek: `Fix Crossref title`) → **Commit changes**.

**Bilgisayarda değiştirdiğin dosyaları yüklemek için:**
1. Repoda **Add file → Upload files**.
2. Değişen dosyaları sürükle. Aynı adlı dosya varsa üzerine yazılır.
   - Bir klasörün içindeki dosyayı değiştirdiysen (örnek: `js/app.js`), **`js` klasörünü** sürükle ki dosya doğru yere gitsin.
3. **Commit changes**.

Her commit'ten sonra site 1–2 dakika içinde **kendiliğinden** güncellenir. Tarayıcıda eski hâli görürsen `Ctrl + F5` ile önbelleği temizleyerek yenile.

**Geçmişe bakmak için:** Repoda dosya listesinin üstündeki **🕒 X commits** yazısına tıkla. Her değişikliği, ne zaman yapıldığını ve neyin değiştiğini (yeşil satırlar eklenen, kırmızı satırlar silinen) görürsün.

---

## BÖLÜM 4: YOL B: GitHub Desktop (görsel program)

Projeyi düzenli geliştireceksen bu yol daha rahattır: dosyayı bilgisayarda değiştirirsin, iki tıkla GitHub'a gönderirsin.

1. https://desktop.github.com adresinden indir ve kur.
2. Açılışta **Sign in to GitHub.com** → tarayıcıda izin ver.
3. Menüden **File → Add local repository…** → **Choose…** → `search-lens` klasörünü seç.
4. Program "This directory does not appear to be a Git repository" der. Altındaki **create a repository** bağlantısına tıkla.
   - Name: `search-lens`, diğer ayarlar olduğu gibi kalsın → **Create repository**.
   - Bu işlem klasörde ilk commit'i (kayıt noktasını) oluşturur.
5. Üstteki mavi **Publish repository** butonuna bas.
   - **"Keep this code private" kutusunun işaretini KALDIR.**
   - **Publish repository**.
6. GitHub sitesinde Pages'i aç: **BÖLÜM 3, A3** adımlarının aynısı.

> Yol A ile zaten bir `search-lens` reposu oluşturduysan aynı adla ikinci repo açılamaz. O durumda ya GitHub'daki repoyu silip bu yolu izle, ya da Yol A ile devam et.

**Her değişiklikten sonra:**
1. Dosyayı kaydet. GitHub Desktop sol tarafta değişen dosyaları listeler, sağda farkları gösterir.
2. Sol altta **Summary** kutusuna kısa bir not yaz (örnek: `Add new source`).
3. **Commit to main** butonuna bas.
4. Üstteki **Push origin** butonuna bas.

---

## BÖLÜM 5: YOL C: Komut satırı (terminal)

Mühendislikte en çok kullanılan yol budur. Öğrenmeye değer.

### C1. Git'i kur
- **Windows:** https://git-scm.com/downloads → indir, kur. Bütün ayarlar varsayılan kalabilir. Kurulumdan sonra **Git Bash** programı gelir.
- **Mac:** Terminal'de `git --version` yaz. Kurulu değilse kurmayı önerir.

### C2. Kimliğini tanıt (bir kere yapılır)
```bash
git config --global user.name "Şeyma Rümeysa Bülbül"
git config --global user.email "github-hesabindaki@eposta.com"
```
E-posta, GitHub hesabındaki e-posta olmalı ki commit'ler profiline bağlansın.

### C3. Klasörde Git'i başlat ve ilk commit'i oluştur
Terminali `search-lens` klasöründe aç. Windows'ta klasörün içinde boş bir yere sağ tıkla → **Open Git Bash here**.

```bash
git init -b main                 # bu klasörü bir Git deposu yap, ana dalın adı main olsun
git add .                        # tüm dosyaları "kaydedilecekler" listesine al
git commit -m "First version of SearchLens"   # kayıt noktası oluştur
```

Her komut ne yapıyor?
- `git init`: klasörün içine gizli bir `.git` klasörü oluşturur. Bütün geçmiş orada tutulur.
- `git add .`: nokta "bu klasördeki her şey" demek. Dosyaları **sahneye** (staging area) koyar.
- `git commit`: sahnedeki dosyaların fotoğrafını çeker.

> Benzetme: `add` = fotoğraf için insanları kadraja dizmek, `commit` = deklanşöre basmak.

### C4. GitHub'a bağla ve gönder
1. GitHub'da **boş** bir `search-lens` reposu oluştur (README ekleme, Bölüm 3, A1).
2. Terminalde:
```bash
git remote add origin https://github.com/KULLANICIADIN/search-lens.git
git push -u origin main
```
- `remote add origin`: "GitHub'daki bu adresin kısa adı `origin` olsun" demek.
- `push -u origin main`: `main` dalını `origin`'e gönderir. `-u` sayesinde bundan sonra sadece `git push` yazman yeterli olur.

3. **Şifre sorarsa:** GitHub şifren burada çalışmaz. Bir **Personal Access Token** gerekir:
   - GitHub → sağ üstte profil resmin → **Settings** → en altta **Developer settings** → **Personal access tokens** → **Tokens (classic)** → **Generate new token (classic)**
   - Note: `laptop`, Expiration: 90 days, kutulardan **repo** işaretle → **Generate token**
   - Çıkan `ghp_...` ile başlayan kodu **hemen kopyala** (bir daha gösterilmez) ve şifre yerine yapıştır.
   - Windows'ta genelde bir tarayıcı penceresi açılır ve "Sign in with your browser" demen yeterli olur. Token gerekmeyebilir.

4. Pages'i aç: Bölüm 3, A3.

### C5. Günlük kullanım: sadece 3 komut
```bash
git status                          # ne değişti? (merak ettiğinde)
git add .
git commit -m "Ne değiştirdiğini yaz"
git push
```

### İyi commit mesajı nasıl yazılır?
- Kısa ve emir kipinde: `Add Crossref source`, `Fix timeout bug`, `Translate UI to English`
- Kötü örnekler: `asdf`, `güncelleme`, `son hali`

---

## BÖLÜM 6: Sorun giderme

| Sorun | Sebep | Çözüm |
|---|---|---|
| Site açılıyor ama renk ve tasarım yok, düz yazı görünüyor | `css` klasörü yüklenmemiş | Repoda `css/style.css` var mı bak. Yoksa `css` klasörünü yükle |
| Butonlar çalışmıyor, arama yapmıyor | `js` klasörü yüklenmemiş | Repoda `js/app.js`, `js/ranking.js`, `js/sources.js` olmalı |
| **404 – There isn't a GitHub Pages site here** | Pages henüz hazır değil ya da `index.html` yanlış yerde | 3 dakika bekle. `index.html` reponun **en üst seviyesinde** olmalı, bir klasörün içinde değil |
| Adres `…/search-lens/search-lens/` oldu | Klasörün kendisi sürüklenmiş | Dosyaları sil, klasörün **içindekileri** yeniden yükle |
| Pages ayarında `main` seçeneği yok | Repo boş ya da henüz commit yok | Önce dosyaları yükle |
| Pages menüsü "upgrade" istiyor | Repo **Private** | Settings → en alttaki Danger Zone → **Change visibility → Public** |
| Değişiklik sitede görünmüyor | Tarayıcı önbelleği ya da Pages henüz güncellenmedi | 2 dakika bekle, `Ctrl + F5` |
| GitHub kaynağında "rate limit" | GitHub dakikada ~10 aramaya izin veriyor | 1 dakika bekle. Kodda hata yok |
| Bir kaynakta "Network/CORS error" | Site geçici olarak kapalı ya da ağın (okul/yurt Wi-Fi) engelliyor | Başka bir ağda dene. Diğer kaynaklar çalışmaya devam eder |
| `git push`: *Authentication failed* | Şifre yerine token gerekiyor | Bölüm 5, C4 adım 3 |
| `git push`: *rejected … fetch first* | GitHub'da senin bilgisayarında olmayan bir değişiklik var (örneğin sitede düzenleme yaptın) | Önce `git pull`, sonra `git push` |

---

## BÖLÜM 7: Paylaşırken

- **Site linki:** `https://KULLANICIADIN.github.io/search-lens/`. Hocana ya da arkadaşlarına bunu gönder.
- **Kod linki:** `https://github.com/KULLANICIADIN/search-lens`. Kodu görmek isteyen için.
- CV'ne ya da LinkedIn'e "Projects" bölümüne iki linki birlikte ekleyebilirsin.
