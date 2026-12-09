# iPhone 0.1.0 sonrası: mesaj bildirimleri

**Durum: hazırlık; telefona uzaktan bildirim gönderimi etkin değil.** Bu geliştirme dalı mevcut App Store gönderimini ve Firebase Spark üretimini değiştirmez. Sohbetin mevcut Firebase dinleyicisi yalnızca çalışan uygulamaya veri getirir. iOS arka plan yenilemesi veya yerel uyarı, kapalı uygulama için güvenilir çözüm değildir. Uygulamanın kendisi bir başka telefona push göndermemelidir.

## Kararlar

- Gönderici, yalnızca **sunucuda gerçekten oluşturulmuş yazıyı** ve o anki aktif, birbirini engellememiş eşleşmeyi doğrular. Görev tamamlanması, eski mesaj, önizleme veya konum haberi bildirim üretmez. Başarılı gönderimden bağımsız olarak sohbet çalışmaya devam eder.
- İzin isteği ilk açılışta değil, Ayarlar’daki isteğe bağlı bildirim seçimiyle açılır. İzin yoksa sohbet çalışır. Kilit ekranı yalnızca “Yeni mesajın var” veya seçilen dile karşılık gelen metni gösterir. Bildirimde mesaj, gönderen adı, kullanıcı veya ilişki kimliği, konum ve anı içeriği yoktur. Bildirime dokununca doğrulanmış, hâlâ eşleşmiş oturum Sohbet’e döner; diğer durumda normal güvenli başlangıç akışı çalışır.
- Token yalnız alıcının yetkili kaydına bağlıdır; partner tarafından okunamaz. Çıkış, eşleşmeyi bitirme, engel ve hesap silme gönderimi durdurur. Yenileme/izin iptali ve iOS token rotasyonu test edilir. Daha önce işletim sistemine teslim edilmiş genel bir bildirimin geri çağrılması garanti edilemez.
- Expo gönderim uç noktası yalnız güvenilir, ayrı süreçten kullanılır. Expo push güvenliği açık olmalıdır. EAS/APNs ve Expo gönderim kimlik bilgileri yalnız yetkili gizli depoda kalır; inceleme hesabı veya mevcut üretim sırları denemelerde kullanılmaz.
- Firebase Spark değişmez. [Firebase Cloud Functions dağıtımı](https://firebase.google.com/docs/functions/get-started#deploy_functions_to_a_production_environment) Blaze gerektirir. [APNs](https://developer.apple.com/documentation/usernotifications/setting-up-a-remote-notification-server) ve [Expo Push Service](https://docs.expo.dev/push-notifications/sending-notifications/) tek başlarına Firestore değişikliğini izleyen bir süreç değildir. Ayrı, zaten mevcut ve ilave maliyetsiz bir sunucu doğrulanmadan gerçek push açılmaz. UI’da çalışmayan bir bildirim düğmesi gösterilmez.

## Mevcut, test edilebilir katman

`services/chat-push/sender.mjs`, güvenilir okuyucu ve sağlayıcı arasında karar verir: gerçek belgeye bakar; kısa bir zaman penceresi, eşleşme, blok, aktif hesap, oturum ve açık izin koşullarını denetler; alıcıya göre gruplayan oran sınırı ve tekrar önleme için atomik rezervasyon ister; ardından sabit, üç dilli ve içeriksiz bildirim üretir. `services/chat-push/expo-transport.mjs`, kodlanmış sabit Expo HTTPS uç noktasına gider ve geçerli bir Expo bileti gelene kadar teslim alınmış saymaz. Testler sahte Firebase ve sağlayıcıyla çalışır: `node --test tests/chat-push.test.mjs`. Bilet telefonun bildirim aldığını göstermez; makbuz takibi ayrıca gereklidir.

### Üretime geçiş kapıları

1. **Güvenilir adaptör ve çalışma ortamı:** Sağlayıcıya giden işlem herkese açık API olmamalı. Kaynak, yalnız Spark mesaj yoluna ait güvenilir create olayı veya yetkili salt-okuma gözlemcisi olmalı. Sahte istek, cihaz zamanı ve metin payload’ı kanıt sayılmaz; Firestore belge oluşturma zamanını kullan. Hatalarda kapalı davran ve ek sorgulara sabit bir ücretsiz kota bütçesi koy.
2. **Atomik rezervasyon:** Okuyucu, çift/iki hesap, iki yönlü engel ve etkin cihaz durumunu kanonik olarak döndürmeli. Revizyon bu kayıtların tamamının yokluğunu/sürümünü de bağlamalı. Rezervasyon işlemi aynı koşulları veritabanı işlemi içinde yeniden doğrulamalı. Aynı mesajı kalıcı olarak tekilleştir, alıcı başına en az 15 saniye aralık ve süreç genelinde dakikada en çok 10 bildirim uygula; limitleri aşanı bekletme, sohbet kaydını etkileme. Dış sağlayıcıya çağrı işlem dışındadır; belirsiz hatayı körlemesine tekrar gönderme. Üretimde cihaz kaydı yenileme, özel bilet makbuzları, iptal edilmiş/geçersiz token temizliği ve silme akışını bağla.
3. **iOS istemcisi:** SDK’ya uyumlu Expo Notifications, uygulamaya özel push yetkisi ve imzalı cihaz paketi gerekir. İzin, cihaz kaydı, çıkış/engelleme, yeniden girişte ve bildirime dokununca açılış yönlendirmesi uygulanıp fiziksel cihazda doğrulanmalıdır. Kapanmış uygulama, arka plan, kilit ekranı, sistem izni reddi, iki farklı hesap, blok ve kota durumları denensin.
4. **Gizlilik ve işletim:** Token/sağlayıcı/veri saklama beyanını yayımdan önce doğrula; bildirimde içerik olmadığını cihazda kontrol et. Moderasyon kuyruğundaki günlük operatör kontrolü/yanıt hedefi gerçek servis üzerinde ayrıca doğrulanmalı. Bunu push özelliği değil, yayın öncesi ayrı bir işletim kontrolü olarak ele al.

## Ayrı sohbet düzeltmesi

Gecikmeli gönderim tamamlandığında sonradan yazılan taslak artık silinmez. Hızlı çift dokunuş tek istek başlatır. Hesap/eşleşme değişince sohbet taslağı ekranda taşınmaz. Spark yazısı, gönder tuşuna basıldığı ekrandaki eşleşme artık geçerli değilse yeni eşleşmeye aktarılmaz. Bu değişiklik push altyapısından bağımsızdır. Fiziksel iPhone’da yavaş ağ ve peş peşe yazma senaryoları yeni imzalı paketle denenmelidir.
