# BizBize Hasbihal: Konuşma metni

Burak Şanlı. 24 slayt. Metin doğrudan okunabilir; başlıklar ve numaralar geçiş işaretidir. Yaklaşık 12–14 dakika, kısa ekran ve kod durakları dahil.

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

## Slayt 10. Sohbet ve Anılar’da klavye aynı sorun değil

Sohbette ekran kökü, başlık ve büyüyen yazma alanının klavyeyle aynı yerleşim içinde kalmasını sağlar. Kısa aşağı hareketi yalnız hareket başladıktan sonra yakalanır; dokunma anındaki gönder ve görev düğmeleri engellenmez. Anılar’da yerel imleç davranışını korudum. İlk odakta notun pencere ve içerik konumunu ölçüp gerekiyorsa kaydırmayı düzelttim. Başlıktan kısa aşağı çekme klavyeyi kapatıyor ama notun iç kaydırmasına karışmıyor. Bunlar Build 7 kaynak değişiklikleri. Ürünün kendi simülatör ekranları bu iki yeni klavye hareketinin gerçek cihazda başarılı olduğunu kanıtlamaz.

Kaynak: yerel Build 7 adayı, src/features/daily-memories/DailyMemories.tsx 39-47.

## Slayt 11. Atanan görev ile ortak görev ayrıldı

Atanan görevde gönderen geri çekebilir; alıcı ise tamamlar veya reddeder. Ortak görevde iki kişinin ayrı onayı gerekir. İlk onay yalnız listeye katılır; tamamlanma zamanı ikinci farklı katılımcıdan sonra yazılır. Bir kişi aynı görevi iki kez onaylayamaz. Önceki görevler kapsam alanı olmasa bile atanmış görev olarak okunur. Arayüzdeki düğme listesi kolaylık sağlıyor; işlemi yürütmek için etkin çift tekrar denetleniyor.

## Slayt 12. İkinci onay tamamlar; anı isteğe bağlı

İki onay geldikten sonra otomatik bir anı yazmıyorum. Kullanıcı isterse tamamlanmış görevi bir kez anıya dönüştürebilir. Kod, görev ID’sinden deterministik bir anı kimliği üretip işlem içinde görevi yeniden okuyor; zaten anı bağlıysa ikinci bir belge oluşturmuyor. Daha sonra görevdeki bağlantıyla anı belgesini birlikte yazıyor. Reddedilmiş ya da geri çekilmiş kayıt, tamamlanmış görev gibi dönüştürülmez.

Kaynak: yerel Build 7 adayı, src/lib/sparkNotes.ts 264-274.

## Slayt 13. Uzun bas: bildir. Sağa kaydır: alıntıla.

Sürekli görünen rapor düğmesini kaldırdım. Partnerin mesajına uzun basınca veya VoiceOver eylemiyle rapor formuna geçilebiliyor; anında rapor gönderilmiyor. Sağa yeterince belirgin hareket mesajı alıntılamayı başlatıyor; dikey kaydırma aynı şey değil. Yalnız mesajın kimliği kaydediliyor. Özgün mesaj aynı etkin çiftte yoksa ya da silinmişse yerine açık bir uyarı gösteriliyor, yanıtın kendisi duruyor.

Kaynak: yerel Build 7 adayı, src/lib/chatReply.ts 3-11.

## Slayt 14. Açık görev üstte; geçmiş yerinde

Görev düzenlemesini kaynakta göstereyim. Mesaj listesindeki açık görevlerle tamamlanma işlemi sürmekte olanları bir araya getiriyorum. Aynı görev kimliği iki yerde varsa bir Map içinde tek kayda dönüşüyor. Daha sonra açık görevleri tarih sırasına koyuyorum. Önemli olan bu listeyi ana sohbet geçmişinden ayrı türetmek. Yani görev görünür kalırken mesaj zaman çizgisine müdahale etmiyorum. Bu bir görünürlük kararı; veritabanını iki kez yazmak değil.

