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

## Formu doldururken

Kaynak davranışına göre bu tablodaki veriler **Data Linked to You** ve **App Functionality** kapsamındadır; reklam takibi amacıyla kullanılmaz. E-posta, UID ve içerikler aynı hesap/eşleşmeyle ilişkilidir. İsteğe bağlı konum izni, konum toplamayı “toplanmıyor” olarak beyan etmek için gerekçe değildir. Kullanıcının destek için isteyerek yazdığı özel metinler ve güvenlik bildirimleri de fiili saklama/işletim biçimiyle değerlendirilir.

Spark profilinin kendi kodunda fotoğraf/video, ses kaydı, ödeme, sağlık verisi, kişi rehberi veya Analytics/Crashlytics entegrasyonu yoktur. Depoda eski fotoğraflı kodun bulunması bu özelliklerin Spark sürümünde sunulduğu anlamına gelmez. Son SDK paketi ve sağlayıcıların fiili davranışı farklı veri topluyorsa form buna göre güncellenir.

Bu belge App Store Connect formunun kaydedildiğini veya Apple tarafından kabul edildiğini doğrulamaz. Form kaydının tarihi, ilgili uygulama kaydı ve seçilen derleme yayın günlüğünde ayrıca kayıt altına alınır; özel hesap bilgileri GitHub'a konmaz.

## Ek değerlendirmeler

- Kaynakta Analytics, reklam SDK'sı veya reklam amaçlı takip entegrasyonu yok. “Tracking” kavramını partnerle izinli konum paylaşımıyla karıştırmayın; Apple'ın tanımını esas alın.
- Firebase/Google hizmet günlükleri, IP/diagnostics saklama ve sağlayıcıların fiili kullanımlarını ayrıca inceleyin. Beyanı yalnızca bu tabloya bakarak kesinleştirmeyin.
- Yerel önizleme verisi cihazda kalır; harita istekleri ilgili sağlayıcılara bağlantı bilgisi iletir.
- `app.json` UserDefaults için `CA92.1` gerekçesini ve takip yapılmadığını bildirir. Diğer SDK'ların required-reason API manifestleri nihai native paket üzerinde ayrıca kontrol edilmelidir; App Privacy formu manifestin yerine geçmez.
- Apple'ın şifreleme anketi ile `ITSAppUsesNonExemptEncryption=false` değerinin nihai uygulamadaki standart TLS/şifreleme kullanımıyla uyumunu doğrulayın. Özel şifreleme eklenirse yeniden değerlendirin.

Kaynaklar: [Apple App Privacy](https://developer.apple.com/app-store/app-privacy-details/), [Expo privacy manifest](https://docs.expo.dev/guides/apple-privacy/).
