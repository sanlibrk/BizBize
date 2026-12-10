# BizBize Hasbihal: Konuşma metni

Burak Şanlı. 20 slayt. Metin doğrudan okunabilir; başlıklar ve numaralar geçiş işaretidir. Yaklaşık 10–12 dakika, kısa ekran ve kod durakları dahil.

[Sınıf sunumu PDF](BizBize_Sinif_Sunumu.pdf) · [Okuma metni PDF](BizBize_Konusma_Metni.pdf) · [Teknik rapor PDF](BizBize_Akademik_Rapor.pdf)

## Slayt 01. BizBize Hasbihal

Merhaba hocam, ben Burak Şanlı. Bugün BizBize Hasbihal’i yalnızca ekranlar üzerinden değil, uygulamanın arkasında verdiğim kararlar üzerinden anlatacağım. İki kişi eşleştiğinde veriye kimin eriştiğini, ağ yavaşladığında arayüzün nasıl davrandığını ve uygulama kapalıyken bildirim göndermek için neden ayrı bir sunucu gerektiğini göstereceğim. Son bölümde de iPhone paketinin Apple’a kadar hangi adımlardan geçtiğini anlatacağım. Ekranlarda gerçek kullanıcı verisi yok.

## Slayt 02. Bir davet, iki hesap, tek özel alan

BizBize herkese açık bir sosyal ağ olarak başlamadı. Amaç, zaten birbirini tanıyan iki kişinin mesajlarını, görevlerini ve belirli günlerde tuttukları kısa anılarını aynı yerde toplamak. Bir kişi davet kodu üretiyor, diğeri bu kodu giriyor. Eşleşme onaylanınca uygulama doğrudan sohbete açılıyor. Konum ise ayrı bir tercih; baştan açık gelmiyor. Burada görünen sohbet, uygulamanın kendi simülatör ekranından alınmış sentetik bir örnek.

## Slayt 03. Aynı ürün, üç farklı kaynak çizgisi

Depoda birbirine benzeyen üç şey var. Tarihsel Firebase çalışmasında fotoğraf ve Storage da vardı. Ana dal daha sonra Fastify ve PostgreSQL kullanan kendi sunucumuza ayrıldı. Flutter Android istemcisi de o HTTP API’yi hedefliyor. Apple’a gönderdiğim fotoğrafsız iPhone profili ise React Native, Expo, Firebase Authentication ve Firestore kullanıyor. Bu ayrımı özellikle yaptım; Android deneme paketinin veya PostgreSQL ana dalının App Store sürümü olduğunu söylemiyorum.

## Slayt 04. Kimlik başka, veri yetkisi başka

Kullanıcı giriş yapınca Firebase Authentication bana hesabın kimliğini verir. Ama kimliği doğrulanmış herkesin o çiftin mesajlarını görmesini istemem. Firestore kuralları ayrıca isteği yapan kimliği, çiftin üyelerini ve çiftin aktif olup olmadığını kontrol eder. Uygulama ekranını gizlemek yeterli değildir; güven sınırı veritabanının isteği reddedebilmesidir. Bu da uçtan uca şifreleme iddiası değildir. Burada gösterdiğim şey, yetkisiz erişimi engelleyen erişim denetimi.

## Slayt 05. Firestore yazana ve üyeliğe bakıyor

Yazma yetkisinin nereden geldiğini bu kuralla göstereyim. Önce hesabın e-postası doğrulanmış mı ve UID çiftin üyeleri arasında mı diye bakılıyor. Çift aktif değilse bu yazma yolu çalışmıyor. Mesaj belgesinin yazar alanı giriş yapan UID ile aynı olmalı. Belgenin kimliği, ait olduğu çift ve metin boyutu da ayrı koşullar. Bunları yalnız uygulamadaki düğmeye emanet etmiyorum. İstemci değişse bile aynı veritabanı kuralı geçerli.