[Alıntının kaynak satırları](https://github.com/sanlibrk/BizBize/blob/ab8be442ba1f9afdd260cde9de79596a1d0f520d/src/lib/pinnedTasks.ts#L4-L12)

## Slayt 15. Üç dil, aynı veri

Bu üç görüntü gerçek iOS simülatöründe üretilen ekranlar. Türkçe, İngilizce ve Almanca arayüzü ayrı ayrı hazırladım. Kullanıcı içeriği dil değişince çevrilmiyor; gördüğünüz sentetik mesajın aynı kalmasının nedeni bu. Apple izin açıklamaları ve mağaza metinleri ise ayrı katmanlar. Görüntüler arayüzün simülatörde açıldığını gösterir; bunlardan fiziksel telefon kurulumu veya arka planda bildirim teslimi sonucu çıkarmıyorum.

## Slayt 16. Mesaj kaydı, kilit ekranı bildirimi değildir

Sohbet açıkken Firestore’daki değişiklik uygulamada görülebilir. Ama uygulama kapalıyken iPhone’a uyarı göndermek farklı bir akış. Mesaja bağlı sınırlı bir olay kuyruğa giriyor; gönderici, alıcının eşleşmesini ve iznini değerlendiriyor; uygun durumda Expo, Apple’ın bildirim servisine yöneliyor. Kuyruğa mesaj gövdesini veya konumu koymadım. Hedef kilit ekranında özel mesajı açığa çıkarmadan genel bir uyarı göstermek. Bu tasarım ile gerçek teslimi ayrı tutuyorum.

## Slayt 17. Sunucu ve Expo bağlantısı doğrulandı

Gece yapılan ayrı sunucu kontrolünde Worker, taze sentetik olayı yaklaşık yirmi saniyede aldı. Opt-in yapan test cihazı yoktu, bu yüzden sıfır gönderim bekleniyordu. Expo’nun resmî servisi kimlikli boş isteğe HTTP 200 verdi; bu bir gönderim bileti veya APNs onayı değil. Sonraki gerçek mesaj yalnız uygulama açılınca görüldü, ilgili dakikalarda kuyruk kaydı bulunmadı ve gönderici eski sürümdeydi. Sonuç: sunucu ve Expo bağlantısı doğrulandı, iPhone’a teslim doğrulanmadı.

## Slayt 18. Yerel doğrulama neyi kapsıyor?

Önceki Node yayın koşusunda 70, TypeScript koşusunda 30 başarı ve beş atlama var. Son rapor ve alıntı güncellemesinden sonra ayrı Firestore emülatör koşusundaki dört senaryo geçti. Rapor ve alıntıdan sonraki Expo iOS JS dışa aktarımı da hazır. Bu koşuları toplayıp tek yüzde vermiyorum; yerel JS paketi Apple’ın teslim aldığı imzalı paket değildir.

## Slayt 19. Build 7 kaynağı doğrulandı

Build 7’nin kaynak kesiti altı-a-altı-dokuz-üç-bir-sekiz. Son klavye düzeltmesinin sekiz hedefli geometri ve jest kontrolü geçti. Metro, 7,3 megabaytlık iOS Hermes çıktısı üretti. Ad Hoc profil doğrulandı ama profil, imzalı arşiv veya Apple’a yükleme kanıtı değil. Fiziksel klavye, kaydırma veya bildirimin cihaza teslimi bunlarla doğrulanmadı. Build 7’nin Apple’a yüklenmesi bu kesitte doğrulanmadı; Build 5’in mevcut inceleme başvurusu korundu.

## Slayt 20. 2’den 5’e: asıl sorun imzaydı

İlk iPhone başvurusunu 7 Aralık’ta 2 numaralı paketle yaptım. Sonraki güncellemelerde 4 numaralı paket üretildi ama Apple işleme aşamasında imza hatası bildirdi. Yani derleme hattının çıktı vermesi yeterli değildi. Uygulama kimliğini, dağıtım sertifikasını ve App Store profilini aynı arşiv üzerinde doğru eşleştiren native Xcode imzasıyla 5’i hazırladım. Apple 5’i işleyip seçilebilir gösterdiğinde teknik engel çözülmüş oldu. Bu hâlâ inceleme kararı değildi.

## Slayt 21. Apple’daki 5, yereldeki 7 aynı şey değil

Eski 2 numaralı başvuruyu çekip 5’i Apple’a gönderdim. 5 için onaydan sonra otomatik yayın seçilmişti. Bu revizyonda o başvuruya dokunulmadı. 6 ayrı bir imzasız arşivdi. 7 ise yeni klavye, görev, rapor ve alıntı düzenlemelerini tek yerel adayda topluyor. Bu kesitte 7 için Apple yüklemesi veya inceleme kaydı doğrulanmadı; 5’in yerini almış gibi anlatmıyorum.

## Slayt 22. App Store, TestFlight ve bölge ayrı kararlar

Dağıtım ayarında Çin ana karası hariç yüz yetmiş dört bölge seçildi. AB tarafında ticari olmayan geliştirici beyanı kaydedildi. Bu ayarlar mağazada bugün indirme yapılabildiğini göstermez. TestFlight’ta 5 yalnız geliştiricinin bulunduğu iç gruba eklendi. Orada da gruba erişimin eklenmesi ile davetin teslimi ve fiziksel telefonda kurulum farklı şeyler. Sunumda her cümlenin arkasında hangi kaydın olduğunu ayrı tutmamın nedeni bu.

## Slayt 23. Gösterdiğim şey: karar ve kanıt

Sonuç olarak BizBize’de yalnızca güzel bir sohbet ekranı hedeflemedim. Eşleşmeyi tek işlemde korudum, kuralları arayüzden bağımsız uyguladım, konum durdurulunca son ölçümü sildim ve ürünün mağaza başvurusunu izlenebilir bıraktım. Şu anda açık kalan noktalar, uzaktan bildirimin gerçek telefona teslimi ile Apple onayı ve mağazadan ilk kamuya açık indirme. Dilerseniz koddan davet işlemini veya sınıf için hazırladığım yerel örnek dünyayı tekrar açabilirim. Dinlediğiniz için teşekkür ederim.

## Slayt 24. Kaynağı açıp kontrol edebilirsiniz

Soru gelirse buradan kaynakları açabilirim. Build 5 alıntıları ilgili GitHub kaynak satırlarına gidiyor. Yeni düzenlemeler yerel Build 7 kod kesiti olarak etiketlendi. Simülatör ekranlarının CI kaydı ayrı, App Store durumunun tarihli yayın günlüğü ayrı. Daha teknik ayrıntı isteyenler için raporda veri akışını, doğrulama kapsamını ve hangi sınırların açık kaldığını yazdım.
