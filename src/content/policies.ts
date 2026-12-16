export const SUPPORT_EMAIL = 'sanlibrk13@gmail.com';
export const DEVELOPER_NAME = 'Burak Şanlı';
export const POLICY_VERSION = '2026-12-16';
export const PUBLIC_PRIVACY_URL = 'https://github.com/sanlibrk/BizBize/blob/ios/firebase-spark-notes/docs/PRIVACY_SPARK.md';
export const PUBLIC_SUPPORT_URL = 'https://github.com/sanlibrk/BizBize/blob/ios/firebase-spark-notes/docs/SUPPORT_SPARK.md';
export const privacySections = [
  ['Hizmet ve iletişim', 'Biz Bize, Burak Şanlı tarafından sunulan iki kişilik ortak anı ve iletişim uygulamasıdır. Gizlilik, destek ve silme talepleri: sanlibrk13@gmail.com.'],
  ['İşlenen veriler', 'E-posta ve hesap kimliği, eşleşme üyeliği, mesajlar, görevler ve tarihli anı notları işlenir. Paylaşımı açarsan son koordinat, ölçüm zamanı ve yaklaşık doğruluk yalnızca partnerinle paylaşılır.'],
  ['Amaç ve hizmet sağlayıcılar', 'Veriler hesap açma, eşleştirme, sohbet, anı notları ve izinli konum paylaşımı için kullanılır. Firebase Authentication ve Cloud Firestore, kimlik doğrulamayı ve veri saklamayı sağlar. Firebase ve harita sağlayıcıları, süreç için IP adresi ve teknik bağlantı verisi alabilir.'],
  ['Paylaşım ve güvenlik', 'Ortak içerik aktif olarak eşleştiğin hesaba açılır. Yetkili hizmet işletmecisi ve altyapı sağlayıcıları hizmeti işletmek ve güvenlik taleplerini incelemek için gerekli verilere erişebilir. Mesajlar uçtan uca şifreli değildir. Uygulamada reklam veya reklam amaçlı takip SDK’sı yoktur.'],
  ['İzinler ve kontrol', 'Konum paylaşımı başlangıçta kapalıdır. Arka plan paylaşımı ayrı bir tercihtir. Ayarlardan paylaşımı durdurabilir, cihaz ayarlarından izni kaldırabilirsin. Konum izni olmadan sohbeti ve anı notlarını kullanabilirsin.'],
  ['Sesli mesaj', 'Mikrofon izni yalnız sesli mesaj veya sesli anı kaydetmek istediğinde istenir. Göndermediğin veya kaydetmediğin ses yüklenmez. Ses, sohbet mesajı ya da tarihli anıyla birlikte saklanır. Aktif eşleşmedeki partnerin dinleyebilir. Eşleşme kapanınca partner erişimi sona erer. Kendi kayıtların hesap silme ve yeniden eşleşme temizliğinde kaldırılır.'],
  ['Fotoğraf', 'Fotoğraf yalnızca seçip onayladığında gönderilir veya anıya kaydedilir. Konum ve diğer fotoğraf üst verileri çıkarılır. Kamera izni sadece fotoğraf çekmeyi seçtiğinde istenir. Eşleşme kapanınca partner yeni erişim sağlayamaz. Bildirilen fotoğraf veya ses yalnızca bildirimde açıkça paylaşırsan yetkili inceleme ekibine iletilir.'],
  ['Saklama ve silme', 'Konum geçmişi tutulmaz. Paylaşımı kapatmak son konumu siler. Eşleşme bittiğinde ortak alan erişime kapanır. Hesap silme, hesabı, kullanıcı kaydını ve kullanıcının son eşleşmedeki kendi mesaj ve notlarını kaldırır. Güvenlik bildirimleri, engelleme kayıtları ve sağlayıcı günlükleri ayrı yönetilir. Silme veya erişim talepleri için destekle iletişime geçebilirsin.'],
  ['Bildirimler ve engelleme', 'Bildirim gerekçesi, açıklama, ilgili hesap ve içerik kimlikleri ve varsa bildirilen metin özel inceleme kuyruğuna alınır. Konum bildirim kaydına kopyalanmaz. Engelleme kaydı yeniden eşleşmeyi önler. Güvenlik kaydıyla ilgili talepler için destekle iletişime geçebilirsin.'],
  ['Yerel önizleme', 'Önizleme gerçek hesaba veya partnere bağlanmaz; örnek kişiler ve konumlar kullanır. Yazdığın örnek notlar ekran oturumunda kalır ve canlı hesaba aktarılmaz. Önizleme konum izni istemez.'],
  ['Hakların ve değişiklikler', 'Verilerine ilişkin erişim, düzeltme ve silme taleplerini destek adresine iletebilirsin. Hesabını uygulama içinden de silebilirsin. Bu metin değiştiğinde güncelleme tarihi değiştirilir.'],
] as const;
export const termsSections = [
  ['İki kişilik kullanım', 'Yalnızca tanıdığın ve rızası bulunan partnerinle eşleş. Davet kodunu herkese açık paylaşma. Konum paylaşımı karşı taraf üzerinde baskı kurmak veya izinsiz takip etmek için kullanılamaz.'],
  ['İçerik kuralları', 'Taciz, tehdit, nefret söylemi, dolandırıcılık, yasa dışı içerik, çocuk istismarı, rıza dışı mahrem görüntü ve hak ihlali yasaktır. Yalnızca paylaşma hakkın olan içerikleri yükle.'],
  ['Bildirme ve engelleme', 'Partnerinin mesaj veya anı ekranından ya da Ayarlar → Güvenlik ve destek bölümünden bildirim gönderebilirsin. Partneri engellemek ortak erişimi sonlandırır ve aynı hesapla yeniden eşleşmeyi önler. Destek: sanlibrk13@gmail.com.'],
  ['Konum ve hizmet sınırları', 'GPS ve arka plan güncellemeleri cihaz, izin, pil ve bağlantı koşullarına bağlıdır. Biz Bize acil durum veya güvenlik takip hizmeti değildir. Kesintisiz konum veya mesaj teslimi taahhüt edilmez.'],
  ['Silme', 'Eşleşmeyi bitirmek ortak alana erişimi iki kişi için de kapatır. Hesap silme, kendi hesabın ve içeriklerinin silinmesini başlatır.'],
] as const;
