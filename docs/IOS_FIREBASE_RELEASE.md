# Biz Bize · Firebase iPhone yayın adayı

Bu çalışma dalı, arşivdeki Firebase uygulamasını temel alır. Varsayılan PostgreSQL hattı ve Firebase arşivi değiştirilmez. App Store için hedeflenen ilk sürüm ücretsizdir.

## Ürün akışı

- Doğrulanmış iki hesap eşleştiğinde uygulama önce Sohbet'i açar. Albüm ve Harita ayrı sekmeler olarak kalır. Haritada izinli partner konumu ile fotoğraflı anı işaretleri birbirinden ayrı gösterilir.
- Davet kodu paylaşılabilir veya kopyalanabilir. Bekleyen eşleşme için açık durum ve yenileme düğmesi vardır; yeni kod eskisini iptal etmeden önce kullanıcı uyarılır.
- Türkçe ve İngilizce arasında uygulama içinden seçim yapılabilir. Uygulama içi seçim kalıcıdır; iOS sistem izin metinlerinin dili işletim sistemi dil ayarına bağlıdır.
- Konum paylaşımı kullanıcı başlatmadıkça açılmaz. Haritada anıya yer eklemek, konum paylaşımını açmaz.
- Yerel önizleme örnek veriyi açıkça işaretler; gerçek çift veya canlı Firebase başarısı gibi sunulmaz.

## Yayın kapıları

1. Doğru Firebase projesi ve proje erişimi ayrı doğrulanır. Arşivdeki demo proje kimliği veya örnek yapılandırma canlı bağlantı sayılmaz.
2. Firebase Auth, Firestore, Storage ve callable Functions hazırlanır; yetkilendirme kuralları ve indeksler hedef projede doğrulanır. Blaze faturalandırmasını proje sahibi yönetir. Fotoğraf moderasyonu için Cloud Vision ve insan inceleme süreci doğrulanmadan yayınlanmaz.
3. İki kontrollü test hesabıyla e-posta doğrulama, davet/katılım, sohbet, fotoğraf, izinli konum, paylaşımı durdurma, bildirme/engelleme ve hesap silme test edilir.
4. Apple App Store kaydı, uygulama kimliği, imza, destek ve gizlilik sayfaları, inceleme erişimi ve iki dilin mağaza metinleri hazırlandıktan sonra imzalı paket bağlanır. Yerel test, imzalı derleme, Apple başvurusu, Apple onayı ve gerçek mağaza erişimi birbirinden ayrıdır.

[Firebase kurulumu](FIREBASE_SETUP.md) · [Moderasyon](MODERATION.md) · [Dil seçimi](APP_LANGUAGES.md)
