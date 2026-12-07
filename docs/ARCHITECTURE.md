# Uygulama mimarisi · Firebase Spark iPhone sürümü

Bu belge `ios/firebase-spark-notes` dalındaki fotoğrafsız yayın yolunu anlatır. Üretimde `EXPO_PUBLIC_FIREBASE_PRODUCT=spark-notes` seçilir. Bu yol Firebase Authentication ve Cloud Firestore kullanır; Cloud Functions, Storage, Cloud Vision ve ücretli Blaze planı gerektirmez. Kaynaktaki önceki fotoğraflı Firebase uygulaması ayrı bir yoldur.

## İstemci ve servisler

Expo Router rotaları `src/app/`, ekranlar `src/screens/`, tarihli anılar `src/features/daily-memories/` altındadır. `src/store.tsx` oturum, önizleme ve ortak veriyi yönetir. `src/lib/api.ts`, Spark seçildiğinde işlemleri `src/lib/sparkNotes.ts` uygulamasına yönlendirir.

`src/lib/firebase.ts` bağlantı biçimini belirler:

- `preview`: Gerçek Firebase istemci alanları yoksa yerel örnek dünya.
- `emulator`: `EXPO_PUBLIC_FIREBASE_USE_EMULATORS=1` ile yerel servisler.
- `cloud`: API anahtarı, Auth alan adı, proje kimliği ve Web uygulama kimliğiyle Firebase bağlantısı. Spark yolunda Storage kovası aranmaz.

```mermaid
flowchart LR
  UI["Expo Router / ekranlar"] --> Store["Uygulama durumu"]
  Store --> Auth["Firebase Authentication"]
  Store --> API["Spark Firestore istemcisi"]
  GPS["Expo Location / TaskManager"] --> API
  API --> Rules["Firestore güvenlik kuralları"]
  Rules --> DB["Cloud Firestore"]
  DB --> Feed["Firestore dinleyicileri"]
  Feed --> Store
```

Native Auth oturumu SecureStore üzerinden cihazın Keychain deposuna yazılır; web oturumu tarayıcı yerel kalıcılığını kullanır. Uygulama dili ve konum görevinin bağlamı AsyncStorage'da saklanır. Önizleme örnek veriyi gerçek hesaplardan ayrı tutar.

## Spark veri modeli

| Yol | İşlev |
|---|---|
| `sparkUsers/{uid}` | Kullanıcının son eşleşme kimliği |
| `sparkPairs/{pid}` | Üyeler, `pending` / `active` / `closed` durumu ve davet süresi |
| `sparkPairs/{pid}/messages/{id}` | Metin veya görev ve tamamlanma zamanı |
| `sparkPairs/{pid}/notes/{id}` | Yazarı, gün bilgisi ve tarihli anı metni |
| `sparkPairs/{pid}/consents/{uid}` | Konum paylaşımı rızası ve paylaşım sürümü |
| `sparkPairs/{pid}/locations/{uid}` | Kullanıcının son konumu, doğruluk ve ölçüm zamanı |
| `sparkReports/{id}` | Bildiren hesap, eşleşme, neden, açıklama ve varsa bildirilen metnin kopyası |
| `sparkBlocks/{uid}/accounts/{other}` | Yeniden eşleşmeyi engelleyen hesap ilişkisi |

Davet kodu cihazda 6 rastgele bayttan üretilen 12 onaltılık karakterdir; eşleşme belge kimliği olarak saklanır. Geçerlilik en fazla 24 saattir. Davet yenileme eski bekleyen eşleşmeyi kapatır. Katılım transaction içinde tek üyeli bekleyen eşleşmeyi iki üyeli aktif eşleşmeye dönüştürür.

## Yetkilendirme ve işlemler

Spark, doğrudan Firestore istemci yazımları kullanır. `firebase/firestore.spark.rules` doğrulanmış e-posta, üyelik, belge alanları ve işlem sonrası tutarlılığı denetler. Ortak içerik aktif eşleşmedeki iki hesaba açılır. Eşleşme kapandıktan sonra kullanıcı kendi yazdığı mesaj ve notları temizlik için okuyup silebilir. Üçüncü hesap ortak içeriğe erişemez.

