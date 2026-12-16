# Kişisel sticker oluşturma

iOS/iPadOS sohbet ekranının sticker panelinde, özel fotoğraf işlevi açıkken ve aktif iki taraflı eşleşme varken **Sticker oluştur** düğmesi çıkar. Fotoğraf seç, sistem düzenleyicisinde kırp, uygulama önizlemesinde kontrol et ve cihazına kaydet. Galeri kaydı kendi başına ağ isteği veya paylaşım yapmaz. Panelde sticker’a dokunmak onu yalnızca bu sohbet için gönderir. Uzun dokunuş, cihazdaki koleksiyondan kaldırma istemini açar; gönderilmiş eski iletileri silmez.

- Kişisel katalog, hesap ve eşleşme anahtarlı, işletim sistemi yedeklemelerine girmeyen uygulama önbelleğindedir. Sadece o cihazda bulunur, en çok 40 öğe tutar; işletim sistemi alan açarken silebilir. Eşleşmeler arasında görüntü veya katalog taşınmaz.
- Bu sürüm, kare kırpılmış ve en çok 448 px olan görselleri JPEG olarak saklar. Şeffaf arka plan veya yapay zekâ ile kişi ayırma iddiası yoktur. Eski uygulama sürümü bunu bir fotoğraf olarak görür.
- Paylaşılan görsel mevcut özel fotoğraf boru hattından geçer. Yeniden kodlanır, EXIF ve diğer metadata çıkarılır, boyut/sıkıştırma sınırları uygulanır. Genel bir medya deposu veya herkese açık paket yoktur.
- Firestore yeni mesaj işaretini, aktif ve halen birbirine bağlı iki üye, kare fotoğraf, medya türü ve boyut koşullarıyla doğrular. Başka hesap ve eski eşleşme özel sticker'ı okuyamaz.
- Dağıtım öncesi: hedef sürüme uygun Firestore kuralları ve iki gerçek cihazda oluşturma, gönderme, eski sürüm ve ayrılma davranışı kontrol edilmeli. Bu yama canlı ortamda uygulanmadı.

## Kişisel kategoriler

Kaydetmeden önce hazır kategorilerden birini seçebilir veya Kategorisiz bırakabilirsin. Tümü, Son kullanılanlar ve diğer örtüşmeyen kategori sekmeleri arasında geçiş yapabilirsin. Gönderim tamamlandıktan sonra çıkartma Son kullanılanlar’a eklenir. Daha sonra kartı basılı tutup kategorisini değiştir veya cihazdan kaldır. Daha önce yerelde kaydedilmiş çıkartmalar ilk açılışta Kategorisiz altında da görünür; dosyaları taşınmaz veya yeniden yüklenmez. Kategori ve son kullanım bilgisi aynı yerel hesap–eşleşme kapsamında saklanır, partnerine gönderilmez; fotoğraflar bu alana yazılmaz.

Kaydetme ve kategori değiştirme ekranındaki **Yeni kategori** ile en fazla 32 karakterlik, benzersiz bir ad yazılabilir. Hazır kategorilerin yanı sıra bu kişisel kategoriler de yatay sekmelerde görünür; **Tümü** ve **Son kullanılanlar** ilk sırada kalır. Kategori adı ve seçimi sadece kendi cihazında, o hesap ve eşleşme için saklanır. Kategori adı görsel mesajın parçası olarak paylaşılmaz.
