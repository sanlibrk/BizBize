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

Spark profilinin kendi kodunda video kaydı, ödeme, sağlık verisi, kişi rehberi veya Analytics/Crashlytics entegrasyonu yoktur. Depoda eski fotoğraflı kodun bulunması bu özelliklerin Spark sürümünde sunulduğu anlamına gelmez. Son SDK paketi ve sağlayıcıların fiili davranışı farklı veri topluyorsa form buna göre güncellenir.

Bu belge App Store Connect formunun kaydedildiğini veya Apple tarafından kabul edildiğini doğrulamaz. Form kaydının tarihi, ilgili uygulama kaydı ve seçilen derleme yayın günlüğünde ayrıca kayıt altına alınır; özel hesap bilgileri GitHub'a konmaz.

## Ek değerlendirmeler

- Kaynakta Analytics, reklam SDK'sı veya reklam amaçlı takip entegrasyonu yok. “Tracking” kavramını partnerle izinli konum paylaşımıyla karıştırmayın; Apple'ın tanımını esas alın.
- Firebase/Google hizmet günlükleri, IP/diagnostics saklama ve sağlayıcıların fiili kullanımlarını ayrıca inceleyin. Beyanı yalnızca bu tabloya bakarak kesinleştirmeyin.
- Yerel önizleme verisi cihazda kalır; harita istekleri ilgili sağlayıcılara bağlantı bilgisi iletir.
- `app.json` UserDefaults için `CA92.1` gerekçesini ve takip yapılmadığını bildirir. Diğer SDK'ların required-reason API manifestleri nihai native paket üzerinde ayrıca kontrol edilmelidir; App Privacy formu manifestin yerine geçmez.
- Apple'ın şifreleme anketi ile `ITSAppUsesNonExemptEncryption=false` değerinin nihai uygulamadaki standart TLS/şifreleme kullanımıyla uyumunu doğrulayın. Özel şifreleme eklenirse yeniden değerlendirin.

Kaynaklar: [Apple App Privacy](https://developer.apple.com/app-store/app-privacy-details/), [Expo privacy manifest](https://docs.expo.dev/guides/apple-privacy/).

## Sesli mesaj özelliği etkin olan 0.1.2 (10) için

App Store Connect → App Privacy → **User Content → Audio Data**: gönderilen sesli mesajlar ve kaydedilen sesli anılar için **App Functionality**, **Data Linked to You** ve **Not Used for Tracking** (nihai paket ve sağlayıcı kullanımını doğrulayarak). Ses, gönderici kimliği ve eşleşmeye bağlı sohbet veya anı kaydında saklanır; medya reklam/analitik/izleme için kullanılmaz. İzin yalnız kayıt düğmesine ilk kez dokunulduğunda istenir. İsteğe bağlı olması, Firebase'e gönderilen sesin beyan edilmesini ortadan kaldırmaz. Bildirim yalnız yerelleştirilebilir genel “Sesli mesaj” etiketi taşır; ses içeriğini taşımaz. Kullanıcı mesajı göndermez veya anıyı kaydetmezse ses yüklenmez.

## Özel fotoğraf etkinse

App Store Connect → App Privacy → **User Content → Photos or Videos**: sohbette gönderilen ve Anılar'a eklenen fotoğraflar. Fiziksel sürüm ve hizmet yapılandırması doğrulandıktan sonra **App Functionality**, **Data Linked to You**, **Not Used for Tracking**. Yalnız seçilen/çekilen ve önizlemeden onaylanan fotoğraf gönderilir; Spark geleneğiyle Firebase Authentication/Firestore kullanılır. GPS/EXIF ve diğer JPEG ek meta alanları yerelde kaldırılır. Kamera sadece “Fotoğraf çek” işleminde istenir. Sistem galeri seçicisi kapsamlı fotoğraf taraması yapmaz. Ses/veri etiketi ayrı kalır. İsteğe bağlı medya eki, yalnız bildirilen kaydın sınırlandırılmış kopyasını yetkili güvenlik incelemesine gönderir ve hesap silmeden ayrı saklanabilir. Medya bildirimde veya harici analiz aracında kullanılmaz.

### İsteğe bağlı bildirim önizlemesi
Varsayılan bildirimin içinde mesaj metni yoktur. Hesabıyla bu cihazda açıkça etkinleştirirse, kısa düz metin parçası yalnız bildirim iletimi için Expo Push Service ve Apple APNs üzerinden gider; ses, fotoğraf, çıkartma veya konum eklenmez. Önizlemenin kilit ekranında görünmesi sistem ayarına tabidir. Bu veri, uygulama işlevselliği için kullanıcıyla ilişkili sohbet mesajı olarak zaten beyan edilen kapsama girer; nihai opt-in ve sağlayıcı açıklamalarını gerçek derleme ile doğrulayın.
