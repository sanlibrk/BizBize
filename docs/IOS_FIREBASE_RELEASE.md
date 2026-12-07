# Biz Bize · Firebase Spark iPhone yayın adayı

Güncel yayın dalı `ios/firebase-spark-notes` dalıdır. Bu dalın Spark profili ücretsiz Firebase Authentication ve Firestore kullanır; fotoğraf, Storage, Cloud Functions ve Cloud Vision yayın kapsamı dışındadır. İlk App Store sürümü ücretsiz olarak hazırlanır. Ayrıntılı durum ve iş sırası için [yayın kontrol listesine](RELEASE_CHECKLIST.md) bakın.

## Ürün akışı

- E-posta doğrulaması ve iki hesabın eşleşmesinden sonra doğrudan Sohbet açılır. Özel mesajlar ve görevler paylaşılır; Konum ve Anılar diğer sekmelerdir.
- Anılar tarihli metin notlarıdır. Takvim yalnızca kullanıcı isteyince açılır. Fotoğraf yükleme yoktur.
- Davet kodu tek kullanımlıktır; kopyalanabilir veya paylaşılabilir. Bekleyen eşleşme durumu ve yenileme seçeneği vardır.
- Türkçe, İngilizce ve Almanca uygulama içinden seçilir ve seçim cihazda saklanır. iOS izin metinleri sistemin dil ayarını izler.
- Konum paylaşımı başlangıçta kapalıdır. Ön plan ve arka plan paylaşımı kullanıcının iznine bağlıdır. Paylaşımı durdurmak son sunucu konumunu kaldırır; konum geçmişi tutulmaz.
- Yerel önizleme örnek veriyi açıkça işaretler. Bu önizleme canlı Firebase veya gerçek iPhone testi sayılmaz.

## Yayın doğrulamaları

1. Spark planı, Firebase proje kimliği, Auth e-posta/şifre yöntemi, Firestore kuralları/indeksleri ve üretim istemci ayarları hedef hizmette doğrulanır. Örnek yapılandırma canlı erişim kanıtı değildir.
2. Kontrollü hesaplarla Auth, eşleşme, sohbet/görev, tarihli not, konumu durdurma, bildirme/engelleme ve hesap silme akışları denetlenir. Doğrulanmamış ve eşleşmemiş hesap silme ayrı senaryolardır.
3. İçerik ve destek bildirimlerini inceleyecek insan sorumlu, erişimi, çalışma sıklığı ve kayıt saklama süreci belirlenir. Spark moderasyonunun sınırları [moderasyon belgesindedir](MODERATION.md).
4. Apple bundle ID, EAS proje/üretim ortamı ve imzalama yetkisi doğrulanır; imzalı iOS paketi üretilir. Nihai paketin gizlilik manifestleri ve üç dilde konum izin metinleri incelenir.
5. App Store Connect'te üç dilin mağaza metinleri ve gerçek iOS ekran görüntüleri, App Privacy, yaş derecelendirmesi, şifreleme yanıtları, inceleme hesapları ve iletişim bilgileri tamamlanır; paket yüklenip App Review'a gönderilir.

Fiziksel iPhone testinin atlanması kullanıcının 2026-12-07 tercihidir. Bu tercih cihaz testini başarılı kılmaz; GPS, arka plan yürütme ve gerçek cihaz izin davranışı doğrulanmamış olarak kaydedilir. Statik kontroller, emülatör testleri, yerel native üretim, imzalı derleme, Apple'a yükleme, incelemeye gönderim ve Apple onayı ayrı sonuçlardır.

[Firebase Spark](FIREBASE_SPARK.md) · [Moderasyon](MODERATION.md) · [Diller](APP_LANGUAGES.md) · [İnceleme notları](APP_REVIEW_NOTES.md)
