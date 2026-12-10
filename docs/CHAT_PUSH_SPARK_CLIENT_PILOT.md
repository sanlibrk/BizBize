# BizBize: yönetici anahtarı olmadan bildirim deneyi

**Durum:** Firebase Auth istemci kimliği, pilot kuyruk bağdaştırıcısı ve istemci yazımı test dalında hazır. Sahte ağ testleri canlı bağlantı sayılmaz. Mevcut Cloudflare dağıtımı bu kimliği kullanmıyor; pilot kapalı, iPhone teslimatı doğrulanmadı. Bu değişiklik mağaza başvurusu değildir.

## Yetki sınırı

- Yalnız ayrı ücretsiz test projesi ve sahte test verisi. Üretim proje kimliği kodca reddedilir.
- Testte sunucu için ayrı bir Firebase Auth kullanıcısı; proje sahibi, servis hesabı veya Google Cloud IAM yetkisi yok. Firebase Auth ID token'ı Firestore kurallarına tabidir. Proje ve tam UID hem istemci kimlik kodunda hem de kurallarda kontrol edilir. Geçersiz veya süresi dolmuş kimlikte gönderim kapalı kalır.
- Bildirim kuyruğunda metin yok: mesaj kimliği, eşleşme kimliği, gönderen, alıcı ve sunucu zamanı. Gönderim hakkı yalnız üye tarafından yeni ve geçerli bir metin mesajıyla aynı işlemde yazılan, eski bir mesaja tekrar eklenemeyen kayıtlara verilir. Mesaj gövdesine, anılara, konuma, hesap rehberine ve raporlara relay erişimi verilmez.
- Token sorgusu listeye açılmaz; yalnız olayın alıcısının bildirimi açık, kaydı süresi dolmamış ve eşleşmesi hâlâ etkin ise kullanılabilir. Son blok ve ayrılma durumu gönderimden önce yeniden kontrol edilir. Cihaz belirteci ve parola GitHub'a ve loglara yazılmaz. Sadece genel bir bildirim gösterilir.

## Sıradaki doğrulamalar

1. Ayrı güvenlik kuralları emülatör testinden geçip yalnız pilotta yayımlanmalı. Doğrudan yetkisiz kayıt, sahte gönderen/alıcı, aynı mesajı yeniden sıraya alma, eski olay, ayrılma, engelleme ve başka bir hesabın token'ına erişim reddedilmeli.
2. Firebase Auth bağlantısı canlı pilotta test edilmeli. Cloudflare'da yalnız pilotun gizli değerleri kullanılmalı; herkese açık Worker rotası eklenmemeli.
3. Uygun APNs imzası taşıyan iPhone pilotu ile uygulama kapalı ve ekran kilitliyken deneme bildirimi teslim alınmalı. Expo bileti tek başına teslim kanıtı değildir.
4. Üretim tasarımı ve veri güvenliği ayrıyeten gözden geçirilmeli; gerçek iPhone testi olmadan App Store gönderilmez.

Kural derlemek için: `node scripts/render-push-pilot-rules.mjs biz-bize-push-pilot-6r2k9 /tmp/bizbize.pilot.rules`. Üretim yapılandırmasının kural dosyası değişmez. Mobil istemci yalnız pilot kimliği ve `EXPO_PUBLIC_FIREBASE_PILOT_QUEUE=1` birleştiğinde kuyruğa yazar. Worker tarafında `PILOT_USE_FIREBASE_CLIENT=true` ve gizli `PILOT_FIREBASE_CLIENT` gerekir. Pilot kayıtlarını uzun süre tutmayın; üretim kurulmadan önce otomatik saklama sınırı ve sağlayıcı teslim fişleri ayrıca tamamlanmalı.

Yerel kimlik testleri: `node --test tests/cloudflare-push-auth-client.test.mjs`.
