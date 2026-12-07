# İçerik güvenliği ve bildirim işletimi · Spark iOS

Bu belge `EXPO_PUBLIC_FIREBASE_PRODUCT=spark-notes` yayın adayını anlatır. Bu profilde Cloud Functions, Storage, fotoğraf yükleme ve Cloud Vision kullanılmaz. Depoda kalan eski Functions moderasyonu Spark bildirim kuyruğunu işletmez.

## Uygulanan kontroller

- Yeni hesap akışında kullanım koşullarını kabul etme kontrolü vardır.
- Mesaj, görev ve anı notları gönderilirken istemcide temel metin filtresi çalışır (`src/lib/sparkNotes.ts`). Bu, sunucu filtresi değildir; doğrudan Firestore isteğiyle aşılabilir ve dil, bağlam veya kaçınma yöntemlerinin tamamını yakalayamaz. Firestore kuralları üyelik, veri biçimi ve uzunluk sınırlarını denetler.
- İçerik veya hesap `sparkReports` koleksiyonuna bildirilir. Mesaj/not bildirimi, ilgili kaydın metnini, gerekçeyi, ek açıklamayı ve kimlikleri içerir; koordinat kopyalanmaz. Kurallar bildirilen metnin kaynak kayıtla eşleşmesini denetler.
- Bildirimler uygulama istemcilerince okunamaz, güncellenemez veya silinemez. Yalnızca yetkili proje operatörleri yönetici erişimiyle inceleyebilir. Kaynakta Spark bildirimi için günlük hız sınırı, otomatik bildirim e-postası, durum alanı veya otomatik silme süresi yoktur.
- `blockPartner`, ortak alanı `closed` durumuna getirir, engelleyen kullanıcının son konumunu/rızasını kaldırır ve `sparkBlocks/{uid}/accounts/{other}` kaydı oluşturur. Kurallar iki yöndeki engelleme kaydını kontrol ederek yeniden eşleşmeyi engeller. Engelleme tüm ortak içeriği fiziksel olarak silmez.

## Yayından önce netleştirilecek işletim

| Alan | Doğrulanacak bilgi |
|---|---|
| Bildirim sorumlusu | Kullanıcı 2026-12-07 tarihinde sorumluluğu kendisinin üstleneceğini doğruladı; depodaki geliştirici adı Burak Şanlı. `sparkReports` inceleme erişimi ayrıca doğrulanacak. |
| Destek | Burak Şanlı; `sanlibrk13@gmail.com` adresi kullanıcı tarafından 2026-12-07 tarihinde doğrulandı. |
| İnceleme sıklığı | Kullanıcı her gün `sparkReports` kuyruğunu kontrol etmeyi ve 24 saat içinde yanıt hedefini doğruladı. Yedek kişi henüz belirtilmedi. |
| Müdahale | İçeriğin kaldırılması, hesabın devre dışı bırakılması ve oturum iptali için yetki ve süreç |
| Saklama | Bildirim/engelleme kayıtları ile özel işlem kayıtlarının saklama ve silme kuralı |
| Canlı deneme | Kontrollü bildirim oluşturma, Console'da görme, engelleme ve erişim kapatma sonucu |

Sorumlu, günlük kuyruk kontrolü ve 24 saatlik yanıt hedefi kullanıcı tarafından 2026-12-07 tarihinde doğrulandı. Bu işletim hedefinin fiili gerçekleşmesi henüz ölçülmedi. Otomatik bildirim yoktur; sorumlu kuyruğu kendisi açıp kontrol eder. Yedek kişi ve kayıt saklama kararı henüz belirtilmedi.

## Operatör adımları

1. Doğru Firebase projesinde kısıtlı yetkili hesabınızla Firestore Console'u açın; `sparkReports` koleksiyonunu inceleyin. Uygulama bu kuyruğu otomatik olarak e-posta veya başka bir kanala iletmez.
2. Kaydın `reporter_id`, `pair_id`, `kind`, `content_id`, `reason`, `details`, `reported_content` ve `created_at` alanlarıyla bildirimi değerlendirin. Gerekli kanıtı yalnızca yetkili özel ortamda tutun; metinleri, koordinatları veya kimlikleri GitHub issue/CI loglarına kopyalamayın.
3. Gerekli içerik/hesap işlemini yetkili Console'da tamamlayın. Auth hesabını devre dışı bırakmak, var olan oturumları iptal etmek veya Firestore erişimini kapatmak ayrı adımlardır; sonucun gerçekten uygulandığını doğrulayın.
4. İnceleme ve kararı özel işlem kaydına yazın. Spark raporlarında kaynakta `status`, `resolved_at` veya `expires_at` alanı tanımlı değildir; otomatik kapanma/silme gerçekleştiğini varsaymayın. Saklama kararına göre operatör temizliği ayrıca yapılır.

`firebase/functions/moderation.mjs`, eski `reports` koleksiyonunu kullanır ve **Spark için kullanılmaz**. Spark planını korumak için eski Functions/Vision dağıtımını veya ücretli TTL özelliğini bu yayın hazırlığı adına etkinleştirmeyin.

Otomatik filtre ve bildirim düğmesi tek başına Apple kabulü garantisi değildir. Fiili moderasyon işletimi ve destek erişimi App Review öncesinde doğrulanır.

Kaynak: [Apple kullanıcı içeriği kuralı 1.2](https://developer.apple.com/app-store/review/guidelines/#user-generated-content).
