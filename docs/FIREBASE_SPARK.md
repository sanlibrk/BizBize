# Biz Bize · Fotoğrafsız Firebase Spark pilotu

Bu dalda ücretli faturalandırma, Cloud Functions, Firebase Storage, fotoğraf ve Cloud Vision kullanılmaz. Firebase Authentication (e-posta/şifre) ve Firestore yeterlidir. Harita isteğe bağlı son konumu gösterir; Anılar ekranı tarihli metin notlarını gösterir. Takvim yalnızca kullanıcı açınca görünür.

## Maliyet ve kota politikası

Projeyi mevcut Spark planında tutun. Google Cloud Billing hesabı veya kart bağlamayın; Blaze’e yükseltmeyin. Firebase’in ücretsiz kota sınırları geçerlidir; bu yapılandırma limit üstü ücretli kapasite satın almaz. Uygulama kota hatasında kısa süreli yazma aralığı uygular ve gönderilmemiş mesaj/notu korur. Bu davranış yerel bir uygulama önlemidir; proje çapındaki asıl kota sınırını sağlayıcı uygular. Bağlantı ve kota durumunda konumun durduğu veya içeriğin gönderildiği yalnızca onay alındıysa gösterilir.

Okuma maliyeti için ortak sohbet son 120 mesajla, not akışı son 200 notla sınırlıdır. Daha eski verilere sayfalama bu pilotun kapsamı dışındadır. Sunucu resmi dağıtımından önce doğrulanmış iki test hesabı ve üçüncü bir bağımsız hesabın yetkileri ayrı sınanır. Moderasyon kuyruğunu izlemek için bir sorumlu belirlenir. Bildirim veya engelleme işlemleri içeriklerin herkesçe okunmasını sağlamaz.

## Teknik doğrulama

- Mevcut legacy koleksiyonları silmeyin. Yeni dizinler: `sparkUsers`, `sparkPairs`, `sparkReports` ve `sparkBlocks`. Kural dosyası eski okuma yollarını korur.
- Yerel kural testi: `npx firebase emulators:exec --config firebase.spark.json --project demo-biz-spark --only firestore "node --import tsx --test tests/spark-rules.test.ts"`.
- Uygulama: `EXPO_PUBLIC_FIREBASE_PRODUCT=spark-notes`. Firebase’in gerçek Web uygulaması değerleri dağıtım ortamında tanımlanır; özel hesap anahtarları asla istemciye konmaz. Storage kovası aranmaz.
- Canlı dağıtımdan ve App Review’dan önce yayın kontrolünde belirtilen canlı Auth, eşleşme, sohbet, not, konumu durdurma, bildirme/engelleme ve hesap silme akışları tamamlanır. Kaynakta test bulundurmak canlı dağıtım veya App Store onayı değildir.

Kaynak: [Firebase fiyatlandırma planları](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans) ve [Firestore kotaları](https://firebase.google.com/docs/firestore/quotas).
