# Yayın devam kaydı · 2026-12-07

Başlangıç: `ios/firebase-spark-notes`, `e95f0ca8ee0675d59d13e4205241e48560ba042c`. İzin ve yayın belgesi hazırlığı GitHub'a `980293afd142c366255da5b65424029aed907477` commit'iyle gönderildi. EAS oturumunun doğrulanmasından sonra yapılan yerel owner/proje bağlantısı değişikliği bu commit'ten sonradır; bu değişiklik için ayrıca yapılan kontroller aşağıda ayrılmıştır. Gizli anahtarlar, oturum verileri ve inceleme parolaları depoya eklenmez.

## Tamamlanan yerel doğrulamalar

| Kontrol | Sonuç |
|---|---|
| `npm ci --no-audit --no-fund` | Geçti |
| `npm run lint` | Geçti; son izin yapılandırmasıyla tekrarlandı |
| `npm run typecheck` | Geçti; son izin yapılandırmasıyla tekrarlandı |
| `npm run test:release` | 7 geçti |
| `npm test` | 15 geçti, emülatöre bağlı 2 test atlandı |
| Spark Firestore emülatör testi | Ayrı çalıştırıldı, 1 senaryo geçti; dört hesap, özel notlar, konum rızası, bildirim ve engelleme |
| `node scripts/check-native-config.mjs` | Geçti; gereksiz biyometri/hareket izinleri ve kamera/fotoğraf/mikrofon açıklamaları yok |
| iOS prebuild ve üç dilin izinleri | Geçti; [native kanıt](IOS_NATIVE_VERIFICATION.md) |
| `npm run export:ios -- --output-dir dist/ios` | Geçti; 3421 modül, Hermes paketi üretildi. İmzalı IPA değildir |
| `git diff --check` | Geçti |

Spark emülatör portu, Cloud sistem servisiyle çakışan `8085` yerine `8185` olarak ayarlandı. Son yerel düzeltmede `src/lib/firebase.ts` de Spark için `8185`, legacy profil için `8085` seçerek `firebase.spark.json` ile hizalandı. Legacy emülatör yapılandırması değiştirilmedi. GitHub doğrulaması bu dalda da çalışır ve ayrı Spark kural testini içerir; son yerel port/bağlantı düzeltmeleri `980293a` CI sonucundan ayrıdır.

## GitHub doğrulaması

