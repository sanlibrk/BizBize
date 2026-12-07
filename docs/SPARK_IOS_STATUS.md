# Biz Bize · iPhone Firebase Spark yayın günlüğü

**7 Aralık 2026 · Yayın adayı; Apple’a henüz gönderilmedi**

| Alan | Fotoğrafsız iPhone sürümü |
| --- | --- |
| Ürün | Konum – Sohbet – Anılar; açılış Sohbet’tir. Takvim Anılar içinde isteğe bağlı açılır. |
| İçerik | İki kişilik sohbet, görevler, kısa tarihli anı notları. Bu sürüm fotoğraf yüklemez. |
| Dil | Türkçe, İngilizce ve Almanca, uygulamadan değiştirilebilir. |
| Firebase | Authentication ve Firestore. Spark planı korunur; Cloud Functions, Firebase Storage ve Cloud Vision kullanılmaz. |
| Maliyet | Faturalandırma açılmadı. Spark kotaları aşıldığında hizmet kotaya takılabilir; uygulama ücretli kapasite satın almaz. |
| Gizlilik | İzinli son konum, varsayılan olarak kapalı. Özel sohbet/not; inceleme kuyruğuna yalnız seçilen bildirim iletilir. |

## Doğrulananlar

- [Sürüm adayı](https://github.com/sanlibrk/BizBize/tree/ios/firebase-spark-notes) ve [doğrulanan kurallar](https://github.com/sanlibrk/BizBize/blob/e0e42200ecf87b272479e011e0505dc9710d246b/firebase/firestore.spark.rules). Firestore, ücretsiz planda Avrupa bölgesinde özel olarak açıldı; emulator testinden geçen erişim kuralları yayımlandı.
- Yerel testlerde Türkçe/İngilizce, takvim ve geçerli tarihler, davet biçimi ve yerel Firestore erişim kontrolleri doğrulandı. Boş takvim varsayılan olarak görünmez; kullanıcı tarih seçer.
- Canlı Firebase duman testinde üç sentetik hesap e-posta ile doğrulandı. İki hesap davetle eşleştirildi, sohbet ve notu okuyabildi. Üçüncü hesap erişemedi; partner, not sahibinin içeriğini değiştiremedi. Konum izin verilmeden yazılamadı; kapatılınca son kayıt silindi ve önceki paylaşım oturumu tekrar yazamadı.
- Canlı test hesabında şifre sıfırlama e-postası alındı, yeni şifreyle giriş yapıldı; silinen test hesabıyla sonraki giriş reddedildi. Geçici test hesapları ve kullanıcıya görünen test içeriği kaldırıldı.
- Üç dilin metin anahtarları ve değişkenleri otomatik testten geçti. iOS JavaScript paketi yerel olarak üretildi. İmzalı uygulama, App Store gizlilik formu ve mağaza incelemesi bekliyor. [Güncel yayın kontrolü](https://github.com/sanlibrk/BizBize/blob/ios/firebase-spark-notes/docs/RELEASE_CHECKLIST.md)

[Kullanım ve kota yaklaşımı](https://github.com/sanlibrk/BizBize/blob/ios/firebase-spark-notes/docs/FIREBASE_SPARK.md) · [Firebase Spark fiyatlandırma kuralları](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans)
