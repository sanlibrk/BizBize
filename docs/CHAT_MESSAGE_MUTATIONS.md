# Sohbet mesajı işlemleri

Mesaja basılı tutunca **Kopyala**, **Mesajı düzenle**, **Benden sil** ve **Herkesten sil** bağlama göre görünür. Kopyala yalnız boş olmayan gerçek metni panoya yazar; hiçbir zaman panoyu okumaz veya ağa bir şey göndermez. Fotoğraf, ses, sticker, tek sefer görüntülenen içerik ve silinmiş yer tutucular kopyalanmaz.

- **Düzenle:** Aktif ve doğrulanmış eşleşmede gönderici kendi düz metnini ilk 15 dakika düzenler. Sohbette “Düzenlendi” görünür. Firestore istemci saatini değil yazma anındaki request.time ile orijinal server_created_at (bazı eski iletilerde push_queued_at) değerini karşılaştırır. Güvenilir saati olmayan eski mesajlar düzenlenmez.
- **Herkesten sil:** Aynı 15 dakikalık pencere ve çift üyelik kuralı geçerli, yalnız gönderen kullanabilir. Kayıt “Bu mesaj silindi” yer tutucusuna dönüşür; orijinal metin, medya baytları, sticker kimliği, alıntı bağlantısı ve güncelleme bilgisi kaldırılır. Yerel olarak alınmış kopyalar, ekran görüntüleri, önceden yapılmış özel moderasyon raporları ve teslim edilmiş bildirimler geri çekilemez. Tek seferlik fotoğraflar, ayrı özel medya kaydı atomik biçimde silinmeden bu işlemle kaldırılamaz. Bir iletinin önceden gönderilmiş yanıtları silinmez; alıntısı silindi olarak görünür.
- **Benden sil:** İleti o cihazdaki hesap ve eşleşme kapsamında görünmez. Partnerin veya kullanıcının başka bir cihazı etkilenmez; ağda değişiklik yapmaz. Veri silme değildir; sohbetin asıl kaydı kalır. Önceden cihaz dışına aktarılmış veya ekranda görülmüş kopyaları etkilemez. En çok 5.000 kimlik yerel olarak saklanır. Eşleşme ve hesaplar arasında liste taşınmaz.
- Kalıcı hesap silme için mevcut kayıt temizliği korunur; burada tanımlanan sohbet işlemlerinden bağımsızdır.

## Yayın sırası

EXPO_PUBLIC_FIREBASE_CHAT_MUTATIONS=1 yeni oluşturulan metin/medya iletilerine sunucu gönderim saatini ekler ve işlemleri açar. Varsayılan kapalıdır. Etkin istemciyi dağıtmadan önce yeni kuralları ve silinen mesajı bildirim kuyruğundan atlayan relayı doğrulayın ve uygun sırayla dağıtın; yoksa eski kurallar yeni alanı reddeder. Eski istemciler yeni alanı yazmadan göndermeye devam eder. Gerçek cihazda uzun basma, pano ve klavye zinciri ayrıca doğrulanmalıdır.
