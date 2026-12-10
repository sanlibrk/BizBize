# Biz Bize · iPhone Firebase Spark yayın günlüğü

**Son doğrulanan durum, 10 Aralık 2026 18.58 TSİ:** Apple, **BizBize Hasbihal 0.1.0 (5)** başvurusunu inceleme sırasına aldı (Waiting for Review). Eski 0.1.0 (2) başvurusu çekildi. 5 için Apple onayı sonrasında otomatik yayın seçili. Bu tarihte onay ve Türkiye App Store’da indirilebilirlik doğrulanmadı.

## 0.1.1 (7): Yerel aday ve canlı bildirim kanıtı

**0.1.1 (7)** kaynağı doğrulanmış sürüm adayıdır. Sohbet yazma alanı ve Anılar klavye davranışı düzeltildi. Atanan görevlerde alıcı tamamlar/reddeder; gönderen geri çeker. Ortak görev ayrı iki onayla kapanır; tamamlanan görev tercihen tek bir tarihli anıya dönüştürülebilir. Partner mesajı uzun basma menüsünden bildirilebilir, sağa kaydırmayla aynı çifte ait bir mesajı alıntılayarak yanıtlanabilir. Alıntıda mesajın kendisi yinelenmez.

**Bildirim sunucusu ve Expo bağlantısı doğrulandı. iPhone’a teslim doğrulanmadı.** Taze sentetik olay Worker tarafından yaklaşık 20 saniyede alındı; izinli test cihazı bulunmadığı için gönderim yapılmadı. Expo’nun kimlikli boş isteğe HTTP 200 vermesi Expo gönderim bileti veya APNs teslim onayı değildir.

İki cihazlık Ad Hoc profil hazır, imzalı 7 arşivi henüz yok. **7 Apple’a yüklenmedi ve incelemeye gönderilmedi. 5’in mevcut başvurusu korundu.**

- 00.05 TSİ: Üretim Worker’ı taze sentetik olayı yaklaşık 20 saniye içinde aldı. Uygun/izinli test cihazı yoktu, sıfır bildirim gönderimi bekleniyordu.
- 00.10 TSİ: Expo, kimlikli boş denemeye HTTP 200 verdi. Cihaz listesi boştu; Expo gönderim bileti veya APNs teslim kaydı yoktu.
- 00.36 TSİ: Örnek gerçek mesaj, alıcı uygulamayı açınca göründü. 00.35–00.38 arasında kuyruk kaydı bulunmadı; göndericide eski sürüm kullanıldığı doğrulandı. Bu gözlem bildirim teslimi değildir.
- Son kaynak: `6a69318810fee2bebe66b7d57aeb1f0398f6ca7d`. Metro iOS Hermes çıktısı 7,3 MB; son düzeltmenin 8 hedefli geometri/jest kontrolü geçti. Önceki ayrı Firestore emülatör koşusunda dört senaryo geçti. Sonraki adımlar iOS arşivi, imza, fiziksel doğrulama ve ayrı Apple işlemleridir.

## 10 Aralık 2026: 4 numaralı paketten 5’e

