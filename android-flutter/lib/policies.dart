const supportEmail = 'sanlibrk13@gmail.com';
const developerName = 'Burak Şanlı';
const policyVersion = '2026-11-10';
const privacyVersion = '2026-11-11';
const publicPrivacyUrl =
    'https://github.com/sanlibrk/BizBize/blob/main/docs/PRIVACY.md';
const publicSupportUrl =
    'https://github.com/sanlibrk/BizBize/blob/main/docs/SUPPORT.md';
const privacySections = [
  [
    'Hizmet ve iletişim',
    'Biz Bize, Burak Şanlı tarafından sunulan iki kişilik ortak anı ve iletişim uygulamasıdır. Gizlilik, destek ve silme talepleri: sanlibrk13@gmail.com.',
  ],
  [
    'İşlenen veriler',
    'E-posta adresi ve hesap kimliği; eşleşme üyeliği; gönderdiğin mesaj ve görevler; seçtiğin fotoğraflar, anı notları, tarih ve yer bilgileri işlenir. Konum paylaşımını açarsan son koordinat, ölçüm zamanı ve yaklaşık doğruluk partnerinle paylaşılır. Anılara eklenen konumlar anının parçasıdır.',
  ],
  [
    'Amaç ve hizmet sağlayıcılar',
    'Veriler hesap açma, eşleştirme, iletişim, anı saklama ve izin verdiğin konum paylaşımı için kullanılır. Hesaplar, ortak içerik ve fotoğraflar Biz Bize API sunucusu ve PostgreSQL veritabanında işlenir. Doğrulama ve şifre yenileme e-postaları yapılandırılmış SMTP sağlayıcısı üzerinden gönderilir. Üretimde fotoğraflar yetkili işletmeci incelemesinden geçene kadar partner albümünde yayınlanmaz. İnternet üzerinden yapılan isteklerde IP adresi ve teknik bağlantı verileri ilgili sağlayıcılara ulaşabilir. Harita sağlayıcıları ve örnek fotoğraf servisi de bağlantı bilgilerini alabilir.',
  ],
  [
    'Paylaşım ve güvenlik',
    'Ortak içerik aktif olarak eşleştiğin hesaba açılır. Yetkili hizmet işletmecisi ve altyapı sağlayıcıları hizmeti işletmek ve güvenlik taleplerini incelemek için gerekli verilere erişebilir. Mesajlar uçtan uca şifreli değildir. Uygulamada reklam veya reklam amaçlı takip SDK’sı yoktur.',
  ],
  [
    'İzinler ve kontrol',
    'Konum ve fotoğraf izinleri isteğe bağlıdır. Konum paylaşımı başlangıçta kapalıdır; arka plan paylaşımı ayrıca seçilir. Ayarlardan paylaşımı durdurabilir, cihaz ayarlarından izinlerini kaldırabilirsin. Konum iznini reddetmek mesajlaşma ve albümü kullanmanı engellemez.',
  ],
  [
    'Saklama ve silme',
    'Canlı konum geçmişi tutulmaz; son ölçüm saklanır. Paylaşımı durdurmak sunucudaki son koordinatı sıfırlar. Mesaj ve anılar eşleşme sürerken saklanır. Eşleşmeyi bitirmek iki kişinin ortak içeriğini; hesabı silmek buna ek olarak Auth hesabını ve özel kullanıcı kaydını kaldırır. Hesap ve ortak içerik silme tek veritabanı işlemi içinde yapılır; işlem tamamlanmazsa uygulama hata gösterir. Oturumlar sunucuda yedi gün geçerlidir; çıkış ve şifre yenileme ile iptal edilir. Native oturum anahtarı cihazın güvenli deposunda, web oturumu HttpOnly çerezde tutulur. Daha önce indirilmiş kopyalar geri alınamaz. Sağlayıcı günlükleri ve varsa yedeklerin saklanması etkin hizmet yapılandırmasına bağlıdır; ayrıntı için iletişime geçebilirsin.',
  ],
  [
    'Bildirimler ve engelleme',
    'Bir içerik bildirdiğinde seçtiğin gerekçe, açıklama, bildirilen mesaj veya anı notu ve ilgili hesap/içerik kimlikleri özel inceleme kuyruğuna kaydedilir. Fotoğraf ve tam koordinat bildirim kaydına kopyalanmaz. Bildirimlerin inceleme süresi 30 gündür; süresi dolan bildirimler inceleme listesinden çıkarılır ve otomatik temizlikle kaldırılır. Yetkili işletmeci eylemleri için 90 günlük denetim kaydı tutulur. Sunucusuz pilotta fiziksel temizlik günlük zamanlanır; süre sonuna ek olarak bir günlük temizlik aralığı oluşabilir. Zamanlanmış iş kesintisinde temizlik gecikebilir ve işletmeci müdahalesi gerekir. Engelleme ilişkisi yeniden eşleşmeyi önlemek için hesap kimlikleriyle tutulur; ilgili hesap silinince ilişki kaldırılır. Hesap silinince bildirimdeki hesap bağlantıları kaldırılır, varsa bildirilen metin 30 günlük süresi dolana kadar güvenlik incelemesi için tutulabilir.',
  ],
  [
    'Yerel önizleme',
    'Önizleme örnek kişiler ve sabit konumlar kullanır. Önizlemede oluşturduğun içerik cihazında saklanır; gerçek hesaba taşınmaz. Ayarlardan yerel önizleme verisini silebilirsin. Örnek fotoğraflar Unsplash ve web haritası OpenStreetMap üzerinden yüklenir.',
  ],
  [
    'Hakların ve değişiklikler',
    'Verilerine ilişkin erişim, düzeltme ve silme taleplerini destek adresine iletebilirsin. Hesabını uygulama içinden de silebilirsin. Bu metin değiştiğinde güncelleme tarihi değiştirilir.',
  ],
];
const termsSections = [
  [
    'İki kişilik kullanım',
    'Yalnızca tanıdığın ve rızası bulunan partnerinle eşleş. Davet kodunu herkese açık paylaşma. Konum paylaşımı karşı taraf üzerinde baskı kurmak veya izinsiz takip etmek için kullanılamaz.',
  ],
  [
    'İçerik kuralları',
    'Taciz, tehdit, nefret söylemi, dolandırıcılık, yasa dışı içerik, çocuk istismarı, rıza dışı mahrem görüntü ve hak ihlali yasaktır. Yalnızca paylaşma hakkın olan içerikleri yükle.',
  ],
  [
    'Bildirme ve engelleme',
    'Partnerinin mesaj veya anı ekranından ya da Ayarlar → Güvenlik ve destek bölümünden bildirim gönderebilirsin. Partneri engellemek ortak erişimi sonlandırır ve aynı hesapla yeniden eşleşmeyi önler. Destek: sanlibrk13@gmail.com.',
  ],
  [
    'Konum ve hizmet sınırları',
    'GPS ve arka plan güncellemeleri cihaz, izin, pil ve bağlantı koşullarına bağlıdır. Biz Bize acil durum veya güvenlik takip hizmeti değildir. Kesintisiz konum veya mesaj teslimi taahhüt edilmez.',
  ],
  [
    'Silme',
    'Eşleşmeyi bitirme ve hesap silme ortak içerikleri iki kişi için de kaldırır. Silmeden önce ihtiyacın olan ve saklama hakkın bulunan içeriklerin kopyasını al.',
  ],
];