[Alıntının kaynak satırları](https://github.com/sanlibrk/BizBize/blob/ab8be442ba1f9afdd260cde9de79596a1d0f520d/firebase/firestore.spark.rules#L12-L80)

## Slayt 06. Sohbet yazımı, bildirimden bağımsız kalıyor

Kullanıcı gönder düğmesine bastığında uygulama metnin baş ve son boşluklarını temizleyip doğrular, yeni bir mesaj kimliği ve beklenen çift kimliğiyle gönderim işlevini çağırır. Sonra etkin çifti ve oturumu yeniden kontrol eder. Bildirim uygunsa mesajla olay aynı grupta yazılır. Kaynakta gördüğünüz gibi yalnız kesin izin reddinde ve oturum hâlâ geçerliyse bildirim olmadan mesaj tekrar denenir. Ağ hatası belirsizse otomatik tekrar yok; daha önce yazılıp yazılmadığını bilmiyoruz.

[Alıntının kaynak satırları](https://github.com/sanlibrk/BizBize/blob/ab8be442ba1f9afdd260cde9de79596a1d0f520d/src/lib/chatCommit.ts#L10-L16)

## Slayt 07. Davet tek işlemde etkinleşiyor

İki kişinin aynı davet kodunu hemen hemen aynı anda kullanmaya çalıştığını düşünelim. Kodu önce ekranda kontrol edip sonra iki belgeye bağımsız yazsaydım arada tutarsız bir durum kalabilirdi. Buradaki işlem davet belgesini yeniden okur; beklemede mi, süresi dolmuş mu ve kendi kodu mu diye bakar. Koşullar tutarsa üye eklenir ve katılan hesabın çift bağlantısı aynı işlemde oluşur. Bu, işlem sınırını kullandığım somut örnek.

[Alıntının kaynak satırları](https://github.com/sanlibrk/BizBize/blob/ab8be442ba1f9afdd260cde9de79596a1d0f520d/src/lib/sparkNotes.ts#L178-L184)

## Slayt 08. Bağlantı gecikince yanlış ekran açılmıyor

Bir süre uygulama açılırken çift bilgisi henüz gelmediğinde bunun eşleşme yokmuş gibi yorumlanması mümkündü. İki durumun farklı sonuçları var: veri gelmediyse beklemeliyim, gerçekten eşleşme yoksa davet ekranını açmalıyım. Kaynakta aktif çift kimliğiyle yüklenen kimlik eşleşiyor ve iki üye hazırsa sohbet açılıyor. Hesap doğrulaması eksikse o ekran ayrı. Böylece hızlı görünmek uğruna kullanıcıya yanlış yönlendirme yapmıyorum.

[Alıntının kaynak satırları](https://github.com/sanlibrk/BizBize/blob/ab8be442ba1f9afdd260cde9de79596a1d0f520d/src/lib/pairStartup.ts#L16-L26)

## Slayt 09. Rıza bitince son konum da siliniyor

Konumda iki önemli karar var. Birincisi, açık rıza olmadan paylaşım başlamıyor; ön plan ve arka plan izinleri de ayrı davranıyor. İkincisi, kullanıcı durdurduğunda sadece ekrandaki işareti değiştirmiyorum. Rıza sürümünü değiştiriyor ve sunucudaki son ölçümü aynı yazma grubunda siliyorum. Firestore kuralı yeni yazımda etkin rıza ve doğru sürümü ister. Böylece gecikmiş eski bir ölçümün yeniden görünmesini önlemeyi hedefliyorum.

[Alıntının kaynak satırları](https://github.com/sanlibrk/BizBize/blob/ab8be442ba1f9afdd260cde9de79596a1d0f520d/src/lib/sparkNotes.ts#L192-L203)

## Slayt 10. Gündelik kullanımda üç düzeltme

Günlük kullanımda küçük görünen iyileştirmeler de vardı. iPhone’da yazı yazarken klavyeyi kaydırarak kapatma davranışını ele aldım. Sohbet ekranında bitmemiş görevlerin önce görünmesini istedim ama sohbet geçmişini yeniden sıralamak istemedim. Anılarda da takvimi sürekli ekranda tutmak yerine kullanıcı istediğinde açılır hâle getirdim. Konum ekranındaki seçili durum, önceki isteği değil gerçekten doğrulanan paylaşım biçimini yansıtıyor.

## Slayt 11. Açık görev üstte; geçmiş yerinde

Görev düzenlemesini kaynakta göstereyim. Mesaj listesindeki açık görevlerle tamamlanma işlemi sürmekte olanları bir araya getiriyorum. Aynı görev kimliği iki yerde varsa bir Map içinde tek kayda dönüşüyor. Daha sonra açık görevleri tarih sırasına koyuyorum. Önemli olan bu listeyi ana sohbet geçmişinden ayrı türetmek. Yani görev görünür kalırken mesaj zaman çizgisine müdahale etmiyorum. Bu bir görünürlük kararı; veritabanını iki kez yazmak değil.

[Alıntının kaynak satırları](https://github.com/sanlibrk/BizBize/blob/ab8be442ba1f9afdd260cde9de79596a1d0f520d/src/lib/pinnedTasks.ts#L4-L12)

## Slayt 12. Üç dil, aynı veri

Bu üç görüntü gerçek iOS simülatöründe üretilen ekranlar. Türkçe, İngilizce ve Almanca arayüzü ayrı ayrı hazırladım. Kullanıcı içeriği dil değişince çevrilmiyor; gördüğünüz sentetik mesajın aynı kalmasının nedeni bu. Apple izin açıklamaları ve mağaza metinleri ise ayrı katmanlar. Görüntüler arayüzün simülatörde açıldığını gösterir; bunlardan fiziksel telefon kurulumu veya arka planda bildirim teslimi sonucu çıkarmıyorum.

## Slayt 13. Mesaj kaydı, kilit ekranı bildirimi değildir

Sohbet açıkken Firestore’daki değişiklik uygulamada görülebilir. Ama uygulama kapalıyken iPhone’a uyarı göndermek farklı bir akış. Mesaja bağlı sınırlı bir olay kuyruğa giriyor; gönderici, alıcının eşleşmesini ve iznini değerlendiriyor; uygun durumda Expo, Apple’ın bildirim servisine yöneliyor. Kuyruğa mesaj gövdesini veya konumu koymadım. Hedef kilit ekranında özel mesajı açığa çıkarmadan genel bir uyarı göstermek. Bu tasarım ile gerçek teslimi ayrı tutuyorum.

## Slayt 14. İstemci hazır, sunucu kapalı

Buradaki kodun ilk satırları projenin neden bildirim gönderdiğiyle ilgili en önemli sınırı koyuyor. Yayın bayrağı açık olmalı, doğru Firebase projesi seçilmeli ve servis bağlantıları mevcut olmalı. Build 5’e bildirim istemcisini ekledim, Apple bildirim anahtarını Expo’ya bağladım ve Cloudflare sunucusunu özel, kapalı bir dağıtım olarak hazırladım. Firebase’den kilitli iPhone’a kadar gerçek teslimi doğrulamadım. Bu yüzden bugün çalışan bildirim özelliği diye sunmuyorum.

[Alıntının kaynak satırları](https://github.com/sanlibrk/BizBize/blob/ab8be442ba1f9afdd260cde9de79596a1d0f520d/services/chat-push/cloudflare-worker-release.mjs#L8-L16)

## Slayt 15. Üç koşu, üç farklı kapsam

Bu rakamları bir başarı yüzdesi gibi toplamıyorum. Yetmiş Node testi yayın ve bildirim koduna, yirmi beş başarılı TypeScript senaryosu istemci mantığına ait; o koşuda dört senaryo atlandı. Üç başarılı Firestore senaryosu ise farklı bir emülatör koşusu. Bir kuralın emülatörde beklenen cevabı vermesi önemli, fakat canlı cihaz davranışı değildir. Kimlik, veri kuralı, simülatörde arayüz ve Apple’ın teknik kabulü farklı kanıtlar.

## Slayt 16. 2’den 5’e: asıl sorun imzaydı

İlk iPhone başvurusunu 7 Aralık’ta 2 numaralı paketle yaptım. Sonraki güncellemelerde 4 numaralı paket üretildi ama Apple işleme aşamasında imza hatası bildirdi. Yani derleme hattının çıktı vermesi yeterli değildi. Uygulama kimliğini, dağıtım sertifikasını ve App Store profilini aynı arşiv üzerinde doğru eşleştiren native Xcode imzasıyla 5’i hazırladım. Apple 5’i işleyip seçilebilir gösterdiğinde teknik engel çözülmüş oldu. Bu hâlâ inceleme kararı değildi.

## Slayt 17. İncelemeye giden tek paket: 5

Eski paketin yanlışlıkla otomatik çıkmaması için önce ayarı kapattım, sonra 2 numaralı başvuruyu geri çektim. Yalnızca 5’i yeni başvuruya bağlayıp Apple onayından sonra otomatik yayın seçtim. Son doğruladığım panel sonucu Waiting for Review. 0.1.1 sürümünün 6 numaralı imzasız arşivi Expo’da üretildi. Sürüm, derleme numarası, iOS uygulama kimliği ve bildirim seçeneği arşivde doğrulandı. Apple’a yüklenmedi; incelemede veya yayında değil. Yani bu tarihte mağaza için kanıtladığım sonuç, 5’in inceleme sırasına alınması.

## Slayt 18. App Store, TestFlight ve bölge ayrı kararlar

Dağıtım ayarında Çin ana karası hariç yüz yetmiş dört bölge seçildi. AB tarafında ticari olmayan geliştirici beyanı kaydedildi. Bu ayarlar mağazada bugün indirme yapılabildiğini göstermez. TestFlight’ta 5 yalnız geliştiricinin bulunduğu iç gruba eklendi. Orada da gruba erişimin eklenmesi ile davetin teslimi ve fiziksel telefonda kurulum farklı şeyler. Sunumda her cümlenin arkasında hangi kaydın olduğunu ayrı tutmamın nedeni bu.

## Slayt 19. Gösterdiğim şey: karar ve kanıt

Sonuç olarak BizBize’de yalnızca güzel bir sohbet ekranı hedeflemedim. Eşleşmeyi tek işlemde korudum, kuralları arayüzden bağımsız uyguladım, konum durdurulunca son ölçümü sildim ve ürünün mağaza başvurusunu izlenebilir bıraktım. Şu anda açık kalan noktalar, uzaktan bildirimin gerçek telefona teslimi ile Apple onayı ve mağazadan ilk kamuya açık indirme. Dilerseniz koddan davet işlemini veya sınıf için hazırladığım yerel örnek dünyayı tekrar açabilirim. Dinlediğiniz için teşekkür ederim.

## Slayt 20. Kaynağı açıp kontrol edebilirsiniz

Soru gelirse buradan kaynakları açabilirim. Kod örneklerinin tamamı 5 numaralı paketin ilişkilendirildiği GitHub kaynak kesitine gidiyor. Simülatör ekranlarının CI kaydı ayrı, App Store durumunun tarihli yayın günlüğü ayrı. Daha teknik ayrıntı isteyenler için raporda veri akışını, doğrulama kapsamını ve hangi sınırların açık kaldığını yazdım.
