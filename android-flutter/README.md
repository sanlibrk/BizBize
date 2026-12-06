# Biz Bize · Flutter Android

Bu klasör, Biz Bize’nin **ayrı Android istemcisidir**. Expo/iOS uygulamasının veya sunucunun kaynak kodunda değişiklik yapmaz. Referans: [BizBize main 6317090](https://github.com/sanlibrk/BizBize/commit/631709099c27cff8faec5e9660293619899c8353). Eski Firebase dalına bağlanmaz; aktif Fastify/PostgreSQL HTTP API’sini kullanır.

## Kurulum ve önizleme

Doğrulamada Flutter 3.50.2 (Dart 3.14.2), Android SDK 36 ve JDK 21 kullanıldı. Android 7.0 ve sonrası (API 24).
```bash
flutter pub get
flutter analyze
flutter test
flutter run
```
Sunucu verilmezse **Örnek dünyayı keşfet** ile kurmaca, yerel önizleme açılır. Gerçek hesap özellikleri bu derlemede kapalıdır. Önizleme verileri gerçek hesaba aktarılmaz. Örnek fotoğraflar derlemeye dahil; çevrim içi harita zemini kapatılabilir.

## Gerçek hesapla kullanım

Apple/Expo sürümünün kullandığı **aynı** Fastify/PostgreSQL dağıtımının herkese açık HTTPS API kök adresini Android derlemesine ver. Böylece aynı sunucudaki hesaplar ve eşleşmeler ortak kalır. Bu URL gizli anahtar değildir. Sunucuya veya özel alanlara erişim için yeni izin açma; veritabanı, SMTP ve yönetim anahtarlarını uygulamaya koyma.

```bash
flutter run --dart-define=BIZBIZE_API_URL=https://api.ornek.invalid \
  --dart-define=BIZBIZE_SERVERLESS=true
```

Örnek adresi gerçek URL ile değiştir. Sunucusuz profilde 15 saniye ön plan eşitleme ve 3 MiB fotoğraf sınırı uygulanır. Bağımsız dağıtım için `BIZBIZE_SERVERLESS=false` (3 saniye, 5 MiB). Gerçek mağaza derlemesi HTTPS gerektirir; yerel HTTP yalnızca geliştirici derlemesinde Android emülatör adresine veya loopback’e izinlidir. Yayında gerçek cihaz + HTTPS + doğrulama e-postası ayrıca denenmelidir.

## Yerel, sentetik uçtan uca test

Güncel BizBize sunucusunu test PostgreSQL veritabanı ve yerel Mailpit ile başlat. [Referans sunucu kurulumunda](https://github.com/sanlibrk/BizBize/blob/631709099c27cff8faec5e9660293619899c8353/docs/BACKEND_SETUP.md) API 3001 ve Mailpit HTTP 8025 kullanılıyor. Test ortamında farklı bağlantı noktaları seçebilirsin. Üretim hesabı veya gerçek kişisel veri kullanma. Android emülatöründe:

```bash
flutter test integration_test/live_api_test.dart -d emulator-5554 \
  --dart-define=BIZBIZE_API_URL=http://10.0.2.2:3001 \
  --dart-define=BIZBIZE_TEST_MAILPIT=http://10.0.2.2:8025 \
  --dart-define=BIZBIZE_SERVERLESS=false
```

## APK / Play imzalama

Yerel önizleme için `flutter build apk --debug`; bu geliştirici imzalı bir test paketidir. Play sürümü için geliştiriciye ait yükleme anahtarını oluştur, kasa dışında paylaşma ve **yerelde** `android/key.properties` (depo dışı) dosyasına `storeFile`, `storePassword`, `keyAlias`, `keyPassword` yaz. Sonra:

```bash
flutter build appbundle --release --dart-define=BIZBIZE_API_URL=https://api.ornek.invalid
```

Uygulama kimliği `com.sanlibrk.bizbize_flutter` (Expo sürümünden ayrı). İzinler, form, imza ve mağaza yüklemesi otomatik yapılmaz. Gerçek hesap dağıtımı olmadan önizleme APK’sı gerçek partnerle senkronize olmaz.

## Android farkları

- Başlangıçta canlı konum kapalı. Ön plan paylaşımı ve görünür bildirimli arka plan paylaşımı ayrı, açık seçimlerdir. Konum servisi yalnız Android izinleriyle çalışır. Telefonun zorla durdurması, uygulama sürecinin sonlanması veya pil ilkeleri güncellemeleri kesebilir. Konum bir güvenlik takip hizmeti değildir.
- Gerçek hesapta OpenStreetMap zemini ilk kullanımda kapalı. Açılırsa OSM’ye yalnız harita karolarının istendiği görüntü alanı ve ağ bilgisi gider. İşaretler, hesap anahtarı ve fotoğraflar OSM’ye gönderilmez. Yayın hacmi artarsa uygun koşullara sahip bir karo sağlayıcısı yapılandırılmalıdır.
- Android tarih ve fotoğraf seçicileri platforma özeldir. Harita Apple MapKit’le piksel düzeyinde aynı değildir. Portun arayüzü ve metinleri Expo sürümünü izler ancak Android davranışına uyarlanmıştır.
- `docs/QA.md` kapsam ve cihaz matrisi.