| Adım | Doğrulanan sonuç |
| --- | --- |
| Paket 4 | Geliştirme hattı paket üretti; Apple teslimden sonra imza hatası bildirdi. 4 incelemeye girmedi. |
| Paket 5 | [Native Xcode dağıtım imzasıyla hazırlanan kaynak](https://github.com/sanlibrk/BizBize/commit/ab8be442ba1f9afdd260cde9de79596a1d0f520d). Apple işlemeyi tamamladı ve paket seçilebilir hâle geldi. |
| Başvuru değişimi | 2’nin otomatik yayını kapatıldı ve eski başvuru çekildi. Sürüme 5 bağlandı, otomatik yayın seçildi. Apple tek öğeli başvuruyu inceleme sırasına aldı. |
| TestFlight | Paket 5 yalnız geliştiricinin bulunduğu iç test grubuna eklendi. Davet teslimi, kurulum ve fiziksel test doğrulanmadı. |
| Dağıtım | Çin ana karası hariç 174 bölge seçili. AB için ticari olmayan geliştirici beyanı kaydedildi. Bölge ayarı mağaza yayını değildir. |
| Bildirim | Apple bildirim anahtarı Expo’ya bağlandı. Özel Cloudflare Worker bu tarihsel kesitte kapalı olarak kuruldu. Firebase–Expo canlı bağlantısı ve iPhone’a teslim doğrulanmadı. Apple inceleme notuna bildirimin etkin olmadığı yazıldı. |

### 10 Aralık doğrulama kesiti

- 70 Node tabanlı yayın ve bildirim testi geçti.
- TypeScript koşusunda 25 test geçti ve 4’ü atlandı; ayrı Firestore emülatör koşusunda 3 kural senaryosu geçti. Bunlar farklı koşulardır ve tek oran olarak toplanmaz.
- [Bildirim sunucusu kaynağı](https://github.com/sanlibrk/BizBize/blob/ios/chat-push-release-candidate/services/chat-push/cloudflare-worker-release.mjs). Tasarım, mesaj metninin ve konumun bildirim göndericisine taşınmamasını, iPhone’a genel uyarı iletilmesini hedefler; canlı teslim sonucu ayrı tutulur.
- [Güncel sınıf sunumu (PDF)](academic/BizBize_Sinif_Sunumu.pdf) · [Konuşmacı notları](academic/BIZBIZE_KONUSMACI_NOTLARI.md) · [Slayt metin kaynağı](academic/BIZBIZE_SUNUM_KAYNAGI.json)

## 0.1.1 (6): Hazırlanan arşiv

Expo 6 numaralı imzasız iOS arşivini üretti. Arşivde uygulama kimliği, 0.1.1 sürümü, 6 derleme numarası ve bildirim yapılandırma seçeneği ayrı ayrı doğrulandı. Arşiv Apple’a yüklenmedi, incelemeye gönderilmedi veya yayımlanmadı. Apple’daki 5 numaralı başvurunun durumu bu hazırlıkla değişmedi. Bildirim Worker’ı kapalı, fiziksel iPhone teslimi doğrulanmadı.

## Tarihsel kapsam: 7 Aralık 2026 ve ilk paket

Aşağıdaki bölüm, 10 Aralık’ta geri çekilen ilk başvurunun kayıtlarını korur.

| Alan | Fotoğrafsız iPhone sürümü |
| --- | --- |
| Ürün | Konum – Sohbet – Anılar; açılış Sohbet’tir. Takvim Anılar içinde isteğe bağlı açılır. |
| İçerik | İki kişilik sohbet, görevler, kısa tarihli anı notları. Bu sürüm fotoğraf yüklemez. |
| Dil | Türkçe, İngilizce ve Almanca, uygulamadan değiştirilebilir. |
| Firebase | Authentication ve Firestore. Spark planı korunur; Cloud Functions, Firebase Storage ve Cloud Vision kullanılmaz. |
| Maliyet | Faturalandırma açılmadı. Spark kotaları aşıldığında hizmet kotaya takılabilir; uygulama ücretli kapasite satın almaz. |
| Gizlilik | İzinli son konum, varsayılan olarak kapalı. Özel sohbet/not; inceleme kuyruğuna yalnız seçilen bildirim iletilir. |

### İlk pakette doğrulananlar

- [Sürüm adayı](https://github.com/sanlibrk/BizBize/tree/ios/firebase-spark-notes) ve [doğrulanan kurallar](https://github.com/sanlibrk/BizBize/blob/e0e42200ecf87b272479e011e0505dc9710d246b/firebase/firestore.spark.rules). Firestore, ücretsiz planda Avrupa bölgesinde özel olarak açıldı; emulator testinden geçen erişim kuralları yayımlandı.
- Yerel testlerde Türkçe/İngilizce, takvim ve geçerli tarihler, davet biçimi ve yerel Firestore erişim kontrolleri doğrulandı. Boş takvim varsayılan olarak görünmez; kullanıcı tarih seçer.
- Canlı Firebase duman testinde üç sentetik hesap e-posta ile doğrulandı. İki hesap davetle eşleştirildi, sohbet ve notu okuyabildi. Üçüncü hesap erişemedi; partner, not sahibinin içeriğini değiştiremedi. Konum izin verilmeden yazılamadı; kapatılınca son kayıt silindi ve önceki paylaşım oturumu tekrar yazamadı.
- Canlı test hesabında şifre sıfırlama e-postası alındı, yeni şifreyle giriş yapıldı; silinen test hesabıyla sonraki giriş reddedildi. Geçici test hesapları ve kullanıcıya görünen test içeriği kaldırıldı.
- Üç dilin metin anahtarları ve değişkenleri otomatik testten geçti. iOS JavaScript paketi yerel olarak üretildi. İmzalı 0.1.0 (2) paketi yüklendi, App Privacy tamamlandı ve App Store Connect inceleme kuyruğuna aldı. [Güncel yayın kontrolü](https://github.com/sanlibrk/BizBize/blob/ios/firebase-spark-notes/docs/RELEASE_CHECKLIST.md)

[Kullanım ve kota yaklaşımı](https://github.com/sanlibrk/BizBize/blob/ios/firebase-spark-notes/docs/FIREBASE_SPARK.md) · [Firebase Spark fiyatlandırma kuralları](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans)

### İlk Apple gönderimi ve ders dosyaları

- App Store sürümü **BizBize Hasbihal 0.1.0 (2)**, [derlenen kaynak `104543f`](https://github.com/sanlibrk/BizBize/commit/104543f4b1488a21ef0f5a9e7128f846a6ea757c). 7 Aralık 2026 tarihinde **Waiting for Review** görülerek gönderim doğrulandı. Onay ve mağazada yayın ayrı aşamalardır; yayın manuel olarak ayarlandı.
- [iPhone 17 Pro simülatör çekimleri](https://github.com/sanlibrk/BizBize/actions/runs/47771051566) üç dil için 1206 × 2622 boyutunda ayrı JPG üretti. Bunlar gerçek uygulama arayüzü ve sentetik önizleme verileridir; fiziksel iPhone kabul testi değildir.
- [Ayrıntılı yayın kaydı](https://github.com/sanlibrk/BizBize/blob/ios/firebase-spark-notes/docs/RELEASE_PROGRESS_2026-12-07.md) · [Güncel akademik rapor](academic/BIZBIZE_AKADEMIK_RAPOR.md) · [Güncel sınıf sunumu](academic/BizBize_Sinif_Sunumu.pdf)
