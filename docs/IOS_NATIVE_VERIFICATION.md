# iOS native kaynak doğrulaması · 7 Aralık 2026

Temel commit: `e95f0ca8ee0675d59d13e4205241e48560ba042c`, `ios/firebase-spark-notes`. Bu kayıt, aynı çalışma ağacındaki güncel izin metni ve kullanılmayan izin temizliğinden sonra oluşturuldu. Expo SDK 58 (`~58.0.22`) kullanıldı.

## Yapılan doğrulama

```bash
npx expo prebuild --platform ios --no-install
node scripts/check-native-config.mjs
npm run lint
npm run typecheck
```

Komutlar başarılı oldu. Üretilen `ios/BizBize/Info.plist` ve `PrivacyInfo.xcprivacy` Python `plistlib` ile açıldı; üç `InfoPlist.strings` dosyasının kaynak `locales/*.json` içeriğiyle birebir eşleştiği ayrıca doğrulandı. Xcode proje kaynağında manifestin ve üç dil dosyasının Resources aşamasına ekli olduğu görüldü. `ios/` Git tarafından yok sayılır; elle değiştirilmedi. Prebuild'in `package.json` içindeki iki çalıştırma komutunda yaptığı otomatik değişiklik geri alındı.

## İzinler ve yerelleştirme

- Ön plan ve arka plan konum açıklamaları üretildi; `UIBackgroundModes` içinde `location` var. Kaynakta `fetch` modu da bulunuyor.
- Türkçe, İngilizce ve Almanca `InfoPlist.strings`, uygulama adını ve iki modern konum izin açıklamasını içeriyor. Metinler yalnızca izinle partnerle son konum paylaşımını ve durdurulabilmesini anlatıyor; fotoğraf veya anıya konum ekleme vaadi yok.
- Kamera, fotoğraf okuma/yazma, mikrofon, Face ID ve hareket izni açıklamaları bulunmuyor.
- Uygulama biyometrik kimlik doğrulama veya hareket etkinliği API'lerini çağırmıyor. Desteklenen plugin seçenekleriyle `faceIDPermission:false` ve `motionUsagePermission:false` tanımlandı. Üretilen `Podfile.properties.json`, `expo.location.motionActivityEnabled=false` içeriyor.
- Kullanılmayan eski `NSLocationAlwaysUsageDescription` ve geçici tam hassasiyet açıklaması da `locationAlwaysPermission:false` ve `locationFullAccuracyPermission:false` ile kaldırıldı. Modern ön plan/arka plan izinleri korunuyor.
- Kaynak Info.plist içinde Expo Dev Launcher'ın yerel ağ açıklaması ve `_expo._tcp` Bonjour girdisi var. Üretilen Xcode projesinde `[Expo Dev Launcher] Strip Local Network Keys for Release` aşaması bulunuyor: `SWIFT_ACTIVE_COMPILATION_CONDITIONS` içinde `DEBUG` olmadığında yalnızca bu geliştirme girdilerini kaldırıyor. Bu, build aşaması kaynak incelemesidir; imzalı Release paketindeki sonucu henüz doğrulamaz.

## Uygulama gizlilik manifesti

Üretilen uygulama manifesti geçerli plist olarak açıldı ve şu değerleri içeriyor:

| Alan | Kaynak sonucu |
|---|---|
| `NSPrivacyTracking` | `false` |
| `NSPrivacyTrackingDomains` | Boş dizi |
| Required-reason API | UserDefaults, `CA92.1` |
| `NSPrivacyCollectedDataTypes` | Boş dizi |

Bu son alan App Store Connect'te **Data Not Collected** seçilebileceği anlamına gelmez. Uygulama Firebase ile hesap, içerik ve izinli konum verilerini işler; [App Privacy taslağı](APP_PRIVACY.md) gerçek üretim servisleriyle birlikte değerlendirilmelidir.

## Henüz doğrulanmayanlar

Bu işlem imzalı derleme, CocoaPods/SDK manifest birleştirmesi, `.ipa` içeriği, imza/provisioning, Apple kabulü veya fiziksel iPhone testi değildir. Yerel bundle ID hâlâ örnektir; bu kaynak üretimi kayıtlı Apple kimliğini doğrulamaz. Fiziksel iPhone testi kullanıcının tercihiyle atlandı; cihaz testi geçti şeklinde işaretlenmemelidir.

İmzalı paket alındığında uygulama ve gömülü SDK manifestleri, nihai Release Info.plist'i, üç yerelleştirme, geliştirme ağ girdilerinin kaldırılması, gerçek bundle ID/imza ve App Store Connect beyanları yeniden incelenmelidir.

Kaynaklar: [Expo CNG/prebuild](https://docs.expo.dev/workflow/continuous-native-generation/), [SDK 58 Location](https://docs.expo.dev/versions/v58.0.0/sdk/location/), [SDK 58 SecureStore](https://docs.expo.dev/versions/v58.0.0/sdk/securestore/), [yerelleştirme](https://docs.expo.dev/guides/localization/), [gizlilik manifestleri](https://docs.expo.dev/guides/apple-privacy/). `false` seçeneklerinin davranışı ayrıca kurulmuş SDK 58 plugin tipleri ve uygulamasından doğrulandı.
