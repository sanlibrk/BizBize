# Biz Bize · Spark iOS test rehberi

Bu belge testleri çalıştırma ve sonucu değerlendirme rehberidir; geçmiş oturumların başarı raporu değildir. Güncel App Store adayı `EXPO_PUBLIC_FIREBASE_PRODUCT=spark-notes` profilidir.

## Statik kontroller ve yerel testler

Node.js 22.18 veya üzeri kullanın.

```bash
npm ci
npm run lint
npm run typecheck
npm test
npm run test:release
npm run ios:check
```

`ios:check` gerçek Firebase istemci alanlarını, Spark seçimini, emülatörün kapalı olmasını, Apple bundle ID ve EAS proje kimliğini değerlerini yazdırmadan denetler. Gerekli alanlar eksikse kontrolün kalması beklenir; örnek değerleri gerçekmiş gibi geçirmeyin.

- `tests/domain.test.ts`, `tests/daily-memories.test.ts` ve `tests/i18n.test.ts`, saf iş kurallarını, tarihli notları/takvimi ve dil kapsamını sınar.
- `test:release`, yer tutucu veya emülatör üretim ayarlarını reddetmeyi, davet girdisini ve temel içerik filtre kararlarını denetler. Fotoğraf filtresi testleri depoda kalan eski sürüme aittir; Spark fotoğraf kullanmaz.
- `tests/firebase.test.ts` eski Functions/Storage entegrasyonudur. `tests/spark-rules.test.ts` güncel Spark Firestore kurallarını sınar. Emülatör adresi verilmezse bu testler **atlanır**. Tek başına `npm test` sonucunu Firebase entegrasyonu geçti diye yorumlamayın.

## Spark Firestore kuralları

Java 21+ ve Firestore emülatörü gerekir. `firebase.spark.json`, Firestore için `127.0.0.1:8185` kullanır; eski Firebase yapılandırmasındaki 8085 portundan ayrıdır. Cloud sistem servisini emülatör için durdurmayın. GitHub `validate.yml` iş akışında bu Spark kural testi ayrıca çalıştırılır.

```bash
npx firebase emulators:exec --config firebase.spark.json --project demo-biz-spark --only firestore "node --import tsx --test tests/spark-rules.test.ts"
```

Mevcut Spark kural testinin kapsamı:

- Doğrulanmış iki hesapla davet yenileme ve eşleşme; doğrulanmamış/üçüncü hesabın erişim reddi.
- Rıza olmadan konum yazamama; paylaşımı kapatırken son konumu silme ve eski paylaşım sürümünü reddetme.
- Özel notların okunması, üçüncü kişi erişimi ve başkasının notunu değiştirme/silme reddi.
- Bildirilen metnin kaynak notla eşleşmesi ve bildirimin istemciden okunamaması.
- Engelleme ile ortak erişimin kapanması; kapalı alandaki kendi notunu ve özel profilini silebilme.

Bu test, gerçek `sparkCall('deleteAccount')` istemci dallarını, Auth parola sıfırlamayı, canlı e-posta teslimini, yeniden eşleşmede engellemenin iki yönünü veya fiziksel iPhone GPS davranışını çalıştırmaz. Bunlara ilişkin önceki canlı sonuçları ayrıca kayıt altına alın; kural testinden çıkarım yapmayın.

## Paketleme

```bash
npm run export:web
npm run export:ios
```

iOS export yalnızca JavaScript/varlık paketidir. Native prebuild dosyalarının üretilmesi de imzalı App Store derlemesi değildir. İmzalı pakette uygulama ve SDK gizlilik manifestleri, üç dilin `InfoPlist.strings` dosyaları ve gereksiz fotoğraf/kamera/mikrofon izinlerinin bulunmaması ayrıca incelenir. [Yayın kontrol listesi](docs/RELEASE_CHECKLIST.md).

## Canlı servis ve kullanıcı akışları

| Senaryo | Başarı ölçütü |
|---|---|
| Yerel önizleme | Hesapsız açılır; kişiler/konumlar örnek olarak işaretlidir |
| Kayıt ve parola sıfırlama | Gerçek Auth e-postası ulaşır; işlem bağlantısı çalışır |
| Eşleşme | A ve B aynı alanı açar; üçüncü hesap erişemez; ilk ekran Sohbet'tir |
| Mesaj/görev | Diğer oturumda görünür; görev tamamlanır |
| Anılar | Tarihli metin notu eklenir/düzenlenir/silinir; takvim isteğe bağlıdır |
| Konum | İzin verilmeden paylaşılmaz; durdurma son sunucu kaydını kaldırır |
| Hata akışları | Ağ/kota hatasında gönderilmemiş metin korunur; başarı uydurulmaz |
| Güvenlik | Bildirim `sparkReports` kuyruğuna düşer; yetkili operatör görür; engelleme yeniden eşleşmeyi önler |
| Hesap silme | Doğrulanmamış, eşleşmemiş ve eşleşmiş hesaplar ayrı denenir; Auth ve kendi kayıtları temizlenir |
| Diller ve erişilebilirlik | Türkçe/İngilizce/Almanca etiketler, büyük yazı ve ekran okuyucu akışı kontrol edilir |

Fiziksel iPhone testi 2026-12-07 kullanıcı tercihiyle bu gönderim için atlanır. Gerçek GPS, kilit ekranında arka plan çalışması, pil/ağ koşulları ve iOS izin akışları bu nedenle doğrulanmış sayılmaz. İleride cihaz testi yapılacaksa [IPHONE_TEST.md](IPHONE_TEST.md) kullanılır. Sonuçları [DEVICE_TEST_RESULTS.md](DEVICE_TEST_RESULTS.md) içinde geçti/kaldı/atlandı/çalıştırılmadı olarak ayırın; kişisel veri veya kimlik bilgisi eklemeyin.

## Korunan eski Firebase sürümü

`firebase/functions`, Storage kuralları, eski `firebase.json` ve `tests/firebase.test.ts` depoda korunur. Eski entegrasyon suite'i Functions derlemesi, Auth/Firestore/Storage/Functions emülatörleri gerektirir ve Spark yayın doğrulaması yerine geçmez. Spark hazırlığı için bu servisleri üretime dağıtmayın veya Blaze'e yükseltmeyin.

[README'ye dön](README.md)
