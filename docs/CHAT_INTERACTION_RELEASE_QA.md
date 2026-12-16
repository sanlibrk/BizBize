# Sohbet güncellemesi: gönderim öncesi doğrulama

Bu kontrol listesi test sonucu veya mağazaya gönderim kaydı değildir. İki örnek hesap ve kişisel veri içermeyen sentetik mesaj/fotoğraf kullanılır. Yerel testten geçen özellikler için ayrıca imzalı aday ve cihaz doğrulaması gerekir.

| Akış | Geçme ölçütü |
|---|---|
| Bildirim önizlemesi, varsayılan | Yeni veya eski kurulumda tercihe açıkça izin verilmediyse yalnız genel bildirim. Fotoğraf, ses ve sticker içerikleri gösterilmez. |
| Bildirim önizlemesi, izin verildi | Kilitliyken ve uygulama arka plandayken ayrı ayrı test et; iOS “Her Zaman / Kilit Açıldığında / Asla” kararına uyulur. Geçmişte sıraya alınan bildirimlere sonradan mesaj metni eklenmez. |
| Önizleme kapatıldı veya cihaz değişti | Tercih doğrulaması başarısızsa “kaydedildi” gösterilmez. Eski cihaz kaydı, oturumu kapanan cihaz ve önceki eşleşme yeni bildirim metni alamaz. Önceden gösterilmiş bildirimler geri alınmış sayılmaz. |
| Fotoğrafı bir kez aç | Gönderen ve alıcı farklı görünüm görür; bildirim ve sohbette küçük resim yoktur. Aynı alıcı hesabıyla iki ayrı cihazdan aynı anda açıldığında yalnız bir açma başarılı olur. Normal fotoğraf davranışı değişmez. |
| Tek görünümlük fotoğrafın kapanışı | Arka plan, ekran değişimi ve çıkışta açık fotoğraf geri gelmez. Paylaş/kaydet tuşu verilmez. Ekran görüntüsü, ekran kaydı veya ikinci cihazla çekimi önleme iddiası yapılmaz. Bağlantı kaybı ve yineleme sonucu net açıklanır. |
| Mesaj düzenleme | Yalnız gönderen yalnızca kendi metin mesajını düzenler. 15 dakikanın hemen öncesi ve tam sınırı sunucu saatiyle test edilir; telefon saatini değiştirmek sınırı uzatmaz. İkinci cihaz yeni metni ve “Düzenlendi” ibaresini görür. |
| Mesaj silme | Gönderenin ilk 15 dakikada herkesten silmesi iki tarafta “Bu mesaj silindi” olarak görünür. Karşı tarafın mesajını herkesten silme, ayrılmış eşleşme ve çevrimdışı eski düzenleme girişimi reddedilir. Kullanıcı daha sonra da “Benden sil” ile mesajı yalnız kendi sohbetinden kaldırabilir. Medya erişimi ve eski bildirimlerin sınırları ayrıca incelenir. |
| Kopyala | Uzun basınca gelen ve giden gerçek metin kopyalanır; silinmiş/yalnız ek dosyası olan veya tek görünümlük fotoğrafta bu seçenek çıkmaz. |
| Uyumluluk | Eski istemci düz metin ve silinen kayıtlarla çökmez. Eski istemci bir kez açılabilen fotoğrafın asıl dosyasını alamaz. Özellik bayraklarının kapalı olduğu canlı sürüm değişmez. |

Önizleme izninin açıklaması, kısa mesaj metninin Expo ve Apple üzerinden iletildiğini kullanıcıya açıklar. Uygulamanın kendi tercihi Apple’ın kilit ekranı tercihini değiştirmez. Expo gönderim makbuzu tek başına fiziksel cihazda görünürlük kanıtı değildir.

Kaynaklar: [Apple iPhone bildirim ayarları](https://support.apple.com/guide/iphone/change-notification-settings-iph7c3d96bab/ios), [Expo bildirim biçimi ve teslimat](https://docs.expo.dev/push-notifications/sending-notifications/).

## Build 11 kabul sırası
1. Aynı adayla iPhone ve iPad temiz simülatör kurulumunda önce yerel örnek dünya; ardından ayrı test ortamında normal açılış, yeni hesap, e-posta onayı, iki kullanıcının da davet oluşturması, hatalı kodun reddi ve doğru kodla aynı iki kullanıcının eşleşmesi. Partnerin bildirimini, uygulamayı kapatıp açmayı ve ikinci oturumu ayrı kanıtla kaydet.
2. Normal metin, alıntılı yanıt, uzun basıp kopyalama, düzenle/değiştirilmiş etiketi, Benden sil (yerel), Herkesten sil (ilk 15 dakika), 333'üncü çıkartma, özel çıkartma kategorisi, ses ve fotoğrafı doğrula. Üçüncü kullanıcı aynı veriyi okuyamamalı. Okundu için görünürlük, yazıyor için yalnız sohbet, konum için açık rıza.
3. Apple çipli Mac için iPad uygulamasının App Store Connect erişim ayarını ve aynı hesapla tekrar kod girmeden mevcut sohbetin açılmasını ayrıca doğrula. Intel Mac kapsam dışı. Emülatörde iki farklı Auth oturumunun çalışması iPad veya Mac donanım testi değildir.
4. Görselleri yalnız sentetik verili doğrulanmış tam çözünürlükte iPhone ve iPad sahnelerinden oluştur. Doğrulanmamış harita veya arka plan davranışı gösterme. Mevcut kuralları, engelleme ve hesap silme, inceleme hesabı, raporlama ve erişilebilir destek kanalıyla birlikte kontrol et; mağaza gizlilik etiketlerini gerçek veri akışıyla eşleştir.
