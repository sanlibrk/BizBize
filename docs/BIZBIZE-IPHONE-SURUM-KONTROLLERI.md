# BizBize iPhone kabul kontrolü

Kod: `deb70affc3508db7b55d8e20647a9ce055e34df3`. Bu arşiv profili dışında uygulama kaynakları `8bdd61a` ile aynı. [iPhone test derlemesi](https://expo.dev/accounts/sanli_brk/projects/biz-bize/builds/b918a5d3-5f62-4c70-a8e4-ec5be082667e). Derleme App Store Connect’e gönderilmez. Bu belge bir test planıdır, geçer sonuç iddiası değildir.

## Cihazda sırayla doğrulanacaklar

- [ ] **Kurulum ve eşleşme:** Mevcut uygulamayı silmeden üzerine kur. Sohbetler ve eşleşme korunsun. Eşleşmiş kullanıcı sohbeti açabilsin; yeni hesap eşleşme kodunu oluşturup görebilsin ve karşı tarafın kodunu girebilsin. Ağ yavaşsa ilk karede Rex, Teddy ve kalpler görünsün; bağlantı düzelince animasyon ek bekleme dayatmasın.
- [ ] **Klavye:** Yazı kutusuna dokununca iOS klavyesi tek seferde açılır; sistem hareketiyle birlikte kutu anında yukarı çıkar, metin görünür kalır. Hafif aşağı kaydırınca klavye ve kutu birlikte iner. Tutamaç, boş sütun veya ek şerit görünmez. Yazdıktan, fotoğraf seçtikten ve sticker panelinden geri döndükten sonra yeniden dene. Anılar’daki yazı alanını da dene.
- [ ] **Sticker paneli:** Klavye yüksekliğinde açılır; dokununca hızlı açılır, aşağı kaydırınca hızlı kapanır ve yukarı genişletilebilir. Izgara kaydırması paneli yanlışlıkla kapatmaz. Tüm 333 hazır sticker uygun kategorilerden bulunabilir; arama, karakter, duygu ve son kullanılanlar çalışır. Kişisel sticker ayrı kalır. Hazır ve kişisel sticker karşı hesaba gerçekten ulaşır.
- [ ] **Sohbet başlığı ve teslim bilgisi:** Partnerin avatarı, adı ve izin varsa çevrimiçi/son görülme aynı başlıkta. Bir büyüteç ve aktif rozetli tek görev simgesi; görev ayrıntısı ayrı ekranda. Tek tik gönderildi, gri çift tik teslim, mavi çift tik okundu. Mesaj yoksa mikrofon, yazınca Gönder; yazıyor bilgisi varsa küçük baloncuk.
- [ ] **Profil ve Konum:** İki hesaptan ad ve fotoğraf ekle/değiştir; bunu karşı cihazın Sohbet, Konum, görev ve Anılar yüzeylerinde kontrol et. Yerel takma ad yalnız görünen adı değiştirir; diğer cihaza gitmez. Fotoğraf aynı kalır. Sağ nişangâh kişinin kendi konumuna, Partner konumu düğmesi partnerin son paylaştığı konuma odaklanır. Paylaşım izni isteğe bağlıdır, eski konum eski olarak gösterilir.
- [ ] **Kamera ve fotoğraf:** Kapatma düğmesi saat ve Dynamic Island’ın altında, tek dokunuşla erişilebilir. İzin varsa son fotoğraflar ayrı düğme olmadan şeritte görünür; izin verilmezse kamera ve sistem fotoğraf seçicisi çalışır. Sohbet, Profil, Anılar ve sticker oluşturma aynı seçme/düzenleme deneyimini kullanır; bağlama göre Gönder/Kaydet/Oluştur. Gönderilen normal fotoğraf balonda görünür ve dokununca açılır.
- [ ] **Ses:** Sohbet ve Anılar’da kaydet, durdur, gönder/kaydetmeden önce dalga ve süreyle dinle, sil veya devam et; alıcı oynatabilsin. Mikrofon izni reddedildiğinde anlaşılır geri dönüş olsun.
- [ ] **Ayarlar ve arka plan:** Menü sade, her satır ilgili ekranı açar. Tema ve arka plan örneği seçmeden önce görünür. Noktalı defter görünümü yok; yerel fotoğraf duvar kâğıdı karşı tarafa gönderilmez.
- [ ] **Bildirim:** Mesaj bildirimleri açılır/kapanır. Sistem, Sessiz ve özgün ses seçenekleri görünür; özel ses dinlenebilir ve kilitli telefonda gelen gerçek mesajla doğrulanır. Önizleme varsayılan kapalıyken genel bildirim, açılınca yalnız kısa düz metin görünür (iOS önizleme izni açıkken). Fotoğraf, sticker, ses ve silinmiş mesaj içeriği gösterilmez. İki gerçek cihaz ile test; yalnız yetkili eşleşmede pilot.
- [ ] **Görev ve Anılar:** Partnerime özel ve iki onaylı ortak görev, aktif rozet ve Anılar’a tek sefer dönüştürme. Takvim, fotoğraflı ve sesli anı. Çalışanı koru; yeni şerit ekleme.

## Şu anki kanıt

- 111 yerel TypeScript testi geçti, 22 emülatör testi bu koşumda atlandı.
- 76 bildirim/ses/relay testi ve ayrı koşumda 6 Firestore emülatör testi geçti.
- Klavye ve sticker panelini yavaşlatan son özel animasyon değişikliği geri alındı. Bunlar gerçek iPhone’da ölçülmüş akıcılık sonucu değildir.
- Firebase ve bildirim sunucusu güncellendi; önizleme yalnız doğrulanmış pilot eşleşmeye sınırlandı. İki gerçek iPhone’da uçtan uca test yapılmadan mağaza onayı yok.