[`47739502889` numaralı Actions çalışması](https://github.com/sanlibrk/BizBize/actions/runs/47739502889), tam `980293afd142c366255da5b65424029aed907477` commit'i için `push` olayıyla çalıştı ve `success` sonucuyla tamamlandı. `application` ve `firebase` işleri başarılıdır: lint, TypeScript, yerel testler, native yapılandırma kontrolü, web/iOS JavaScript exportları, eski Firebase entegrasyonu ve ayrı Spark Firestore kural testi geçti. iOS JavaScript exportu imzalı IPA değildir. EAS bağlantısı için daha sonra değiştirilen yerel `app.json` bu CI çalışmasının kapsamı dışındadır. Bu yerel bağlantıdan sonra `project:info` başarıyla çalıştı. Son yerel EAS bağlantısı/istemci emülatör portu düzeltmeleriyle lint, TypeScript, `test:release`, `npm test` ve native yapılandırma kontrolü yeniden geçti. Bu kontroller canlı üretim bağlantısını doğrulamaz. `ios:check`, EAS kimliği ve Expo oturumunu hazır buldu; Firebase istemci alanları, Spark ürün seçimi/canlı mod ayarları ve gerçek bundle ID eksik kaldı. Bu eksikler imzalı üretim derlemesi hazırlığını engelliyor.

## Netleştirilen kararlar

- Fiziksel iPhone testi kullanıcı tercihiyle atlandı. GPS, gerçek izin diyalogları ve arka plan yürütme başarılı test olarak sunulmaz.
- Bildirim ve destek sorumlusu Burak Şanlı; destek `sanlibrk13@gmail.com`. Kullanıcı günlük manuel `sparkReports` kontrolünü ve 24 saat yanıt hedefini doğruladı. Otomatik bildirim yoktur; canlı yönetici erişimi henüz sınanmadı.
- Üç dilin mağaza alanları, ekran görüntüsü planı, App Privacy ve yaş anketi giriş taslakları [gönderim paketinde](APP_STORE_SUBMISSION.md). Bu taslaklar App Store Connect'e kaydedilmedi.

## Erişim ve yayın durumu

| Alan | Gözlenen durum |
|---|---|
| GitHub | Dal okuma/yazma doğrulandı; `980293a` gönderildi ve yukarıdaki CI çalışması başarılı |
| Expo/EAS | CLI `28.2.0` ile `sanli_brk` oturumu başarıyla doğrulandı. Mevcut `@sanli_brk/biz-bize` projesi bulundu |
| Apple Developer / App Store Connect | Kullanıcı hesapların mevcut olduğunu belirtti. Bağlı oturum, Team ID, uygulama kaydı, imzalama yetkisi ve API erişimi doğrulanmadı |
| Tarayıcı | Ortam hazır durumdayken sıfırlama ve tekrar denemeden sonra da `the gaas-browser node_repl sandbox cannot be disabled` ortam hatası sürdü; Apple ve Firebase Console oturumları incelenemedi |
| Bundle ID | Kullanıcı Apple Bundle ID'nin henüz kayıtlı olmadığını doğruladı. Kaynak varsayılanı `com.example.bizbize`; gerçek bundle ID Apple hesabında kaydedilecek |
| EAS projesi | Mevcut proje kimliği `50c9cb19-c56a-4ab0-904f-1f1ffd0a9ab4`; yerel `app.json` owner/proje bağlantısı bu kimlikle güncellendi. `project:info`, lint, TypeScript ve release testleri bu bağlantıdan sonra geçti |
| EAS üretim değişkenleri | Canlı sorguda production proje ve hesap değişkeni listeleri boş döndü; üretim Firebase ayarları tanımlı değil |
| EAS iOS imzalama | Mevcut proje için `iosAppCredentials` sorgusu boş döndü. Bu, Apple hesabının veya sertifikalarının bulunmadığı anlamına gelmez; bu projeye bağlı imza erişimi henüz doğrulanmadı |
| EAS derleme/gönderim geçmişi | Projenin tüm derleme geçmişi ve iOS gönderim geçmişi canlı sorguda boş döndü |
| Firebase | Kullanıcının yeni Firebase Console ekran görüntüsündeki doğru Project ID `biz-bize-65c02` olarak okundu; önceki yazılı değerdeki fazladan tire bu görüntüye göre düzeltildi. Bu bir ekran görüntüsü doğrulamasıdır; hedef yetkili canlı hizmet erişimiyle doğrulanmadı. CLI oturumu bağlı değil; gerçek istemci yapılandırması yok. `.firebaserc` örnek `demo-yanyana` hedefi olarak korundu; dağıtım hedefi değiştirilmedi |
| Firebase public Hosting kontrolü | `GET https://biz-bize-65c02.firebaseapp.com/__/firebase/init.json` sonucu HTTP 404. Yalnızca herkese açık Hosting istemci yapılandırması bu adreste alınamadı; bu sonuç projenin geçersiz veya mevcut olmadığını göstermez |
| Spark üretim ayarları | Plan, Auth sağlayıcısı, kurallar/indeksler, IAM ve canlı kontrollü hesap akışları bu oturumda doğrulanmadı. Önceki sıfırlama testi başarısı kullanıcının aktardığı bilgidir |
| İmzalı iOS build / IPA | Bu devam oturumunda başlatılmadı; EAS geçmişinde derleme yok. Gerçek bundle ID, üretim ayarları ve imza erişimi eksik; IPA ve gömülü SDK manifest denetimi bekliyor |
| Ekran görüntüleri | Gerçek iOS çekimleri henüz üretilmedi. Linux'ta iOS Simulator yok; fiziksel cihaz testi atlama tercihi korunur |
| İnceleme hesapları | Üretimde doğrulanmış/eşleşmiş hesaplar ve özel inceleme iletişim bilgileri henüz girilmedi |
| Apple'a yükleme / App Review | Bu oturumda yapılmadı; EAS iOS gönderim geçmişi boş. App Store Connect oturumuna erişilemediği için hizmet içi kayıtlar ayrıca incelenemedi |

Ekran görüntüsünde görülen `biz-bize-65c02` hedefi yetkili erişimle doğrulandıktan sonra kurallar için `--config firebase.spark.json --project GERCEK_PROJE --only firestore` açıkça kullanılmalıdır; legacy `firebase.json` bu yayın profilinin yerine dağıtılmaz. Spark planı korunur; ücretli plan veya servis açılmaz.

Expo girişi ve mevcut EAS proje erişimi tamamlandı. Kullanıcı henüz Apple Bundle ID kaydetmediğini belirtti. Sonraki işlem bundle ID'nin Apple hesabında kaydedilmesi, ekran görüntüsünde doğrulanan `biz-bize-65c02` Firebase proje kimliğinin yetkili hizmet erişimiyle eşleştirilmesi ve Spark istemci alanlarının EAS production ortamına tanımlanması ve Apple Developer/App Store Connect imza yetkisinin bağlanmasıdır. Boş üretim ayarları ve doğrulanmamış imza kimliğiyle Apple'a gönderilebilir paket hazırlanamaz. Yerel EAS bağlantısı için `project:info`, son yerel değişikliklerle lint, TypeScript, release testleri, `npm test` ve native yapılandırma kontrolü geçti; `ios:check` kalan Firebase/ürün/canlı mod/bundle eksiklerini gösterdi. Ardından [yayın kontrol listesi](RELEASE_CHECKLIST.md) ve [gönderim paketi](APP_STORE_SUBMISSION.md) izlenir.
