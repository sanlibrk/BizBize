# BizBize Hasbihal · 0.1.2 (11)

[Ürün sunumu (PDF)](../academic/BizBize_Sinif_Sunumu.pdf) · [Tam kaynak ve yapılandırma](https://github.com/sanlibrk/BizBize/tree/5d9adeea126d9fdde34cf944ae5435e047ac9d5a)

**17 Aralık 2026:** Apple ilk Build 11 yüklemesini geçersiz imza (ITMS-90034) nedeniyle reddetti. Aynı kaynak ve yapı numarası geçerli Apple Distribution sertifikasıyla yeniden imzalandı. Apple incelemesine henüz gönderilmedi. Mağaza metni Türkçe, İngilizce ve Almanca olarak taslağa kaydedildi. Apple onayından sonra tüm kullanıcılara otomatik yayın seçili. iPhone ve iPad için güncel yerel uygulama çekimleri henüz doğrulanmadı.

## Üç ana alan

- **Sohbet:** İki doğrulanmış hesap, doğru davet koduyla eşleşir. Sağa kaydırarak veya uzun basarak yanıtla; metni kopyala, düzenle veya uygun süre içinde herkesten sil. Fotoğraf, ses ve çıkartma yolla. Fotoğrafta kırpma, yeniden boyutlandırma, yazı, çizim ve çıkartma. Mesaj araması yüklü geçmişle sınırlıdır. Yıldızlama kalıcılığı değiştirmez.
- **Konum:** Varsayılan olarak kapalı. İzinle yalnız uygulama kullanılırken veya arka planda konum paylaşımı. Rex/Teddy işaretleri ve eski konum bilgisi; paylaşımı durdurma seçeneği.
- **Anı Köşesi:** Tarih, not, fotoğraf ve kısa ses kaydı aynı kartta. Takvimden geçmiş günlere dön. Ortak görevi iki kişi onaylayabilir ve tamamlandığında bir anıya dönüştürebilir.

## Çıkartmalar, profil ve ayarlar

333 özgün Rex ve Teddy çıkartması: romantik, yazılı, komik tepkiler, trip ve barışma dahil. Duygu ve karakter filtreleri, yazı/tarifle arama ve son kullanılanlar. Fotoğrafı düzenleyerek kişisel çıkartma oluştur; mevcut bir kategori seç veya yenisini aç. Kişisel çıkartmalar yerleşik koleksiyonla karışmaz.

Profil fotoğrafı veya Rex/Teddy; 11 hazır sohbet arka planı ve cihazda kalan özel galeri arka planı; açık/koyu/sistem görünümü, sekiz dil seçeneği, yedi özgün bildirim sesi ve isteğe bağlı mesaj önizlemesi. Canlı bildirim ve önizleme dağıtımı ayrıca doğrulanmalıdır.

## Kanıt ve sınırlar

- [Tam sürümün Expo arşivi](https://expo.dev/accounts/sanli_brk/projects/biz-bize/builds/de59c18e-3ea0-4f28-a551-f8a48c8c1d9a) doğrulandı ve aynı arşivden imzalı IPA hazırlandı. Hedef iPhone/iPad; alt sınır iOS/iPadOS 16.4. Apple çipli Mac kullanılabilirliği doğrulanmadı; Intel macOS hedeflenmiyor.
- Firebase emülatöründe yeni hesap, davet, doğru/yanlış kod, başka kullanıcı erişimi ve aynı hesapla ikinci oturum kontrol edildi. Bu bir son sürüm fiziksel iPhone testi veya canlı sunucu kanıtı değildir. Son kaynakta TypeScript, lint ve kaynak testleri koşuldu.
- Tek görünümlük fotoğraf bu adayda kapalı. Üretim bildirim ve gizlilik kontrolleri, güncel mağaza çekimi ve Apple işleme/inceleme durumu ayrı adımlardır.
- [Görsel çekim çalışması (GitHub Actions)](https://github.com/sanlibrk/BizBize/actions/runs/49931553311). Çekim dalı örnek veri kullanır ve imzalı kaynak değildir.
