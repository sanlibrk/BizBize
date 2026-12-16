# BizBize Hasbihal • iOS 0.1.2 (9)

**Durum:** Yayın adayı. Bu belge, App Store'a gönderim veya yayın onayı değildir.

- Eşleşme ekranında davet oluşturma ve partnerin kodunu girme seçenekleri, bekleyen davetin varken de kullanılabilir.
- Yanlış, süresi dolmuş, kullanılmış veya kendi kodun eşleşme başlatmaz. İki kişi de davet oluşturduysa geçerli kodu girenin daveti yalnızca eşleşme başarılı olduğunda kapanır.
- Mesajı sağa kaydırınca alıntılı yanıt alanı ve klavye açılır. Basılı tutma menüsü korunur.
- iPhone'a ek olarak iPad hedefi etkin. iPad'de dört ekran yönü yapılandırıldı; gerçek cihaz doğrulaması ayrı bir adımdır.

## Doğrulama

- 41 birim testi ve 70 yayın kontrolü geçti. Normal koşuda emülatör isteyen testler ayrı tutuldu.
- İzole Firestore emülatöründe iki ayrı davet, geçersiz davetin mevcut kodu bozmaması, doğru davet sahibinin eşleşmesi ve üçüncü hesabın özel sohbete erişememesi doğrulandı.
- [Derlenen kaynak kaydı](https://github.com/sanlibrk/BizBize/commit/7a677a374f017d01b1e239603157e39b1124b108)
