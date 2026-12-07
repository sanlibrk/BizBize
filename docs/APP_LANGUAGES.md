# Uygulama dilleri · Türkçe, İngilizce ve Almanca

- İlk açılış Türkçedir. Giriş / kayıt, e-posta doğrulama, eşleşme ve Ayarlar ekranlarında **Türkçe / English / Deutsch** seçenekleri bulunur.
- Seçim anında uygulanır; cihazda saklanır ve uygulama yeniden açıldığında geçerlidir. Hesabın, eşleşen kişinin veya başka cihazların ayarını değiştirmez.
- Arayüz, erişilebilirlik etiketleri, tarih gösterimi, bilinen işlem hataları, gizlilik ve kullanım koşulları seçilen dili kullanır. Kullanıcıların mesajları, notları ve yer adları kaydedildiği biçimde görünür; otomatik olarak çevrilmez. Örnek senaryonun içerikleri de kullanıcı içeriği gibi korunur.
- Firebase Auth, doğrulama ve parola sıfırlama isteklerinde seçilen dil kodunu alır. Firebase konsolunda kullanılan e-posta şablonlarının ve haricî işlem sayfalarının dilini canlı projede ayrıca doğrulayın. İşletim sistemi izinleri ve harita kaynağı kendi dil ayarlarını izler; uygulama içindeki seçim bunları zorla değiştirmez.
- App Store açıklaması, ekran görüntüleri ve varsa işletim sistemi izin gerekçelerinin yerelleştirmesi ayrı paketleme / mağaza adımlarıdır.

## Yayın adayı için elle doğrulama

1. Hesap olmadan giriş ekranında English ve Deutsch dillerini sırayla seçin. Giriş, kayıt, parola yenileme, koşullar ve gizlilik akışlarındaki kopyayı kontrol edin.
2. Yerel önizlemeyi açın: harita, sohbet, anı notları, takvim ve Ayarlar'da etiketleri kontrol edin. Anıya Türkçe bir özel not yazın; dili değiştirip notun birebir korunduğunu doğrulayın.
3. Uygulamayı kapatıp yeniden açın; son dil korunmalı. Canlı Firebase projesiyle ayrı iki deneme hesabında İngilizce e-posta, davet, hata iletileri ve kapalı konum paylaşımı davranışını kontrol edin.
