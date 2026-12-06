# Biz Bize Android · doğrulama matrisi

Doğrulanan: Dart analizi temiz; Flutter 8/8; Flutter istemcisi → gerçek yerel Fastify/PostgreSQL ve test SMTP akışı 1/1. İki sentetik hesapla doğrulama, eşleşme, mesaj, görevle bağlı fotoğraf, bildirim, anı silme, şifre sıfırlama ve tekrar giriş, hesap silme ve ortak erişim iptali geçti. ARM64 Android hedefi için Flutter kod ve varlık derlemesi tamamlandı. Bu backend kontrolü Linux Flutter test çalıştırıcısında yapıldı, fiziksel Android testi değildir.

| Alan | Otomasyon / manuel doğrulama |
| --- | --- |
| E-posta kaydı, giriş, doğrulama, yeniden kod, şifre yenileme / değiştirme | Flutter native başlık ve güvenli anahtar birim testleri; yerel Android/SMTP kayıt ve doğrulama senaryosu; gerçek SMTP üretim değil |
| Davet oluşturma, kopyalama, tek kullanımlık eşleşme; iptal | Yerel backend sentetik iki kullanıcı senaryosu; iOS ile çapraz cihazda gerçek hesapsız, sentetik prova önerilir |
| Mesaj, görev, tamamlama, görevi fotoğraflı anıya bağlama | Flutter önizleme widget testi; ayrı kullanıcıyla backend okuma |
| Albüm ve harita işaretleri, moderasyon durumu, kendi anısını silme | Flutter önizleme widget testi; yerel JPEG aktarımı; üretim moderasyon servisi gerekir |
| Bildirme, partner engelleme, eşleşmeyi bitirme, şifreyle hesap silme | API sözleşmesi; üretimde gerçek veri kullanılmadan ikinci Android/iOS cihazıyla ayrıca erişim iptali testi |
| Konum: reddet, yalnız ön plan, arka plan onay + bildirim, durdur, eski ölçüm | Zaman dönüşümü testi; Android 13+ gerçek cihazda ekran kilidi, bildirim izni, yaklaşık konum ve üretici pil ayarı ayrıca test edilmeli |
| Android fotoğraf seçici | Yerel JPEG/PNG normalize testi; gerçek telefonda JPEG, PNG, HEIC, Android Photo Picker, süreç sonlanması ve izin geri alma ayrı test edilmeli |
| Erişilebilirlik | Türkçe etiketler ve standard Flutter bileşenleri; fiziksel TalkBack, %200 yazı ve küçük ekran incelemesi yayın öncesi |
| Play | Mağaza hesabı, sahibinin imzası, içerik ve veri formu; fiziksel GPS ve canlı HTTPS doğrulaması yapılmadan yayın hazır kabul edilmemeli |

Ürün davranışları ve yasal metinler referans uygulamaya dayanır. Örnek üç fotoğraf, referansta kullanılan aynı Unsplash fotoğraflarının çevrim dışı kopyalarıdır. [Unsplash kullanım koşulları](https://unsplash.com/license). Bir uygulama mağazasına yüklenmedi ve mevcut iOS sürümüne dokunulmadı.

Sunucu ve test posta kutusu yerelde çalışırken, Linux istemci sözleşmesini yeniden denemek için: `flutter test qa/host_contract_test.dart --dart-define=BIZBIZE_SERVERLESS=false`. Standart `flutter test` ağ gerektirmez.
