# App Privacy beyanı hazırlığı

Bu eşleştirme kaynak koduna göre hazırlanmıştır. Son yanıtları App Store Connect'te gerçek dağıtılmış servisler, günlükler ve imzalı native SDK paketiyle doğrulayın. “Data Not Collected” seçmek bu ürün için uygun değildir.

| Apple veri alanı | Uygulamadaki veri | Amaç | Hesapla ilişkili |
|---|---|---|---|
| Contact Info → Email Address | Firebase Auth e-postası | App Functionality | Evet |
| Identifiers → User ID | Auth UID ve çift üyeliği | App Functionality | Evet |
| Location → Precise Location | İzinli GPS | App Functionality | Evet |
| Location → Coarse Location | Yaklaşık konum izniyle alınan ölçümler varsa | App Functionality | Evet |
| User Content → Emails or Text Messages | Uygulama içi özel sohbet metni | App Functionality | Evet |
| User Content → Other User Content | Görev, tarihli anı notu | App Functionality | Evet |
| User Content → Customer Support | Bildirim açıklaması ve e-posta destek talepleri | App Functionality | Evet |

## Ek değerlendirmeler

- Kaynakta Analytics, reklam SDK'sı veya reklam amaçlı takip entegrasyonu yok. “Tracking” kavramını partnerle izinli konum paylaşımıyla karıştırmayın; Apple'ın tanımını esas alın.
- Firebase/Google hizmet günlükleri, IP/diagnostics saklama ve sağlayıcıların fiili kullanımlarını ayrıca inceleyin. Beyanı yalnızca bu tabloya bakarak kesinleştirmeyin.
- Yerel önizleme verisi cihazda kalır; harita istekleri ilgili sağlayıcılara bağlantı bilgisi iletir.
- `app.json` UserDefaults için `CA92.1` gerekçesini ve takip yapılmadığını bildirir. Diğer SDK'ların required-reason API manifestleri nihai native paket üzerinde ayrıca kontrol edilmelidir; App Privacy formu manifestin yerine geçmez.
- Apple'ın şifreleme anketi ile `ITSAppUsesNonExemptEncryption=false` değerinin nihai uygulamadaki standart TLS/şifreleme kullanımıyla uyumunu doğrulayın. Özel şifreleme eklenirse yeniden değerlendirin.

Kaynaklar: [Apple App Privacy](https://developer.apple.com/app-store/app-privacy-details/), [Expo privacy manifest](https://docs.expo.dev/guides/apple-privacy/).
