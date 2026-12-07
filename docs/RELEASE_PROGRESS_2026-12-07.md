# Yayın devam kaydı · 2026-12-07

Başlangıç: `ios/firebase-spark-notes`, `e95f0ca8ee0675d59d13e4205241e48560ba042c`. Bu kayıt, bu commit üzerine uygulanan izin ve belge düzeltmelerini kapsar. Gizli anahtarlar, oturum verileri ve inceleme parolaları depoya eklenmez.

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

Spark emülatör portu, Cloud sistem servisiyle çakışan `8085` yerine `8185` olarak ayarlandı. GitHub doğrulaması bu dalda da çalışır ve ayrı Spark kural testini içerir. Legacy emülatör yapılandırması değiştirilmedi.

## Netleştirilen kararlar

- Fiziksel iPhone testi kullanıcı tercihiyle atlandı. GPS, gerçek izin diyalogları ve arka plan yürütme başarılı test olarak sunulmaz.
- Bildirim ve destek sorumlusu Burak Şanlı; destek `sanlibrk13@gmail.com`. Kullanıcı günlük manuel `sparkReports` kontrolünü ve 24 saat yanıt hedefini doğruladı. Otomatik bildirim yoktur; canlı yönetici erişimi henüz sınanmadı.
- Üç dilin mağaza alanları, ekran görüntüsü planı, App Privacy ve yaş anketi giriş taslakları [gönderim paketinde](APP_STORE_SUBMISSION.md). Bu taslaklar App Store Connect'e kaydedilmedi.

## Erişim ve yayın durumu

| Alan | Gözlenen durum |
|---|---|
| GitHub | Repo okuma ve dal erişimi doğrulandı |
| Expo/EAS | CLI `28.2.0`; `whoami` sonucu `Not logged in`. Güvenli cihaz girişi kullanıcı onayına sunuldu; oturum henüz doğrulanmadı |
| Apple Developer / App Store Connect | Kullanıcı hesapların mevcut olduğunu belirtti. Bağlı oturum, Team ID, uygulama kaydı, imzalama yetkisi ve API erişimi doğrulanmadı |
| Tarayıcı | İki açılış denemesi ortam hatası verdi; Apple oturumu incelenemedi |
| Bundle ID | Kaynak varsayılanı `com.example.bizbize`; gerçek kayıtlı değer bekleniyor |
| EAS projesi/üretim ortamı | Proje kimliği ve gerçek üretim değişkenleri bu ortamda yok |
| Firebase | CLI yetkili hesap bulamadı; gerçek istemci yapılandırması yok. `.firebaserc` örnek `demo-yanyana` hedefidir |
| Spark üretim ayarları | Plan, Auth sağlayıcısı, kurallar/indeksler, IAM ve canlı kontrollü hesap akışları bu oturumda doğrulanmadı. Önceki sıfırlama testi başarısı kullanıcının aktardığı bilgidir |
| İmzalı iOS build / IPA | Başlatılmadı; IPA ve gömülü SDK manifest denetimi bekliyor |
| Ekran görüntüleri | Gerçek iOS çekimleri henüz üretilmedi. Linux'ta iOS Simulator yok; fiziksel cihaz testi atlama tercihi korunur |
| İnceleme hesapları | Üretimde doğrulanmış/eşleşmiş hesaplar ve özel inceleme iletişim bilgileri henüz girilmedi |
| Apple'a yükleme / App Review | Yapılmadı |

Gerçek Firebase hedefi belirlendiğinde kurallar için `--config firebase.spark.json --project GERCEK_PROJE --only firestore` açıkça kullanılmalıdır; legacy `firebase.json` bu yayın profilinin yerine dağıtılmaz. Spark planı korunur; ücretli plan veya servis açılmaz.

Sonraki işlem, Expo cihaz girişinin tamamlanıp `whoami` ile doğrulanması, mevcut EAS projesinin/üretim değişkenlerinin okunması ve kayıtlı Apple/Firebase kimliklerinin eşleştirilmesidir. Ardından [yayın kontrol listesi](RELEASE_CHECKLIST.md) ve [gönderim paketi](APP_STORE_SUBMISSION.md) izlenir.
