# Sohbet sticker’ları

Mesaj alanındaki sticker simgesi klavyenin yerinde **Rex & Teddy** paketini açar. Saat sekmesinde son gönderilenler; diğer sekmelerde komik, sevgi, üzgün, tepkiler, trip/naz, günlük ve yazılı çıkartmalar bulunur. Arama Türkçe, İngilizce ve Almanca etiketleri tarar. Bir sticker’a dokunmak onu gönderir; yazı taslağını silmez.

- Varsayılan paket yalnızca Biz Bize için hazırlanan Rex ve Teddy çizimlerinden oluşur (333 özgün, 109 yazılı). Görseller uygulamayla gelir, özel depolamadan yüklenmez.
- Mesajda pakette tanımlı sabit kimlik ve eski sürümler için okunabilir bir metin karşılığı yer alır. Sticker’a normal bir mesaja olduğu gibi yanıt verilebilir.
- Son kullanılanlar, eşleşme ve hesap bazında cihazda tutulur. Örnek dünya gerçek hesap geçmişine yazmaz.
- Harici sticker’lar, gerçek kişi fotoğrafları ve ekran görüntüleri hazır pakete dahil değildir. “Çıkartma oluştur” ile kullanıcı kendi fotoğrafından çıkartma yapabilir; oluşturduğu çıkartma herkese açık katalogda görünmez, paylaşıldığında yalnızca ilgili eşleşmenin sohbetine gider.
- Canlı Firestore kuralları bu geliştirme dalıyla değişmez. Yayından önce aynı adayın kural uyumluluğu, iOS paketi ve iki kullanıcıyla gönderim akışı doğrulanmalı. Otomatik kontroller fiziksel cihaz testi değildir.

Kontrol: `npm run typecheck`, `npm run test:release` ve Firestore emülatörü etkin durumda `node --import tsx --test tests/chat-stickers.test.ts`.