Mesaj ve görevler `messages`, tarihli metin anıları `notes` altında yazılır. Görevi iki üyeden biri tamamlayabilir; anı notunu yalnızca yazarı düzenleyip silebilir. Spark anılarında fotoğraf veya harita konumu yoktur; görevle fotoğraflı anı bağlama önceki sürüme aittir.

Bildirimler istemci tarafından oluşturulabilir; istemciye okuma, güncelleme ve silme izni verilmez. Operatör erişimi proje yetkileriyle yönetilir. Engelleme eşleşmeyi kapatır; sonraki katılımda kurallar iki yöndeki engelleme kaydını kontrol eder. [Moderasyonun işletimi ve sınırları](MODERATION.md).

## Konum ve eşitleme

Konum başlangıçta kapalıdır; ön plan ve arka plan paylaşımı kullanıcı tarafından ayrı seçilir. Expo Location / TaskManager yalnızca alınan gerçek ölçümleri gönderir. Her konum yazımı aktif eşleşme, kullanıcıya ait etkin rıza ve aynı paylaşım sürümü gerektirir. Durdurma işlemi rızayı kapatır ve son konumu aynı batch içinde siler; önceki sürümün callback'i yeniden paylaşım açamaz.

Son ölçüm tek belgede tutulur; konum geçmişi yazılmaz. iOS, pil ve ağ koşulları güncelleme sıklığını belirler. Spark kuralları eski zamanlı ölçümün daha yeni kaydı ezmesini ayrıca engellemez; güncellik gösterimi kaydedilmiş ölçüm zamanını kullanır.

Firestore dinleyicileri son 120 mesajı ve son 200 tarihli notu getirir; eski içeriğe sayfalama yoktur. Kota hatası istemcide iki dakikalık normal yazma aralığı uygular; paylaşımı kapatma, eşleşmeyi kapatma ve hesap silme bu yerel aralığa takılmaz. Gerçek kota sınırını sağlayıcı uygular.

## Erişimi kapatma ve silme

Eşleşmeyi bitirme, çiftin durumunu `closed` yapar ve işlemi başlatanın konum/rıza belgelerini kaldırır. Ortak alan uygulamada iki kişi için kapanır; bu işlem tüm mesaj ve notları topluca silmez. Partnerin geride kalan kayıtları ve güvenlik kayıtları ayrı yönetilir.

Hesap silme yakın zamanda giriş gerektirir. Varsa son eşleşme kapatılır, kullanıcının bu eşleşmedeki kendi mesaj/notları ve konum/rıza kayıtları silinir; ardından `sparkUsers` belgesi ve Auth hesabı kaldırılır. Doğrulanmamış veya henüz eşleşmemiş hesaplar için ortak veri bulunması şart değildir. `sparkReports`, `sparkBlocks` ve partnerin içerikleri bu istemci işlemiyle silinmez. Spark yolunda sunucu temizlik işi veya otomatik yeniden deneme kuyruğu yoktur; hata durumunda işlem yeniden denenmeli ya da destek kullanılmalıdır.

## Saklanan önceki Firebase kaynakları

`firebase/functions/`, Storage kuralları ve `src/lib/api.ts` içindeki Functions/Storage yolu, önceki fotoğraflı sürüm için korunur. `users`, `couples`, `reports` ve `blocks` bu önceki veri modeline aittir. Spark kural dosyası eski yetkili okuma yollarını korur; bu kayıtları silmez veya yeni modele taşımaz.

Yayın için `firebase.spark.json` ve Spark istemci seçimi kullanılır. Önceki Functions/Storage/Vision kurulumunu Spark dağıtımı gibi değerlendirmeyin. Teknik görev ve yerel depolama anahtarlarındaki `yanyana` adı mevcut verileri korumak için değişmeden durur.

[Firebase Spark kurulumu](FIREBASE_SPARK.md) · [README](../README.md)
