<div align="center">

<img src="assets/icon.png" alt="Biz Bize uygulama simgesi" width="96" />

# BizBize Hasbihal

**İkinize özel sohbet, görevler, tarihli anılar ve isteğe bağlı konum paylaşımı.**

App Store’a gönderilen iPhone sürümü · Türkçe · English · Deutsch

**Proje sahibi ve geliştirici: Burak Şanlı**

[![Doğrulama](https://github.com/sanlibrk/BizBize/actions/workflows/validate.yml/badge.svg?branch=main)](https://github.com/sanlibrk/BizBize/actions/workflows/validate.yml)
[![Lisans: MIT](https://img.shields.io/badge/Lisans-MIT-527A72)](LICENSE)

[Ders dosyaları](#ders-sunumu-ve-ios-yayın-dosyası) · [Ücretsiz pilot kurulumu](docs/FREE_PILOT_DEPLOY.md) · [Güncel backend](docs/BACKEND_EDITION.md) · [Firebase sürümü](docs/FIREBASE_EDITION.md) · [Karşılaştırmalı rapor](docs/CASE_STUDY.md) · [Dokümantasyon](docs/README.md) · [Hızlı başlangıç](#hızlı-başlangıç)

</div>

## App Store’a gönderilen iPhone sürümü

İki kişi, tek kullanımlık davet koduyla eşleşir. E-posta doğrulaması ve eşleşme tamamlandığında uygulama **Sohbet** ekranında açılır. Herkese açık akış veya rastgele eşleştirme yoktur.

| Ekran | Bu iPhone sürümünde |
| --- | --- |
| **Konum** | Yalnızca izin verdiğinizde partneriniz son paylaşılan konumunuzu görebilir. Paylaşım kapalı başlar ve istediğiniz an durdurulabilir. |
| **Sohbet** | Özel mesajlaşma, görev gönderme ve görev tamamlama. |
| **Anılar** | Tarihli kısa metin notları ve isteğe bağlı takvim. Fotoğraf yükleme yoktur. |
| **Hesap ve diller** | E-posta doğrulama, parola sıfırlama, hesap silme ve uygulama içinden Türkçe, İngilizce veya Almanca seçimi. |

**Sürüm 0.1.0 (5).** Fotoğrafsız Firebase Spark iPhone paketi 10 Aralık 2026, 18.58 TSİ’de Apple incelemesine gönderildi. Apple son kontrolde `Waiting for Review` gösterdi. Eski 2 numaralı başvuru geri çekildi. Apple onaylarsa 5 otomatik yayımlanacak; onay ve kamuya açık yayın henüz doğrulanmadı. Cloudflare bildirim altyapısı kuruldu ancak etkin değil; fiziksel iPhone teslimi doğrulanmadı.

[Mağaza ekran görüntülerinin üç dilde üretildiği doğrulama kaydı](https://github.com/sanlibrk/BizBize/actions/runs/47771051566) · [Mağaza metinleri](https://github.com/sanlibrk/BizBize/blob/ios/firebase-spark-notes/docs/APP_STORE_METADATA.md) · [iPhone 5 numaralı yayın adayı](https://github.com/sanlibrk/BizBize/tree/ios/chat-push-release-candidate) · [Yayın durumu ve kanıtlar](docs/SPARK_IOS_STATUS.md)

## Geliştirme kaynakları ve sürüm ayrımı

| Sürüm | Kaynak | Dağıtım durumu |
| --- | --- | --- |
| **0.2.0 · Expo / React Native** | [`main`](https://github.com/sanlibrk/BizBize/tree/main), Fastify + PostgreSQL | Aktif geliştirme; canlı dağıtım doğrulanmadı. |
| **0.2.0+1 · Flutter Android** | [`main/android-flutter`](android-flutter/), aynı Fastify + PostgreSQL API’si | Deneme APK’sı mevcut; Google Play yayını doğrulanmadı. |
| **0.1.0 (5) · BizBize Hasbihal (iPhone)** | [Native imza ve derleme kaynağı](https://github.com/sanlibrk/BizBize/commit/ab8be442ba1f9afdd260cde9de79596a1d0f520d), Firebase Spark | 10 Aralık 2026’da Apple incelemesine gönderildi; onaylanırsa otomatik yayımlanacak. |

Aşağıdaki fotoğraflı ürün kapsamı `main` dalını anlatır. Apple’a gönderilen 0.1.0 (5) paketi fotoğrafsızdır ve PostgreSQL’e bağlanmaz.

## Ders sunumu ve iOS yayın dosyası

**BizBize Hasbihal** adıyla gönderilen iPhone sürümünün fikirden App Review’a uzanan süreci ayrı bir mühendislik vaka çalışması olarak belgelendi. Proje, kullanıcı ihtiyacını gereksinimlere; tasarım kararlarını kaynak koda; test sonuçlarını yeniden incelenebilir kanıtlara bağlar.

| Belge | İçerik |
| --- | --- |
| [Güncel akademik teknik rapor](docs/academic/BIZBIZE_AKADEMIK_RAPOR.md) · [PDF](docs/academic/BizBize_Akademik_Rapor.pdf) · [Word](docs/academic/BizBize_Akademik_Rapor.docx) | Problem tanımı, sürüm evrimi, sistem mimarisi, gereksinim–kanıt eşleştirmesi, test sınırları ve yayın kronolojisi |
| [Güncel sınıf sunumu (27 slayt, PDF)](docs/academic/BizBize_Sinif_Sunumu.pdf) · [Etkileşimli çevrimdışı HTML](docs/academic/BizBize_Sinif_Sunumu.html) · [Konuşmacı notları](docs/academic/BIZBIZE_KONUSMACI_NOTLARI.md) · [Slayt metin kaynağı](docs/academic/BIZBIZE_SUNUM_KAYNAGI.json) | Ürün ve mimari, iOS sürümleri, imza hatası, bildirim tasarımı, kanıt sınırları ve 10 Aralık App Review başvurusu |
| [Apple yayın günlüğü](docs/SPARK_IOS_STATUS.md) · [Ayrıntılı yayın kaydı](https://github.com/sanlibrk/BizBize/blob/ios/firebase-spark-notes/docs/RELEASE_PROGRESS_2026-12-07.md) | İmzalı paket, üç yerelleştirme, inceleme gönderimi ve yayın durumunun kanıtları |

**Güncel sürüm kesiti:** iOS `0.1.0 (5)`, 10 Aralık 2026, App Store Connect `Waiting for Review`. Bu başvuru PostgreSQL ana dalını veya Flutter Android paketini kapsamaz. Android deneme APK’sı ve iOS App Store başvurusu ayrı iş akışlarıdır.

## Geliştirme ve mühendislik vaka çalışması

Bu bölüm Apple’a gönderilmiş üründen ayrı olan geliştirme kaynaklarını anlatır. PostgreSQL ana dalındaki albüm ve fotoğraf işlevleri, 0.1.0 (5) iPhone paketinde bulunmaz.

Çalışmanın mühendislik odağı, aynı ürünün iki farklı backend yaklaşımıyla uygulanmasıdır: yönetilen kimlik/veri servisleriyle kurulan **Firebase sürümü** ve kimlikten veri silmeye kadar iş kurallarını uygulamanın üstlendiği **Fastify + PostgreSQL sürümü**. İki yaklaşımın kaynak kodu, güven sınırları, tutarlılık mekanizmaları ve işletim sorumlulukları birlikte incelenebilir.

Bu depo kişisel bir mühendislik vaka çalışmasıdır. Raporlar problem, yöntem, uygulama, doğrulama ve sınırlılıklar düzeninde hazırlanmıştır.

## Kaynak hatları ve yayın profili

| | Güncel uygulama | Firebase uygulaması |
|---|---|---|
| Kaynak | **Bu deponun `main` dalı** | [Firebase arşiv dalı](https://github.com/sanlibrk/BizBize/tree/archive/firebase) |
| Durum | **Aktif geliştirme; proje buradan devam eder** | Tarihsel uygulama; inceleme ve karşılaştırma için korunur |
| Backend | Fastify 5, Node.js, PostgreSQL 17 | Authentication, Firestore, callable Functions v2, Storage |
| Ayrıntılı inceleme | [Kendi backend sürümü](docs/BACKEND_EDITION.md) | [Firebase sürümü](docs/FIREBASE_EDITION.md) |
| Kurulum | [Güncel kurulum](docs/BACKEND_SETUP.md) | [Arşivdeki Firebase kurulumu](https://github.com/sanlibrk/BizBize/blob/archive/firebase/docs/FIREBASE_SETUP.md) |

Tablodaki iki kaynak çizgisi aynı ürün alanını uygular; fotoğrafsız Spark iOS profili aşağıda ayrı gösterilir. Teknik davranışları birebir aynı değildir. Firebase sürümünde belge dinleyicileri ve bulutta SafeSearch; güncel sürümde HTTP sorgulama, sunucuda görüntü decode etme ve üretimde insan incelemesi kullanılır. [Karşılaştırmalı rapor](docs/CASE_STUDY.md) bu tercihlerin etkilerini açıklar.

**Önceki Firebase projesi silinmez.** Hesaplar ve içerikler iki backend arasında otomatik taşınmaz. Sürümleri ayrı çalışma klasörlerinde incelemek için [sürüm rehberini](docs/VERSIONS.md) kullanın.

## Mobil istemciler

| Platform | İstemci ve kaynak | Doğrulama / durum |
|---|---|---|
| Apple ve web | Mevcut Expo / React Native istemcisi. [Kurulum](docs/BACKEND_SETUP.md) · [iPhone kabul rehberi](IPHONE_TEST.md) | Mevcut iş akışı ve doğrulama kayıtları aşağıda korunur. |
| Android 7.0+ | Ayrı [Flutter istemcisi](android-flutter/README.md). Aktif Fastify/PostgreSQL API’sini kullanır; Firebase arşivine bağlanmaz. | 8 Flutter testi ve iki sentetik hesapla yerel API akışı doğrulandı. Deneme APK’sı yerel önizleme açar; gerçek hesaplar için doğrulanmış HTTPS API gerekir. [Google Play hazırlığı](android-flutter/docs/GOOGLE-PLAY.md) |

İstemci ayrımı, yukarıdaki iki backend mimarisine ek bir karşılaştırma kolu değildir. Android kodu `android-flutter/` altında ayrı derlenir, mevcut Expo ve Firebase kaynakları değişmez.

## iPhone için fotoğrafsız Firebase Spark sürümü

[İOS yayın adayı](https://github.com/sanlibrk/BizBize/tree/ios/firebase-spark-notes) bu deponun PostgreSQL ana dalını ve tarihsel Firebase arşivini değiştirmez. Eşleşme tamamlandıktan sonra açılış **Sohbet**; sol sekme **Konum**, sağ sekme **Anılar**. Anılar, tıklanınca açılan takvimle seçilen güne göre süzülen fotoğrafsız kısa notlardır. Arayüzde Türkçe, İngilizce ve Almanca seçilebilir. Konum paylaşımı her zaman kapalı başlar.

[Ücretsiz sürümün mimarisi, test kanıtı ve Apple yayın durumu](docs/SPARK_IOS_STATUS.md).

## Ürün kapsamı

| Alan | Güncel davranış |
|---|---|
| Hesap ve oturum | E-posta/şifre, altı haneli doğrulama kodu, şifre yenileme; web’de HttpOnly çerez, native’de SecureStore |
| İki kişilik alan | 24 saat geçerli tek kullanımlık davet; üyelik sınırı API ve SQL kısıtlarıyla uygulanır |
| Mesajlar ve görevler | Ortak sohbet, görev gönderme/tamamlama ve görevi anıya bağlama |
| Fotoğraflı anılar | Fotoğraf, not, tarih, yer ve koordinat; albüm/haritada aynı kayıt |
| Konum rızası | Başlangıçta kapalı; ön plan ve arka plan izinleri ayrı; son ölçüm, eski ölçüm uyarısı ve paylaşımı durdurma |
| Güven ve içerik | Özel fotoğraf erişimi, bildirim, partner engelleme ve üretimde fotoğraf inceleme kuyruğu |
| Veri yaşam döngüsü | Şifre onaylı hesap silme; ortak alanın ilişkili verilerinin transaction içinde kaldırılması |
| Örnek dünya | Hesap ve backend gerektirmeyen, örnek veri olduğu belirtilen yerel ürün önizlemesi |

## Mimariye genel bakış

```mermaid
flowchart TB
    Product["Biz Bize · Expo / React Native istemcisi"]
    Product --> Current["Aktif uygulama · HTTP API"]
    Product -. "Tarihsel uygulama" .-> Firebase["Firebase SDK + callable Functions"]
    Product -. "iOS 0.1.0 (5)" .-> Spark["Firebase Spark: Authentication + Firestore"]
    Spark --> Data["Davet işlemleri, çift içi erişim, tarihli anılar"]
    Current --> Fastify["Fastify · kimlik ve iş kuralları"]
    Fastify --> Postgres[("PostgreSQL · ilişkiler, içerik ve posta kuyruğu")]
    Fastify --> Mail["SMTP · yerelde Mailpit"]
    Firebase --> Auth["Firebase Authentication"]
    Firebase --> Firestore["Firestore · belge dinleyicileri"]
    Firebase --> Storage["Storage + bulutta Vision SafeSearch"]
```

Diyagram iki temel backend yaklaşımını ve Firebase’in ayrı Spark iOS yayın profilini gösterir; bir istemci aynı anda bu arka uçlara yazmaz. Ortak istemci temeli Expo SDK 58, React Native, React ve TypeScript’tir. Native harita ve izinli konum akışlarıyla birlikte web önizlemesi için Leaflet kullanılır.

| Kaynak | Sorumluluk |
|---|---|
| `src/app`, `src/screens` | Rotalar ve ürün ekranları |
| `src/lib/backend.ts`, `src/lib/auth.ts` | Güncel HTTP/oturum ve hesap istemcisi |
| `src/lib/api.ts`, `src/store.tsx` | Ortak veri, önbellek ve uygulama durumu |
| `src/lib/location.ts` | İzinli konum görevi ve paylaşım bağlamı |
| `server/src`, `server/migrations` | API, yetkilendirme, SQL şeması, posta ve yönetim işlemleri |
| `server/tests`, `tests`, `scripts` | Entegrasyon, iş kuralı ve tarayıcı doğrulamaları |
| `docs` | İki sürümün raporları, kurulum, güvenlik ve yayın belgeleri |

## Hızlı başlangıç

**Aktif PostgreSQL sürümü** için Node.js 22.18+, npm ve çalışan Docker Desktop gerekir. Proje kökünde:

```powershell
npm ci
npm run backend:up
npm run web
```

| Adres | İşlev |
|---|---|
| http://localhost:8081 | Expo’nun web önizlemesi; terminalde gösterilen portu esas alın |
| http://localhost:3001/healthz | API sağlık kontrolü |
| **http://localhost:8025** | **Mailpit: yerel doğrulama ve şifre yenileme e-postaları** |

**Yerel kurulum Gmail’e e-posta göndermez.** Kayıt sonrasında kodu Mailpit’ten alın. `backend:up` API, PostgreSQL ve posta kutusunu başlatır; yerel sırları oluşturur ve API adresi yoksa `.env` dosyasına ekler. Mevcut farklı bir API adresini değiştirmez. İlk çalıştırma imaj indirme/derleme gerektirir.

İki kişilik akışı tek bilgisayarda normal ve gizli tarayıcı pencereleriyle deneyebilirsiniz: iki ayrı test hesabını doğrulayın, birinde davet oluşturun, diğerinde bu kodla eşleşin. `npm run backend:down` servisleri durdurur ve veritabanı volume’ünü korur. [Ayrıntılı kurulum ve sorun giderme](docs/BACKEND_SETUP.md).

## Doğrulama ve mühendislik kanıtı

[GitHub Actions](https://github.com/sanlibrk/BizBize/actions/workflows/validate.yml), gerçek PostgreSQL entegrasyonu, Docker/SMTP doğrulaması, iki oturumlu tarayıcı akışı, giriş ekranı regresyonu, TypeScript/lint ve web/iOS JS-varlık export kontrollerini çalıştırır. Kaynakta test bulunması ile belirli bir çalışmanın başarılı olması ayrı kanıtlardır; sonucu ilgili commit ile birlikte inceleyin.

```bash
npm run typecheck
npm run lint
npm test
npm run test:release
npm --prefix server run build
```

Backend entegrasyon testleri ayrıca ayrılmış test PostgreSQL’i gerektirir. [Test rehberi](TESTING.md), [değerlendirme yöntemi](docs/CASE_STUDY.md#değerlendirme-ve-kanıt-düzeyleri) ve [gerçek cihaz kabulü](IPHONE_TEST.md) ayrıntıları içerir. iOS export, imzalı uygulama veya Apple kabulü değildir.

## Bilinen sınırlar ve yayın durumu

Güncel sürüm ortak veriyi varsayılan Docker profilinde ön planda yaklaşık üç saniyede bir, ücretsiz sunucusuz pilot profilinde on beş saniyede bir sorgular. Pilot profilinde JPEG yüklemeleri 3 MiB ile sınırlanır. Mesaj/anı listeleri 200 kayıtla, fotoğraflar çift başına 500 ile sınırlıdır; eski kayıtlar için sayfalama arayüzü henüz yoktur. Fotoğrafların PostgreSQL `bytea` alanında tutulması ve ortak mutasyonların global kilitle sıralanması küçük MVP’ye yönelik tercihlerdir. Mesajlar uçtan uca şifreli değildir.

Kişisel, ücretsiz ve reklamsız ilk sürüm için [Vercel Hobby + Neon Free pilot rehberi](docs/FREE_PILOT_DEPLOY.md) ve ayrı sunucusuz giriş dosyası eklendi. Bu bir canlı dağıtım veya sınırsız ücretsiz hizmet beyanı değildir.

**Bu bölüm ana daldaki PostgreSQL sürümünü anlatır:** yerel geliştirme ve otomatik kontroller vardır, canlı dağıtımı doğrulanmış değildir. Ayrı Firebase Spark iOS sürümü Apple incelemesine gönderildi; mağaza yayını doğrulanmadı. Üretimde HTTPS, gerçek e-posta sağlayıcısı, yedekleme/geri yükleme, izleme ve insan moderasyonu yapılandırılmalıdır. Barındırma hizmetinin uygun HTTPS adresi kullanılabilir; bağımsız alan adı satın almak her pilot kurulum için zorunlu değildir. Ücretsiz kotalar ve öğrenci kredileri kalıcı ücretsiz hizmet garantisi vermez.

[Güvenlik modeli](docs/SECURITY.md) · [Bağımlılık taraması](docs/DEPENDENCY_AUDIT.md) · [Moderasyon](docs/MODERATION.md) · [Yayın kontrol listesi](docs/RELEASE_CHECKLIST.md)

## Planlanan geliştirme

- [Uygulama açık değilken gelen mesaj bildirimi](https://github.com/sanlibrk/BizBize/issues/9): sonraki sürüm hedefidir; mevcut derlemede hazır değildir.

## Okuma yolları

- **Projeyi değerlendiren kişi:** [Mühendislik vaka çalışması](docs/CASE_STUDY.md) → [İki sürümün erişim rehberi](docs/VERSIONS.md).
- **Mimarileri inceleyen geliştirici:** [Firebase raporu](docs/FIREBASE_EDITION.md) ↔ [Kendi backend raporu](docs/BACKEND_EDITION.md).
- **Projeyi çalıştıran geliştirici:** [Kurulum](docs/BACKEND_SETUP.md) → [API](docs/API.md) → [Testler](TESTING.md).
- **Yayın hazırlığı:** [Gizlilik](docs/PRIVACY.md), [koşullar](docs/TERMS.md), [destek](docs/SUPPORT.md) ve [inceleme notları](docs/APP_REVIEW_NOTES.md).

[Dokümantasyon dizini](docs/README.md) · [Katkı rehberi](CONTRIBUTING.md) · [MIT lisansı](LICENSE)
