# BizBize • iPhone sohbet bildirimi pilotu

Yeni App Store paketi için kapalı uygulamada bildirim teslimi zorunludur. Bildirimsiz derleme yalnız geliştirme doğrulaması içindir ve Apple’a gönderilmeyecektir. Bu çalışma ücretli Firebase Cloud Functions, kredi kartı, ücretli Cloudflare özelliği, herkese açık bildirim adresi veya üretim sohbet verisi gerektirmez.

## Akış

1. Yalnız ayrı, boş bir Firebase Spark test projesine mevcut sohbet kurallarının ve indekslerinin pilot sürümü kurulur. Üretim Firebase projesi değiştirilmez. Pilot sürecinin paket ayarları, gerçek mağaza ayarlarından ve inceleme hesaplarından ayrıdır.
2. Cloudflare Workers Free üzerindeki tek, özel Durable Object, bir sunucu zaman damgasıyla yazılmış yakın tarihli mesaj olaylarını kontrol eder. Beş dakikalık Cron sadece çalışmayan alarmı başlatır. Yaklaşık 25 saniyelik tarama aralığı bir gecikme garantisi değildir. Günlük pilot tarama ve aday limitleri kalıcıdır, aşıldığında gönderim durur.
3. Spark kayıtları, iki doğrulanmış etkin hesap, aynı aktif eşleşme, çift yönlü engel, izin, oturum, tekil alıcı cihazı ve son kullanım doğrulanır. Firestore işlemi içindeki yeniden kontrol ve rezervasyon, aynı mesajı ikinci defa iletmeyi önler. Mesaj metni ağdan istenmez. Cihaza yalnız “Yeni mesajın var.” gibi sabit bir bildirim gider. Transport bileti, iOS teslim kanıtı değildir.
4. Varsayılan yapılandırma kapalıdır. Özel pilot proje adı ve pilot sırları doğrulanmadan çalışmaz. Cloudflare’da workers.dev, önizleme URL’si ve genel rotalar kapalıdır. KV/R2/ücretli araç yoktur; yalnız ücretsiz SQLite Durable Object seçilir. Mesaj, hesap ve telefon belirteci günlüklere yazılmaz.

## Canlı olmayan doğrulama

Çalıştır: `node --test tests/cloudflare-push*.test.mjs`. Yalnız yerel/sahte ağ. Pilot, gerçek bir hizmete bağlanmış ya da iPhone’a gönderim doğrulanmış sayılmaz.

## Pilot kurulmadan önce

- Sahibinin Cloudflare erişimini doğrula ve planın gerçekten Free olduğunu kontrol et. Kart veya ücret istendiğinde dur.
- Yalnız özel pilot projede, en dar Firestore belge ve Firebase Auth kullanıcı okuma kapsamıyla geçici bir pilot servis kimliği kullan. Proje sahibinin yönetici veya üretim servis kimliği kullanılmaz. Pilot sırlar repoya, sohbete, uygulama paketine veya CI çıktısına eklenmez.
- Üretimden ayrı Expo pilot projesi veya eşdeğer erişim yalıtımı kullan; Expo gönderim güvenliği etkin ve iOS APNs yetkisi imzalanmış olmalı. Geniş kapsamlı bir Expo/Google anahtarını kullanmak yerine dar kapsam verilebilen pilot kimliği seç. Gerekmeyen anahtarı iptal et.
- İki rızalı gerçek iPhone ve iki test hesabı ile gönderim test et: kapalı uygulama, arka plan, kilit ekranı, iki dil, izin kapatma, çıkış, engel, ayrılma, yinelenen mesaj. Gönderim zamanı ve iOS’ta görünme zamanını ölç. İçerik, ad ve kimlik kilit ekranında görünmemeli.
- Başarılı pilot sonrası üretim için yeniden gizlilik ve veri işleyen değerlendirmesi, kota alarmı, ticket/receipt yaşam döngüsü ve kullanıcıya bildirim ayarı doğrulanmalı. Pilotun veya var olan iPhone paketinin başarısı kendiliğinden üretim onayı değildir.

Kaynaklar: [Cloudflare alarm semantiği](https://developers.cloudflare.com/durable-objects/api/alarms/), [Cloudflare Free limitleri](https://developers.cloudflare.com/durable-objects/platform/pricing/), [Google servis kimliği OAuth](https://developers.google.com/identity/protocols/oauth2/service-account), [Expo push gönderimi](https://docs.expo.dev/push-notifications/sending-notifications/).
