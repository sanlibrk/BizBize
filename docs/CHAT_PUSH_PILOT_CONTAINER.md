# BizBize mesaj bildirimi: ayrı test kabı

Bu Dockerfile yalnız atılabilir, ayrı bir Firebase Spark **test** projesi içindir. Üretim ve App Store başvurusu bu kapsama girmez. Hizmet gelen HTTP isteği dinlemez. Bu dal ne Northflank'a ne başka bir barındırma sağlayıcısına dağıtılmıştır.

## Maliyet ve güvenlik sınırı

- Hazırda erişilebilir, kesintisiz açık, mevcut Docker çalıştırabilen ve ek harcama çıkarmayan bir Linux/Windows bilgisayarı kullan. Node 22 tabanlı tek örnek, yaklaşık başlangıç noktası olarak 256 MiB bellek ve 0,25 vCPU; gerçek kullanım ve ağ kota tüketimi ayrıca gözlenir. Public/private port, HTTP sağlık kontrolü, ölçekleme, depolama diski, CDN, veritabanı eki veya sabit giden IP yoktur. İşletim sisteminde gelen port açma. Google (Firebase Auth/Firestore) ve Expo Push HTTPS çıkışı yeterli; Docker derlemesinde npm ve resmi Node imajı erişimi gerekir.
- [Northflank'ın güncel Sandbox fiyat sayfası](https://northflank.com/pricing) her zaman açık ve ücretsiz katman gösterse de geçerli bir ödeme yöntemi şart koşuyor. [Dokümantasyon](https://northflank.com/docs/v1/application/getting-started/build-and-deploy-your-code) bağlantısız işçi konteynerini teknik olarak desteklese de bu bütçe koşulunda Northflank kullanılmaz. Kart ekleme, ücretli ağ geçidi veya BYOC kullanılmaz.
- [Cloudflare Workers](https://www.cloudflare.com/products/workers/) kartsız bir aday olarak incelenebilir. Bu Docker imajı normal Workers Free planına yüklenmez. Ücretsiz zamanlama ve GCP/Firestore REST imzalama, bütçe ve veritabanı işlemleri için ayrı bir adaptör gerekir; bu dokümanda uygulanmış veya onaylanmış değildir. Yeni servis hesabı açılmadı.
- Test Firebase projesi `biz-bize-push-pilot-xxxx` biçiminde, 4–10 harf/rakam ekli, ayrı Spark projesi olmalı. Ad sınırı ve kimlik dosyası eşleşmesi üretimin yanlışlıkla seçilmesini engeller. Google service account dosyası Git'e, yapı katmanına, Docker imajına, log'a veya komut satırına girmez; yalnız test projesine ait, dar kapsamlı Firestore okuma/yazma ve Firebase Auth hesap bilgisi okuma yetkisiyle çalışma anında salt okunur dosyadan ulaşılır. Expo erişim anahtarı ayrı onaylı test Expo projesine bağlı olmalı; APNs iOS pilot yetkisi de o proje için doğrulanmalı. Gerçek veya inceleme hesabı ve üretim verisi kullanılmaz.
- Üretim için kimlik ve veri güvenliği kararı ayrıca alınır. Bu deney günlük kota ve kısa mesaj zaman penceresiyle sınırlıdır; konteyneri durdurmak bildirimleri durdurur, sohbeti etkilemez. İşçinin duruşunda garanti edilmiş bildirim teslimatı yoktur.

## Yerel çevrimdışı güvenlik testi

```sh
docker build -f deploy/chat-push-pilot/Dockerfile -t bizbize-push-pilot:local .
docker run --rm --network none bizbize-push-pilot:local
```

İkinci komut servis kimliği ve etkinleştirme olmadığından kod 1 ile, sır içermeyen tek hata satırından sonra çıkmalıdır. İmajın port yayımlamadığını ve kullanıcı olarak `node` kullandığını doğrula. Aşağıdaki çalışma adımı hiçbir platformda otomatik CI tarafından koşturulmaz.

## Yetkiler ve test projesi hazır olduktan sonra ayrı çalışma

Önce test projesinde bu daldaki Spark kuralları ve indeksler doğrulanır; ayrı test projesi haricinde deploy yapılmaz. Mount edilen dosyada sadece test Firebase hesabı bulunur. Dosya salt okunur ve yalnız yetkili host hesabı ile konteynerdeki `node` kullanıcısı (UID 1000) tarafından okunabilir olmalıdır; aksi hâlde süreç güvenli olarak başlamaz. IAM rolleri yalnız test projesinde Firestore ve Auth kapsamıyla sınırlandırılır; örneğin `roles/datastore.user` ve `roles/firebaseauth.viewer` yeterlilik için ayrı doğrulanır. `pilot.env` yereldir ve depoya eklenmez:

```dotenv
BIZBIZE_RUN_PRIVATE_PUSH_RELAY=true
BIZBIZE_PUSH_FIREBASE_PROJECT=biz-bize-push-pilot-xxxx
BIZBIZE_PUSH_EXPO_ACCESS_TOKEN=<yalnız test projesinin gizli gönderim anahtarı>
```

```sh
docker run --rm --name bizbize-push-pilot --read-only --cap-drop ALL \
  --security-opt no-new-privileges:true --memory 256m --cpus 0.25 \
  --env-file /yerel/gizli/pilot.env \
  --mount type=bind,src=/yerel/gizli/firebase-pilot.json,dst=/run/secrets/firebase-pilot.json,readonly \
  bizbize-push-pilot:local
```

Yönetilen sağlayıcı için aynı sınırlar: tek örnek, sıfır yayınlanan port, sıfır addon, salt okunur özel dosya ve özel çalışma zamanı değişkeni. Ücretli/limit aşımı onayı veya kart istenirse dur. Önce boş test projesi, ardından gerçek olmayan iki hesap ve iki imzalı iPhone ile mesaj teslimi, kilit ekranı, oturum kapama ve engelleme denenir. Testi bitirirken konteyneri durdur ve test kimliklerinin ayak izini kaldır. Bildirim projesi gerçek App Store gönderimiyle karıştırılmaz.
