# Gizlilik · Biz Bize (fotoğrafsız iOS sürümü)

E-posta/hesap kimliği, eşleşme ilişkisi, sohbet, görevler ve tarihli anı notları Firebase Authentication ve Cloud Firestore ile işlenir. Bu sürümde fotoğraf yükleme, reklam veya reklam takibi yoktur.

Konum başlangıçta kapalıdır. Yalnızca izin verildiğinde son ölçüm eşleştiğiniz kişiye açılır. Arka plan paylaşımı ayrı seçilir. Kapatmak son ölçümü kaldırır. Konum geçmişi tutulmaz. Harita altyapısı bağlantı bilgileri alabilir.

Mesajlar uçtan uca şifreli değildir. Uygun yetkililer bir güvenlik bildirimini inceleyebilir. Bildirilen metin, neden, ek açıklama ve ilgili kimlikler özel kuyruğa gider; konum kopyalanmaz. Engelleme yeniden eşleşmeyi önler. Eşleşmenin bitirilmesi ortak alanı iki kişi için kapatır. Hesap silme, Auth ve özel kullanıcı kaydını ve son eşleşmedeki kendi içeriklerini kaldırır. Güvenlik kayıtları ve sağlayıcı günlükleri ayrı yönetilir. [Veri erişimi, silme ve destek](SUPPORT_SPARK.md).

### Bağlantı ve güvenlik kayıtları

Firebase Authentication, kayıt ve oturum açma sırasında kötüye kullanımı önlemek ve kimlik doğrulamayı güvenli tutmak için IP adresi ve tarayıcı/istemcinin teknik bilgilerini kullanır. Firebase, kaydedilen IP adreslerini birkaç hafta sakladığını belirtir. Bunlar reklam veya reklam takibi için kullanılmaz. [Firebase gizlilik ve güvenlik açıklaması](https://firebase.google.com/support/privacy#data_processing_information).
